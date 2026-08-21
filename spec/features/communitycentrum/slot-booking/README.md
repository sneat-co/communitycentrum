---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: Slot booking

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

A visitor books, online, without phoning anyone. Two shapes, one mechanism: taking a
**place at an existing happening**, and taking a **slot of free time on a room**,
which creates a new happening of kind `booking` on that room. Confirmation is
**configurable per happening, per room** — `automatic` confirms on submit,
`request` creates a pending booking for a centre admin to approve — and the mode is
honoured, not merely stored. Capacity is checked against the effective limit inside
the same transaction that writes the booking. The form fills anonymously; sign-in is
required at submit and the draft survives it.

## Problem

Everything upstream tells a visitor the hall is free. This is where that becomes
income for the trust. Without it the availability work merely relocates the phone
call: the enquirer now knows Saturday is free and still has to reach a volunteer to
take it, so the empty hour stays empty for the same reason it always did.

The obstacle is that a centre admin will not accept a system that takes the decision
away from them. Some things — the toddler group, a regular class — should confirm
themselves. Others — a wedding, an eighteenth, anything involving a bar — should
land as a request a trustee looks at. A system offering only one of those modes is
declined by half the market. Bookius today **persists** a confirmation mode and then
ignores it, treating every booking as automatic; that gap is precisely the promise
NoticeBoard's landing makes.

Two further failures must not be repeated. The last place must not be sold twice — a
race that produces two confirmed bookings for one seat costs the trust its reputation
with two families at once. And an account must not be demanded before the form is
filled: the visitor is a stranger, the ask comes at submit, and the half-typed booking
must still be there afterwards.

## Behavior

### Two booking shapes, one mechanism

#### REQ: two-booking-shapes

A visitor MUST be able to (a) take a place at an existing bookable happening, and
(b) take a free slot on a room, which MUST create a happening of kind `booking` on
that room per
[Decision 0002](../../../decisions/0002-bookings-are-happenings.md). Both shapes MUST
pass through the same capacity check and the same room-conflict check; a room slot
booking MUST be refused if it overlaps an existing reservation of that room.

### Confirmation mode is configurable and honoured

#### REQ: configurable-confirmation

Each bookable happening and each room MUST carry a confirmation mode of `automatic` or
`request`, settable by a centre admin, with the happening's mode taking precedence
over the room's default. In `automatic` the booking MUST be **confirmed** on submit.
In `request` it MUST be created **pending**, MUST NOT count as confirmed, and MUST
require an explicit admin decision to become confirmed or declined. The stored mode
MUST determine behaviour — a persisted-but-ignored mode does not satisfy this
requirement.

### Capacity is enforced transactionally

#### REQ: capacity-enforced-transactionally

Accepting a booking MUST evaluate the **effective limit** — the lower of the room's
and the happening's value for the matching `(unit, kind)` pair — and MUST perform that
check and the write inside a single transaction, so two concurrent bookings for one
remaining place cannot both succeed. A `(unit, kind)` pair with no stated limit on
either level MUST NOT be treated as unlimited: the booking MUST be refused for that
pair with an explicit "capacity not stated" outcome, so an unconfigured room fails
safe rather than overselling.

### Sign-in at submit, not before

#### REQ: sign-in-at-submit

The booking form MUST be fillable with no account and no session. Authentication MUST
be required only at submit, and the entered draft MUST survive the sign-in round trip
and be submitted afterwards without re-entry. Anonymous authentication MUST NOT be
used.

### Both sides see the booking and its state

#### REQ: booking-visible-to-both

After submit, the booking MUST be visible to the visitor who made it and to the
centre's admins, each showing its current state (`pending`, `confirmed`, `declined`,
`cancelled`). A state change made by either party MUST become visible to the other.
The centre MUST have a list of its bookings that can be filtered by room and by state
— Bookius today offers no list or query, and an approval workflow without a queue to
work through is unusable.

## Acceptance Criteria

### AC: visitor-books-place-at-happening (verifies REQ:two-booking-shapes)

**Scenario:** a place at a class
**Given** a bookable happening with places remaining
**When** a visitor takes a place and submits
**Then** a booking against that happening exists and the remaining count on the happening page decreases by one.

### AC: visitor-books-free-slot (verifies REQ:two-booking-shapes)

