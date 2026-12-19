---
format: https://specscore.org/decision-specification
status: Draft
---

# Decision: The booking model is a platform capability, and NoticeBoard is its first consumer

**Status:** Draft
**Date:** 2026-09-02
**Owner:** alex
**Tags:** platform,calendarius,assetus,booking-policy,reuse
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

Decisions [0001](0001-capacity-on-asset-and-happening.md) through
[0006](0006-public-url-shape.md) and the
[booking-policy](../features/communitycentrum/booking-policy/README.md) Feature
were written as NoticeBoard design. They are not. They are platform design that
happened to be written down while thinking about a community centre.

Founder direction, 2026-09-02:

> "Schools should be able to rent out rooms the same way as community centers."

That makes `schoolus` the second consumer of exactly this model — venue as
asset, rooms as sub-assets, typed capacity, bookings as happenings, conflict
detection on reservation windows, and a booking policy carrying eligibility,
hold duration and confirmation requirements. `gametable` (tables, 18+ nights) is
the third and `sneat.club` (pitches, age-group and single-sex teams) the fourth.

Two of these decisions already said so and were not acted on.
[Decision 0002](0002-bookings-are-happenings.md) states that *"conflict
detection and capacity enforcement belong in Calendarius, on happenings, not in
NoticeBoard — because GameTable needs exactly the same guarantee for tables."*
It then lists as a cost that *"capacity and conflict detection do not exist on
happenings and must be added in Calendarius."* Nothing has been added, and none
of the four venue decisions is implemented in Go
(`backend/models4communitycentrum/room_asset_spec.go` still carries a single
untyped `Capacity int`).

Meanwhile the same ideas are being invented elsewhere. Confirmation mode exists
four times in the fleet — `calendarius`, `assetus`, `bookius` and `eventius` —
with **two value vocabularies** (three of the four reinvented `auto | manual`
verbatim, without ever importing each other) and, as of 2026-09-02, no effect on
any production booking. A fifth was about to be specified for `schoolus`.

The founder additionally asked for eligibility limits NoticeBoard's model does
not have: participant age (over 10) and single-gender classes.
`booking-policy`'s `REQ:eligibility` expresses eligibility only as *any
registered user* or *named contact types or groups*.

## Decision

