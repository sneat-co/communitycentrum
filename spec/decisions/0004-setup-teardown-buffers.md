---
format: https://specscore.org/decision-specification
status: Draft
---

# Decision: A reservation is wider than its published time

**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Tags:** bookings,calendarius,assetus
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

A caretaker needs fifteen minutes to put the chairs out and fifteen to stack them
again. The hall is *hired* from two until five; it is *occupied* from a quarter
to two until a quarter past five.

If the system knows only the hired window, two back-to-back bookings — two till
five, five till eight — look perfectly fine on screen and collide in the car
park. If it instead pads the hired window and shows the padded one, every public
page lies about when the event starts, and the hirer who was told "two o'clock"
sees "1:45" and rings to ask why.

Asked for a recommendation, the founder said: *"Need your suggestion — preferably
configurable."*

## Decision

**A reservation is wider than its published time, by a configurable setup and
teardown buffer, and only the published time is ever shown as the event.**

- A **published window** — what the happening says it is; what appears on the
  public calendar, the happening page and the hirer's confirmation.
- A **reservation window** — published start minus setup, published end plus
  teardown. This is the only window the **conflict check** uses.
- **Setup and teardown are configured per room**, in minutes, defaulting to
  **zero**, and may be **overridden per happening** — a wedding needs two hours
  of setup that a committee meeting does not.
- Buffers are **never** shown as part of the event. Where a centre admin needs to
  see them — a room diary, a caretaker's view — they render as distinct
  setup/teardown bands, visibly not the event itself.
- The published window is what capacity, pricing and attendance attach to.
  Buffers affect availability only.

## Rationale

The whole difficulty is that two different questions want two different answers
from the same booking. *When is the party?* is answered by the published window.
*When is the room unusable by anyone else?* is answered by the reservation
window. Storing one and deriving the other keeps them from ever disagreeing;
storing both as user-editable fields guarantees that one day they will.

Defaulting to zero matters more than it looks. Most rooms genuinely need no
buffer — a meeting room turns over instantly — and a non-zero default would
silently shrink every centre's bookable day the moment they signed up, which they
would experience as the software losing them bookings. Zero is also the value
that makes the feature invisible until someone wants it.

Per-room configuration with per-happening override is the shape because that is
where the knowledge lives: the *room* knows it takes fifteen minutes to set up,
and the *organiser* knows this particular wedding takes two hours.

## Declined Alternatives

### No buffers; hirers pad their own booking times

What every simple system does, and it is not absurd — a hirer can book two till
five-thirty. Lost because it moves an operational fact into user-entered data,
so the padding is inconsistent, invisible as padding, and charged for as hire
time when rates arrive. It also cannot express the *centre's* own requirement,
which is the one that stops the collision.

### Buffers folded into the published time

One window, no derivation, no possibility of the two disagreeing. Lost because
every public surface would then advertise the wrong start time, and the
correction — "the event is actually at two" — has nowhere to live.

### A fixed global buffer for the whole centre

Simplest configurable option. Lost because a centre's rooms differ exactly on
this: the main hall needs the chairs out, the meeting room does not. A global
value would be set to the largest room's need and would waste the rest.

## Consequences at Decision Time

**Expected to follow:**

- Conflict detection compares reservation windows, not published windows — so the
  check must derive them, and every test of it must cover a pair that overlaps
  only in the buffer.
- Availability shown to a visitor narrows accordingly: a room free two till eight
  with a fifteen-minute teardown offers its next slot from 5:15, not 5:00.
- An admin room diary needs a way to render bands that are reservations but not
  events.

**Costs accepted:**

- Two windows per happening, and a standing obligation that no public surface
  ever renders the wrong one.
- A hirer can be refused a slot that *looks* free on the public calendar, if the
  gap is smaller than the buffers. The refusal has to say so in words, or it
  reads as a bug.
- Changing a room's buffer retroactively changes what conflicts, so it needs the
  same care as changing a licensed capacity.

**Deliberately left open:** whether buffer time is chargeable once rates exist —
it is real occupancy the trust cannot resell, but hirers will not expect to pay
for it.

## Observed Consequences

None observed yet.

## Affected Features

- `communitycentrum/room-bound-happenings` — the conflict check uses reservation windows.
- `communitycentrum/rooms` — a room configures its setup and teardown minutes.
- `communitycentrum/public-venue-calendar` — published windows only.
- `communitycentrum/slot-booking` — offered slots respect buffers.

---
*This document follows the https://specscore.org/decision-specification*
