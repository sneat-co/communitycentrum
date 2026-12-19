---
format: https://specscore.org/decision-specification
status: Draft
---

# Decision: A booking is a basket of assets, not a room

**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Tags:** bookings,calendarius,assetus
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

The question that prompted this was narrow: *a fête uses the hall and the car
park — is that one happening holding two rooms, or two linked happenings?*

The answer the founder gave is wider than the question, and reframes what a
booking is:

> Rooms define slot availability. Customer creates a "basket" — a dynamic
> happening that includes multiple assets (rooms).

Two things follow that the narrow question did not contain. First, the room is
the thing that publishes **when it can be had** — availability is a property of
the asset, declared by the centre, not something inferred from the absence of
bookings. Second, the visitor is not picking a room; they are **assembling** a
booking out of whatever the centre has free, the way a shopping basket is
assembled — hall plus kitchen plus the car park, for Saturday afternoon — and
the thing they end up committing is a single happening covering all of it.

The alternative shapes are not equivalent. A wedding hire that is three separate
bookings can be half-confirmed, half-cancelled, and half-invoiced; it can also be
half-refused, leaving a hirer with a kitchen and no hall. Whatever the model says
here determines whether that is possible.

## Decision

**A booking is a basket: one happening that reserves several assets, assembled
before it is committed.**

- **The room declares its availability.** A centre publishes when an asset can be
  booked — `kind=availability` happenings on the asset, per
  [Decision 0002](0002-bookings-are-happenings.md). Bookable time is stated, not
  inferred from silence.
- **A basket is assembled, then committed.** While it is being assembled a basket
  is a draft holding *candidate* asset/time items. Nothing is reserved by drafting.
- **Committing produces one happening** of `kind=booking` that reserves **every**
  asset in the basket for its time span.
- **It commits whole or not at all.** If any item in the basket is unavailable at
  commit time, the whole commit is refused, naming the item that failed. There is
  no partially-committed basket.
- **A happening therefore relates to one or more assets, not exactly one.** The
  conflict check runs per asset; the capacity check resolves per asset and is
  combined at the basket level.

## Rationale

Making the basket the unit of commitment is the whole point. A hirer booking a
wedding wants the hall *and* the kitchen *and* the car park or none of them — a
system that can hand back two of the three has produced an outcome nobody asked
for and nobody wants to unpick by phone on a Friday. All-or-nothing is not a
refinement of the multi-booking model; it is the reason to prefer it.

Assembling before committing also matches how the enquiry actually happens. The
visitor does not know at the start which rooms they need — they find out by
looking at what is free, which is why the room must publish its availability
rather than have it inferred. The draft basket is where that exploration happens,
and it must not reserve anything, or every abandoned browse would block a hall.

One happening for the whole hire also keeps every downstream thing singular:
one thing to confirm, one thing to cancel, one thing to invoice when rates exist,
one thing on the public calendar. Three linked bookings would need a fourth
concept to hold them together, and every consumer would have to remember to use
it.

Declaring availability explicitly costs a centre a little setup and buys back the
thing that matters most: *nobody has booked the hall on Christmas Day* and *the
hall can be booked on Christmas Day* are different statements, and only the
centre can tell them apart.

## Declined Alternatives

### One room per happening

What this repo specified until now, and the simplest possible model. Lost because
it cannot express a hire that spans spaces at all — the fête, the wedding, the
jumble sale that needs the hall and the car park. Forcing those into one room is
not a simplification, it is a wrong answer that a caretaker discovers on the day.

### Several linked happenings, one per asset

The obvious middle. Lost on partial failure: three separate bookings can be
half-confirmed, half-cancelled and half-refused, and the states can diverge
without anything being wrong from each booking's own point of view. Recovering
from that is manual, and it happens to a hirer who has already paid.

It also needs a link concept — a booking group — that every consumer must know
about, which is the same complexity as the basket with none of the guarantees.

### Availability inferred from the absence of bookings

Tempting, because it needs no data entry. Lost because it cannot say *closed*. A
hall that is unbooked on Christmas morning is not therefore available on
Christmas morning, and a system that says otherwise will take a booking the
centre must then ring someone to cancel — which is the exact failure the product
exists to remove.

### A persistent basket that reserves as you add

Reserving each item the moment it enters the basket would remove the commit-time
race. Lost because an abandoned browse would hold a hall, and abandoned browses
are the common case. Holding is a decision that belongs to a **pending booking**
under an explicit policy — see the booking policy's hold duration — not to
drafting.

## Consequences at Decision Time

**Expected to follow:**

- The happening↔asset relation becomes one-to-many, replacing "exactly one room".
  Calendarius change, coordinated via backstage; GameTable's tables are the same
  shape.
- Commit becomes a transaction over N assets: check availability, conflicts and
  capacity for every item, then write, or refuse whole. The Bookius
  single-target transactional check is the pattern; the basket generalises it.
- Availability becomes something a centre **maintains** — a new admin surface,
  and a new way to get a centre wrong by leaving it empty.
- The public room page gains a real answer to "when can I have it?", not just
  "here is what is already booked".

**Costs accepted:**

- A draft basket is state that can be abandoned, so it needs an expiry and a way
  to be resumed — more surface than a single-room booking form.
- All-or-nothing commit means a busy centre will produce more refusals than a
  per-room model would. That is correct behaviour and will still feel worse to a
  hirer than a partial success; the refusal message has to carry its weight.
- Every capacity, conflict and pricing rule now has a per-item and a whole-basket
  form, and the two must not disagree.

**Deliberately left open:** how a basket prices and invoices once rates exist —
per item, or as one hire — and whether a basket may span more than one time span
(the hall on Saturday *and* the kitchen on Sunday) or must be a single window.

## Observed Consequences

None observed yet.

## Affected Features

- `communitycentrum/room-bound-happenings` — happenings hold one or more assets.
- `communitycentrum/slot-booking` — the basket is the booking flow.
- `communitycentrum/booking-policy` — what may enter a basket and who may commit it.
- `communitycentrum/public-venue-calendar` — availability is published, not inferred.

---
*This document follows the https://specscore.org/decision-specification*
