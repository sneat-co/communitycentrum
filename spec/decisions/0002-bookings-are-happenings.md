---
format: https://specscore.org/decision-specification
status: Draft
---

# Decision: Bookings are happenings, not a parallel booking store

**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Tags:** calendarius,bookius,architecture
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

NoticeBoard needs a room diary: what is on, in which room, when, and whether a
slot is free. Two existing platform components could plausibly own that, and
they do not know about each other — **`calendarius` and `bookius` have no
dependency in either direction**.

Inspection of both (2026-08-21) found the question already answered in
Calendarius' own model. It declares two happening kinds whose doc comments
describe precisely this flow:

> `HappeningKindAvailability` — *"a recurring availability template attached to
> a bookable asset via the slot's Locations/WithRelated ref. Occurrences
> represent bookable session times."*
>
> `HappeningKindBooking` — *"a single non-repeating happening created from an
> availability occurrence when a customer books an asset. It carries one-way
> refs to the asset, the availability schedule, and the customer contact."*

Calendarius also already carries, on happenings, several things an earlier
scoping pass had wrongly listed as work to be done in Bookius:

| Need | Already in Calendarius |
|---|---|
| Recurrence with a term | `Repeats` + `Weekdays` + `Weeks` on `HappeningSlotTiming` |
| Confirm-vs-approve per thing | `WithConfirmationMode` (`auto` / `manual`) |
| Cancel or move one occurrence | `Adjustments` / `SlotAdjustment` |
| Link a slot to a room | `dbo4linkage.WithRelated` |
| Per-extension data without a parallel record | `Ext map[ExtID]json.RawMessage` |
| A price on a slot | `WithSlotPricing` / `SlotPaymentTerms` |

Bookius, by contrast, is shaped as a **public booking-page product**: a vendor
publishes a bookable offering at a slug with a visibility flag, and visitors
book it, with `vendorbots` and `vendorpay` attached. Its genuine strength is
transactional capacity enforcement (`BookingSlotTargetDbo`) — a concurrent
double-book is refused inside one dalgo transaction rather than by client-side
coordination.

## Decision

**A booking is a happening.** NoticeBoard models the centre's diary on
Calendarius happenings — `kind=availability` for "this room is bookable then",
`kind=booking` for "this hirer took that slot" — and does **not** introduce a
parallel booking store.

**Bookius keeps a different axis**: the public booking page and the payment
rail. It may later serve the no-account "request a slot" surface and take
money. It does not own the centre's calendar.

**Conflict detection and capacity enforcement belong in Calendarius**, on
happenings, not in NoticeBoard — because GameTable needs exactly the same
guarantee for tables. That makes it a cross-product change to agree in
backstage rather than a local one.

## Rationale

The decisive argument is that the platform already made this decision and wrote
it down; the two happening kinds exist, with doc comments naming the asset, the
availability schedule and the customer contact. Choosing otherwise would mean
building a second thing next to a first thing that was designed for the job,
and then owning the reconciliation between them forever — two sources of truth
for "is the hall free on the 14th", which is the exact question the product
exists to answer. Two answers to that question is worse than none.

It also keeps one calendar. NoticeBoard's whole pitch is that the centre's
availability stops living in one person's head; a parallel booking store would
reproduce the same split one layer down, with the timetable in Calendarius and
the bookings somewhere else. The first time those disagreed, the product would
be lying in the same way the paper diary and the wall planner do today.

Bookius is not rejected, it is scoped. Its capacity enforcement is the best
prior art in the fleet for the hard part of this problem, and the intention is
to move that *pattern* onto happenings rather than to route the diary through
Bookius to get it.

## Declined Alternatives

### Bookius owns bookings; Calendarius shows them

Superficially the natural split — a booking engine for bookings, a calendar for
display. Lost on recurrence and reconciliation: a community centre's timetable
is mostly recurring hires, Bookius' `BookingSlot` is a single window with
nothing tying instances together, and Calendarius already solves recurrence
properly. It would also create the two-sources-of-truth problem above.

### A NoticeBoard-local booking model

Fastest to start, no cross-product coordination, no waiting on anyone. Lost
because it violates the standing rule that NoticeBoard is a composition layer
and owns no parallel store for spaces, contacts, bookings, calendars or
competitions — and because GameTable would then build a third one for tables.

### Extend Bookius with recurrence and adjustments to match Calendarius

Would make Bookius able to own it. Lost because it means reimplementing, inside
Bookius, machinery Calendarius already has and has tested — recurrence, per-
occurrence adjustments, confirmation mode — for no gain other than avoiding a
decision.

## Consequences at Decision Time

**Expected to follow:**

- NoticeBoard writes no booking schema. It forces room selection on happening
  creation, renders venue and room calendars, and adds a booking surface.
- Recurrence, per-occurrence cancellation and confirm-vs-approve come free, as
  they already exist on happenings.
- The `Ext` blob gives NoticeBoard a place for centre-specific fields on a
  happening without a parallel overlay document.

**Costs accepted:**

- **Capacity and conflict detection do not exist on happenings** and must be
  added in Calendarius — the single largest piece of work this decision
  implies, and a cross-product one. See decision 0001.
- Calendarius happenings have no pending → approved *state*; `ConfirmationMode`
  is the policy only. The workflow has to be built.
- Bookius' transactional capacity pattern has to be ported rather than reused
  in place.

**Watch for:** if Bookius later grows recurrence for its own reasons, the two
models converge and this decision should be revisited rather than defended.

## Observed Consequences

None observed yet.

## Affected Features

- `communitycentrum/room-bound-happenings`
- `communitycentrum/slot-booking`
- `communitycentrum/public-venue-calendar`

---
*This document follows the https://specscore.org/decision-specification*
