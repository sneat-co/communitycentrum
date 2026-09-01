# NoticeBoard.cc — roadmap

**Last updated:** 2026-08-21

What is live, what is next, and what is deliberately not being built. The
detail behind each item lives in SpecScore (`spec/features/**`, `spec/ideas/**`,
`spec/decisions/**`, `spec/plans/**`) — this page is the ordering and the
reasoning, not the specs.

> **The current build is the
> [venue-booking-journey plan](../spec/plans/venue-booking-journey.md)** — the
> end-to-end story from *"I register a community centre"* to *"a stranger books
> the hall"*, in twenty-five tasks across eight Features and six Decisions, each
> stage naming the observable result that proves it happened.

> **The one rule this roadmap enforces:** the value chain is
> **availability → bookings → money**. Each link is worth little until the one
> before it exists. Work that jumps the queue produces features with nothing to
> feed them.

---

## The problem we solve

A community centre's availability lives in **one person's head**, so every
_"is the hall free?"_ has to route through them. That caps hire income at one
person's working hours — **the hall is free, but the person who knows it is
free is not.**

For our buyer — a community or charitable trust that hires out facilities to
fund its work — that is not a missed sale, it is a missed service. And the
failure runs both ways:

| Failure                                         | Cost                               |
| ----------------------------------------------- | ---------------------------------- |
| Room empty, nobody knew it was free             | Hire income the trust never earned |
| Room booked, twenty chairs out, two people came | A night the community missed       |

Same root cause, pointed in two directions: **what is on is only ever known to
one person at a time.**

---

## Now — live today

| Capability             | Backed by                   | Notes                                                                                                                                          |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rooms                  | Assetus (`dwelling` assets) | Read-only, real: lists a centre's actual `dwelling` assets over `GET /v0/assetus/assets`. No add/edit yet — ships with the venue-asset work (Tasks 4-6). No rates — see below. |
| People & organisations | Contactus                   | Real: lists a centre's actual contact briefs. Roles are group-scoped, per the platform model.                                                  |
| Marketing site         | Astro → Cloudflare          | Incl. per-segment SEO pages.                                                                                                                    |