**The booking model these decisions describe is a platform capability, stated
once at
[`backstage/RESERVATION-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/RESERVATION-MODEL.md)
and decided in
[backstage ADR 0023](https://github.com/sneat-co/backstage/blob/main/docs/decisions/0023-reservation-model-shared-venue-rental-and-enrolment-policy.md).
NoticeBoard.cc is its first consumer, not its owner.**

What moves to platform ownership — unchanged in content, changed in whose
problem it is:

| From | Now owned by |
|---|---|
| Typed capacity, fixed/flex groups, layouts, the `min()` rule ([0001](0001-capacity-on-asset-and-happening.md)) | `calendarius` (happening) + `assetus` (asset) |
| Bookings are happenings ([0002](0002-bookings-are-happenings.md)) | `calendarius` |
| Basket of assets, strictest-wins ([0003](0003-basket-of-assets.md)) | `calendarius` |
| Reservation window = published time + buffers ([0004](0004-setup-teardown-buffers.md)) | `calendarius` |
| Venue is an asset, rooms are sub-assets, inheritance down the tree ([0005](0005-venue-is-an-asset.md)) | `assetus` (`ParentAssetID`/`SubAssets` already exist) |
| Booking policy: eligibility, hold duration, requirements (`booking-policy`) | `calendarius` |
| Conflict detection across an asset set with containment propagation (Task 12) | `calendarius` |

What stays NoticeBoard's: which eligibility constraint kinds a centre admin is
offered; the wording of every refusal; the approval queue a volunteer trustee
actually works; the deposit and hall-hire **invoicing surface**; the public URL
shape ([0006](0006-public-url-shape.md)); and every read surface. NoticeBoard
remains a thin composition product.

One boundary inside that line moved on 2026-09-02 and is worth stating exactly.
Backstage **FD8** ("ledger later, designed for now") makes the *record* of a
deposit platform-owned even though the invoicing surface is not: every money fact
about a booking — deposit taken, refund issued, and **a trustee marking a cash
deposit received** — is an append-only entry on the reservation itself, carrying
`{amount, currency, kind, payrail reference, timestamp, actor}` and never a
mutable balance. NoticeBoard therefore does not keep its own record of what has
been paid; it renders the platform's. For a volunteer-run trust that is the
useful direction: the cash-in-an-envelope case is auditable by construction
rather than by whoever remembered to write it down.

Three specific consequences for work already planned:

**1. `booking-policy`'s `REQ:requirements` is the platform primitive, not a
NoticeBoard nicety.** Its four-valued set (`nothing` / `approval` / `deposit` /
both) is a strict superset of all four existing `ConfirmationMode` types and of
the founder's `instant | needs confirmation` for schools. Those converge on it.

**2a. `REQ:requirements` also splits into two orthogonal axes.** Founder
ratification 2026-09-02 adds a payment axis independent of confirmation:
`paymentRequirement ∈ {none, deposit(amount), full-advance}` alongside
`confirmationMode ∈ {instant, approval}`. NoticeBoard's four-valued set is the
2×2 sub-grid; `full-advance` is the value it did not have. A third axis,
**`ordering ∈ {approve-then-charge, charge-then-approve}`** (founder ratification
2026-09-02), decides which gate runs first where both are engaged — configurable
at the same three levels, defaulting to `approve-then-charge`. The **hold
duration joins the same hierarchy** (FD12): `REQ:hold-duration`'s 48 hours
becomes the *default* rather than the number, configurable per asset, happening
and slot, and auto-shortened so a hold never outlives the start of the slot it
holds — which answers what a Saturday-morning hall booked on Saturday morning
should do. A centre that
chooses `charge-then-approve` takes on a **refund obligation it cannot opt out
of**: every declined request, and every request whose approval hold expires with
money held, must be refunded automatically. That is a real operational
consideration for a volunteer-run trust, and NoticeBoard's admin surface should
say so where the choice is offered. Policy is configured
per **asset / happening / slot** — decision 0005's inheritance gains a third
level — and every field is tri-state: absent inherits, **explicitly empty
overrides**, set overrides. `AC:happening-overrides-asset-policy` is the
acceptance test for that middle state, and without it a happening in an
approval-only hall could not be marked instant at all.

**2. `REQ:eligibility` becomes two entries in an extensible constraint list.**
"Named contact types or groups" becomes the `contact-type` and `contact-group`
kinds, alongside the new `age-min`, `age-max` and `gender` kinds the founder
asked for. Every constraint must hold; every one evaluates to `satisfied`,
`refused` or `undetermined`; `undetermined` (missing date of birth, gender
recorded as `unknown`) does **not** refuse — founder ratification FD1
(2026-09-02) "**`undetermined` DOWNGRADES THE RESERVATION TO STAFF APPROVAL. It
does not refuse**" (backstage `RESERVATION-MODEL.md` §4.3) escalates it to
staff approval, even on an instant slot, with a message naming exactly what is
undetermined, rather than a bare no. NoticeBoard's existing acceptance criteria
are unaffected — a residents-only hall is still a residents-only hall.

**3. Task 12 must use a contention document, not a query — and it serializes
the venue.** `bookius`
`backend/v0.8.1` fixed a phantom-write bug whose cause is dalgo's Firestore
adapter, not bookius: a query issued inside a dalgo transaction is a
non-transactional read and joins no read set, and the in-memory test double
hides it at collection granularity. Task 12 built the obvious way reproduces
that bug with passing tests. The platform rule is: read a per-asset contention
document into the transaction's read set before the check, mutate it last on the
success path only, never on a refusal — and expand the set up and down the
`ParentAssetID` chain so "hire the whole centre" and "hire the Studio" cannot
commit concurrently, and reading the asset documents themselves during that walk
so a concurrently-added sub-asset conflicts correctly. **The price is named
upstream:** every room booking in a building then contends on the building's
contention document, which Firestore sustains at roughly one write per second.
That is the cost of decision 0005's guarantee, and changing it changes the
guarantee — platform FD11.

## Rationale

The decision costs NoticeBoard nothing and buys the ecosystem three products'
worth of avoided duplication, so the only real question is whether the model
*is* general — and the evidence says it was general before it was written down.
Decision 0002 already assigned conflict detection to Calendarius *because
GameTable needs the same guarantee*; decision 0005 rests on `assetus`'
pre-existing `ParentAssetID`/`SubAssets`, which no community centre asked for.
A school renting a hall is the venue-asset model with a different space type
over it, and a school class with an age limit is the booking policy with one
more constraint kind. Nothing about a community centre is load-bearing in
either.

The counter-evidence is what happens when this is left product-local: four
independent `ConfirmationMode` types, three gender enums, two age
representations and four private "guardian" strings already exist in the fleet,
none of them reachable from any other. That is not a prediction about NoticeBoard
— it is the fleet's observed behaviour when a shared idea has no shared home.

Naming the platform owner also fixes a defect this repo cannot fix alone. Task
12's conflict detection, built inside a dalgo Firestore transaction the obvious
way, reproduces the phantom-write bug `bookius` `backend/v0.8.1` just fixed,
with passing tests, because the cause is the shared adapter and the shared test
double. A NoticeBoard-local decision cannot bind GameTable to the fix; a
platform one can.

## Declined Alternatives

### Keep it in NoticeBoard and let the other products copy it

The cheapest thing available today, and the reason four independent
`ConfirmationMode` types already exist. Lost because copying a design also
copies its defects: Task 12's phantom-write bug would be reproduced once per
product, each time with passing tests, and each fix would be local.

### Extract it into a new shared "bookings" module of its own

Lost on what it would need to read. A booking decision needs the happening, its
slots, its capacity, its asset refs and the subject contact in one read set —
that is Calendarius. Decision 0002 already ruled a parallel booking *store* the
wrong shape; a parallel booking *module* is the same mistake with an import
graph.

### Put it in Bookius, which has the only working transactional enforcement

Tempting, because `facade4bookius.CreateBooking` is genuinely the one place in
the fleet that refuses a booking correctly. Lost for the reason decision 0002
gives: Bookius keeps a different axis — the public booking page and the payment
rail — and does not own a centre's calendar. Its enforcement is also
single-target, while a basket is N-target with containment. What generalises
from Bookius is the contention *pattern*, not the schema.

### Ship the founder's `instant | needs confirmation` as a new enum for schools

Lost on arithmetic. It is the `{}` and `{approval}` cases of
`REQ:requirements`, which already exists and is more expressive. Shipping it
separately would make five confirmation modes in a fleet that cannot make four
of them do anything.

## Consequences at Decision Time

- No NoticeBoard specification changes. Decisions 0001–0006 and the eight
  Features remain the detailed statement; this decision records that three other
  products now depend on them.
- The `venue-booking-journey` plan is unchanged in scope but several of its
  tasks now land in `calendarius`/`assetus` rather than in this repo. Tasks 12,
  20, 22 and 23 are the affected ones.
- NoticeBoard gains age and gender eligibility for free, having asked for
  neither. A centre running an under-5s group or an over-60s session can express
  it.
- NoticeBoard's design is now reviewed by four products rather than one. That is
  a cost — changes get slower — and it is the intended one.
- **A founder decision blocks part of this:** how a single-gender restriction
  treats `nonbinary`, `other`, `undisclosed` and `unknown` (backstage FD1), and
  who may book without being a Space member (backstage FD4 — which gates
  NoticeBoard's entire public booking journey). See
  [`RESERVATION-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/RESERVATION-MODEL.md)
  §12.