**Scenario:** hiring the hall on Saturday
**Given** the Main Hall free on Saturday 14:00–17:00
**When** a visitor books that slot
**Then** a happening of kind `booking` is created on the Main Hall for that span and the room shows as busy on the public calendar.

### AC: slot-booking-refused-on-conflict (verifies REQ:two-booking-shapes)

**Scenario:** the slot went while the form was open
**Given** a visitor submitting a slot that has since been reserved
**When** the submit is processed
**Then** it is refused with the conflicting time named, and no happening is created.

### AC: automatic-mode-confirms (verifies REQ:configurable-confirmation)

**Scenario:** the toddler group books itself
**Given** a happening whose confirmation mode is `automatic`
**When** a visitor submits a booking
**Then** the booking is confirmed immediately, with no admin action.

### AC: request-mode-creates-pending (verifies REQ:configurable-confirmation)

**Scenario:** the trustee keeps the gate
**Given** a room whose confirmation mode is `request` and a happening that does not override it
**When** a visitor submits a booking
**Then** the booking is created `pending`, is not confirmed, and becomes `confirmed` or `declined` only by an explicit admin decision.

### AC: last-place-race-refuses-one (verifies REQ:capacity-enforced-transactionally)

**Scenario:** two families, one seat
**Given** a happening with exactly one place remaining
**When** two bookings for that place are submitted concurrently
**Then** exactly one is accepted and the other is refused as full, with no state in which both are confirmed.

### AC: unstated-capacity-fails-safe (verifies REQ:capacity-enforced-transactionally)

**Scenario:** an unconfigured room does not oversell
**Given** a room and happening that state no limit for the requested `(unit, kind)` pair
**When** a booking is submitted for that pair
**Then** it is refused with a "capacity not stated" outcome rather than accepted as unlimited.

### AC: draft-survives-signin (verifies REQ:sign-in-at-submit)

**Scenario:** the ask comes last
**Given** a signed-out visitor who has filled in the booking form
**When** they submit and complete sign-in
**Then** no sign-in was demanded before submit, the booking is created from the draft they entered, and nothing is retyped.

### AC: both-parties-see-state (verifies REQ:booking-visible-to-both)

**Scenario:** the decision reaches the visitor
**Given** a `pending` booking
**When** a centre admin confirms it from the centre's booking list, filtered to that room
**Then** the visitor sees it as `confirmed`, and the admin's list reflects the new state.

## Architecture & Dependencies

- **Decision** —
  [0002 Bookings are happenings](../../../decisions/0002-bookings-are-happenings.md).
  Calendarius owns the happening, the reservation and the conflict check; **Bookius**
  keeps the public booking page and the payment axis.
- **Prior art to reuse, not reinvent** — Bookius' transactional capacity enforcement
  is real and is the pattern for `capacity-enforced-transactionally`;
  `BookingTargetKind` is an open string, so `"room"` needs no Bookius release. The
  gaps to close are the ignored `BookingConfirmationMode`, the absent list/query and
  the absent recurrence.
- **Effective limit** — `min()` over `(unit, kind)` from
  [room-capacity](../room-capacity/README.md) and
  [room-bound-happenings](../room-bound-happenings/README.md).
- **Auth** — the signup-at-submit principle; an account exists to connect people, so
  it is required at the point a real commitment is made.

## Not Doing

- **Taking payment at booking**, deposits, or invoicing the hirer — see
  [the invoicing idea](../../../ideas/hall-hire-invoicing.md). The precondition is
  room **rates**, which do not exist yet.
- **A cancellation and refund policy engine.**
- **Waiting lists** when a happening is full.
- **Recurring bookings by a visitor** — a hirer wanting every Tuesday still enquires.
- **Automatic reminders** before the booked date.

## Open Questions

- **Does a `pending` request hold the place while it waits?** If it does, an
  unanswered request blocks the room; if it does not, an approved request can find its
  slot gone. Most likely: it holds, with an expiry — but the expiry length is a
  product decision, and it needs one.
- **Who may approve** a `request` booking — any centre admin, or a nominated role?
- **Cancellation** — can a visitor cancel their own booking, and up to when?
- **What does the visitor need to supply** beyond identity — expected numbers, purpose
  of hire, whether alcohol is served? A trust's insurance often turns on the answers.