**Not live yet, despite the nav item existing:** the Calendar page is an
honest placeholder. Calendarius has no HTTP endpoint to *read* happenings —
`api4calendarius/routes.go` registers only writes
(`POST /v0/happenings/create_happening` and friends) and no `GET` — so there
is nothing for the app to wire to yet. The booking side is further along than
the UI suggests; see
[Reuse `bookius`](#reuse-bookius-rather-than-building-a-booking-engine) below
for the facade that already exists ahead of any screen using it.

---

## Next — bookings

**This is the single most important thing on the roadmap.** It is the second
link in the chain, and both the public promise and the invoicing Idea below sit
behind it.

### Reuse `bookius` rather than building a booking engine

`sneat-co/bookius` is the platform's booking engine and is further along than
this repo's README used to claim. Verified against `bookius@62a16d8`:

**Already real, and reusable as-is:**

- `BookingTypeDbo` / `BookingDbo` / `BookingSlot` — a modelled bookable
  offering, with slug uniqueness claimed atomically on insert.
- **Capacity enforcement inside one dalgo transaction**
  (`BookingSlotTargetDbo`), so a concurrent double-book is refused by the
  database rather than by client-side coordination. This is the part that is
  genuinely hard to get right, and it is done.
- `BookingTargetKind` is an **open string, not a closed enum** — its own doc
  comment says callers should never need a Bookius release to introduce a new
  kind of bookable thing. So `"room"` needs **no change to Bookius**.
- `BookingConfirmationMode` = `automatic` | `manual` | `request`, persisted
  per booking type. That is exactly the founder's ruling that confirm-vs-approve
  is **configurable per room**.
- An HTTP handler (`api4bookius`) with create/get for booking types and
  bookings.

**Gaps NoticeBoard would have to close** — each stated by Bookius' own code
comments, not inferred:

1. **Approval is modelled but not implemented.** `BookingConfirmationMode` is
   accepted and stored, and `CreateBooking` "treats every mode as automatic in
   this MVP". `BookingState` only ever produces `confirmed`. So the
   per-room approve flow needs the state machine finishing — this is the
   headline behaviour we promise, and it is the unimplemented part.
2. **No list or query.** Create and get-by-ID exist; there is no "bookings for
   this room this week". A room diary cannot be rendered without it.
3. **No recurring bookings.** `BookingSlot` is a single window, so a weekly
   yoga class is N unrelated bookings with nothing tying them together —
   and recurring hirers are most of a community centre's timetable.
4. **One target per booking.** Founder ruling 2026-08-21: a customer assembles a
   **basket** — one booking over several assets, committing whole or not at all,
   so a wedding cannot end up with a kitchen and no hall. Bookius' transactional
   check generalises from one target to N; see
   [Decision 0003](../spec/decisions/0003-basket-of-assets.md).
5. **No rates.** See below.

**Honest summary:** reusing Bookius is right and saves the hard concurrency
work, but "quick" depends entirely on which gaps are in scope. Wiring a
one-off room booking is small. The approve flow and recurrence are real work,
and they are the two things a community centre actually needs.

### Two upstream changes this needs

Both found by reading the extensions rather than assuming, and both belong
upstream rather than in this repo:

1. **A readable public space slug in `spaceus`.** A centre's public URL is
   `noticeboard.cc/venue/<space-slug>` — rooted at the space, because Assetus
   slugs are unique only within a space while space IDs are globally unique. But
   `getUniqueSpaceID` **strips hyphens** from the title slug, so "St Mary's
   Village Hall" becomes `stmarysvillagehall`, and a collision appends `_` plus a
   random character. Fine for an internal ID; poor for something a trustee prints
   on a poster.
2. **Capacity groups and a venue total in Assetus.** See
   [Decision 0001](../spec/decisions/0001-capacity-on-asset-and-happening.md) and
   [0005](../spec/decisions/0005-venue-is-an-asset.md). GameTable consumes the
   same shape, so coordinate via backstage.

### Slots, recurrence and exceptions are already built

Verified 2026-08-21 against `sneat-co/calendarius`, after the founder asked whether
this was already implemented rather than something to reinvent. It largely is:

| Needed | Already in Calendarius |
| --- | --- |
| Slot start/end and length | `Timing` — `Start`, `End`, `DurationInMinutes` |
| Correct times across DST | `Timing.TimeZone`, `UTCOffset`, `EndUTCOffset` |
| Recurrence | `HappeningSlotTiming.Repeats`, `Weekdays`, `Weeks` |
| Per-date exceptions | `SingleHappeningSlotCancellation`, `Adjustments` |
| An hour by default | `defaultSlotDurationMinutes = 60` |

**The gaps are configuration, not mechanism.** The 60-minute default is a
compile-time constant and is **duplicated** in `facade4calendarius/slot_end_fill.go`
and `convoservice4calendarius/convo_service.go` — two copies that can drift.
Promoting it to a per-venue configured value should consolidate them, not add a
third. There is also no minimum/maximum booking length and no venue-level
configuration of any of it.

### Rooms need rates

An hour in a room currently has no price. Nearly every real hall has several
rates for the same room — resident vs non-resident, charity vs commercial,
peak vs off-peak, regular-hirer discount, deposit, damage bond, kitchen
surcharge.

Rates are a **prerequisite for anything financial**, and a larger, more
opinionated modelling job than the invoice documents everyone worries about.

---

## Later — money

### 💷 [Hall-hire invoicing](../spec/ideas/hall-hire-invoicing.md) — roadmap, not MVP

**Status: Idea (Draft).** Founder decision 2026-08-21: **not in the MVP.**

Every competitor leads with invoicing — Hallmaster, MIDAS, Bookteq,
MyHallWizard and LemonBooking all pitch it on their front pages — so it is
table stakes in this category, and we do not have it.

The Idea explains why it is expensive rather than merely unbuilt, and proposes
a three-tier ladder that can honourably be stopped after the first rung:

| Tier  | What                                                                                                                                    | Size                   |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| **0** | "What to invoice" — per-hirer monthly statement from bookings, exported for the treasurer's existing tool. Explicitly _not_ an invoice. | Days, once rates exist |
| **1** | Real invoices — numbering, credit notes, mark-as-paid, aged debtors. VAT rate set manually, never derived.                              | Weeks                  |
| **2** | VAT determination, card payment, accounting integration.                                                                                | Months, then ongoing   |

The short version of why it is hard: **an invoice is a financial record, not a
document.** The PDF is an hour's work; immutability, sequential numbering, and
VAT on charity hall lettings are not. Read the Idea before scoping any of it.

⚠️ **Do not start Tier 0 before bookings ship.** There is nothing to invoice
from until then.

**Not the same thing as our own billing.** Charging subscribers $15/mo is
Stripe Billing via `sneat-co/paymentus`, which already has `stripeplumbing` and
a `subscriptions` module. Read paymentus and its coordination mailbox before
touching any payment surface — never add a second Stripe client.

Our own billing is **not** in the "later" column any more. Founder ruling
2026-08-21: **centre registration includes taking the subscription**, so it is
Tasks 1–2 of the journey plan and the first thing built. See
[centre-subscription](../spec/features/communitycentrum/centre-subscription/README.md).
There is no free trial; the published money-back guarantee (30 days monthly,
90 days yearly) is the risk reversal instead.

---

## Also later

- **Community activities** — ToGethered already models `regularActivities`,
  `regularOccurrences` and `regularNotices`. Extend it; do not design a schema.
- **Local competitions** — Competios' public read API is live, but its UI is a
  standalone SSR app rather than a composable extension. See
  [`competios-ui-extraction-proposal.md`](competios-ui-extraction-proposal.md).
- ~~**A public "what's on" surface**~~ — **now planned, not "later"**: it is
  Tasks 14–19 of the
  [venue-booking-journey plan](../spec/plans/venue-booking-journey.md), covering
  the public venue calendar, per-room pages and the shareable happening page.
  The blocker is unchanged and is now Task 14 in its own right — Firestore rules
  are read-only *and* membership-gated, so a no-account page cannot read them
  from the browser and a **server-side public read endpoint** must exist first.
- **Locale segment pages** — the equivalent institution is a _dom kultury_ or
  _świetlica_ (PL), a _salle des fêtes_ (FR), a _Bürgerhaus_ or
  _Dorfgemeinschaftshaus_ (DE). Different segments needing their own copy, not
  translations of the English pages.

---

## Deliberately not doing

- **Being an accounting system.** See the invoicing Idea's "Not Doing".
- **Anonymous access.** Platform principle: forms fill without auth, sign-in is
  required at submit, and an account exists to connect people.
- **A parallel store for spaces, contacts, bookings, calendars or
  competitions.** NoticeBoard is a composition layer over Sneat extensions. If
  a capability is missing, extend the extension.

---

## Cross-product coordination

Shared changes are agreed in
[`backstage/NoticeBoard.cc.md`](https://github.com/sneat-co/backstage/blob/main/NoticeBoard.cc.md)
with GameTable.space, which needs the same bookings and competitions
primitives. A shared bookings port (rooms ↔ tables) is an open coordination
item — do not edit `sneat-go/pkg/modules/competios/*` or
`sneat-core-modules/linkage/*` from this repo.