## Decision 0001 is ratified, not merely promoted

Founder ratification FD5 (2026-09-02) settles the one contradiction this repo's
capacity model carried into the platform: **capacity lives at both levels, and
the lower one wins.** The asset/room carries its physical capacity (Main Hall:
30), any activity in it may set a **lower** cap (yoga: 20), the effective limit
is `min(asset, happening)`, and an activity can never exceed its room.

That is decision 0001's `min()` rule, ratified in NoticeBoard's favour against
`assetus`' own doc comment (`asset_dbo.go:175-180`), which states that capacity
does not live on the asset. `assetus` gains the field; correcting the comment is
a code-side task the platform owns, not a NoticeBoard workaround. **Rejected:**
activity-only (nothing stops a 50-person event in a 30-person hall) and
room-only (no instructor preferences — every activity in the Main Hall forced to
30).

Nothing in decision 0001 or the `room-capacity` Feature changes. This is
recorded because 0001 was `Draft` and rested on a contradiction that is now
resolved the way it assumed.

## A consequence NoticeBoard did not ask for: hosting other spaces' assets

Founder ratification FD6 (2026-09-02) settles how a *school* lets its rooms: on
the school's own branded "rooms for hire" page first, with an **optional
per-school cross-listing to NoticeBoard.cc for local discovery**, over one shared
booking engine. Portal-only was rejected (discovery limited to people who already
know the school) and NoticeBoard-only was rejected (a school's rental traffic
feeding another brand's surface).

That gives NoticeBoard.cc a role this repo has not specified: **an optional local
discovery surface for bookable assets belonging to other spaces.** It is the
first case where a NoticeBoard surface would show an asset it does not own, and
the platform rule that governs it is short — *a reservation belongs to the Space
that owns the asset and is governed by that Space's policy, whatever surface it
was initiated from*. So:

- a cross-listed school hall resolves **the school's** confirmation, payment,
  ordering, hold and eligibility — never a centre's defaults;
- NoticeBoard must disclose the owner's resolved policy honestly, not its own
  conventions, or a visitor reads "confirmed straight away" and meets a school's
  approval requirement;
- and NoticeBoard should decline to list what nobody in its audience could book —
  a room restricted to `contact-group: [school-parents]` produces only refusals,
  or under FD1 an escalation the school then has to decline.

None of this is in scope for the venue-booking journey and none of it changes
decisions 0001-0006. It is recorded here because it is a **new consumer of this
repo's surfaces** arriving from a platform ratification, and because the
cross-listing is a genuine cross-product funnel channel that will need a
funnel-map row when it is built.

## Observed Consequences

None observed yet. The model is design-only in every consumer, and none of
decisions 0001–0006 is implemented in Go.

## Affected Features

- `communitycentrum/booking-policy` — its requirements and eligibility become the shared primitives.
- `communitycentrum/slot-booking` — conflict detection and capacity enforcement land in Calendarius.
- `communitycentrum/room-capacity` — typed capacity becomes platform-owned.
- `communitycentrum/room-bound-happenings` — reservation windows and containment move with it.
- `communitycentrum/rooms` — the venue tree is now platform, not NoticeBoard.
- `communitycentrum/public-venue-calendar` — its booking action awaits a platform decision.

## Open Questions

- Does NoticeBoard offer age and gender constraints in its admin UI at all, or
  only the contact-type and group constraints it asked for? A community centre
  probably wants `age-max` for toddler groups; it is less obvious it wants
  `gender`.
- Where does the policy record physically live — on the asset (`assetus`), on
  the happening (`calendarius`), or in a document of its own? Decision 0005's
  inheritance chain (venue → room → happening) needs a resolution order more
  than it needs a home, but the write path cannot start without one.

---
*This document follows the https://specscore.org/decision-specification*
