---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: Slot booking

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/slot-booking?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

A visitor books, online, without phoning anyone. They **assemble a basket** —
candidate assets and times drawn from what each room has published as available —
and then **commit it**, which creates one happening of `kind=booking` reserving
every asset in it, whole or not at all
([Decision 0003](../../../decisions/0003-basket-of-assets.md)). Taking a place at
an existing happening is the same act with a single item.

Drafting holds nothing. Committing checks availability, conflicts and capacity for
every item inside one transaction. What happens next — confirmed on the spot,
held pending a trustee's approval, or waiting on a deposit — is governed by
[booking-policy](../booking-policy/README.md). The form fills anonymously;
sign-in is required at submit and the draft survives it.

## Problem

Everything upstream tells a visitor the hall is free. This is where that becomes
income for the trust. Without it the availability work merely relocates the phone
call: the enquirer now knows Saturday is free and still has to reach a volunteer
to take it, so the empty hour stays empty for the same reason it always did.

The visitor also does not arrive knowing what they need. They arrive with a
birthday party in mind and work out, by looking, that it wants the hall and the
kitchen and somewhere to park. A flow that demands they pick one room first has
asked the wrong question — and a flow that books the three separately can hand
back two of them, leaving a hirer with a kitchen and no hall.

Two further failures must not be repeated. The last place must not be sold twice —
a race that produces two confirmed bookings for one seat costs the trust its
standing with two families at once. And an account must not be demanded before the
form is filled: the visitor is a stranger, the ask comes at submit, and the
half-typed booking must still be there afterwards.

## Behavior

### Assemble a basket, hold nothing

#### REQ: basket-assembly

A visitor MUST be able to assemble a **draft basket** of items, each item an asset
and a time span drawn from that asset's published availability
([room-availability](../room-availability/README.md)) minus what is already
reserved. Items MUST be addable and removable before commit. A draft basket MUST
**reserve nothing** — an abandoned browse must never block a hall. A draft MUST
survive being left and returned to, and MUST expire on its own so abandoned drafts
do not accumulate.

### Commit is whole or nothing

#### REQ: basket-commit

Committing a basket MUST create **one** happening of `kind=booking` reserving every
asset in the basket for its span. Availability, conflicts (including buffers) and
capacity MUST be checked for **every** item, and the check and the write MUST occur
inside a single transaction. If any item fails, the whole commit MUST be refused,
naming the item and the reason, and **nothing** MUST be reserved. Taking a place at
an existing bookable happening MUST use the same path with a single item, adding a
place to that happening rather than creating a new one.

### Capacity is enforced transactionally

#### REQ: capacity-enforced-transactionally

Accepting a booking MUST evaluate the **effective limit** — the lower of the asset's
resolved capacity under the layout in force and the happening's own value, for the
matching `(unit, kind)` pair — inside the same transaction as the write, so two
concurrent bookings for one remaining place cannot both succeed. A `(unit, kind)`
pair with no stated limit on either level MUST NOT be treated as unlimited: the
booking MUST be refused for that pair with an explicit "capacity not stated"
outcome, so an unconfigured room fails safe rather than overselling.

### The policy decides what happens next

#### REQ: policy-governs-outcome

The outcome of a commit MUST be determined by the applicable booking policy — the
strictest across the basket's assets, with any happening-level override — per
[booking-policy](../booking-policy/README.md). A booking requiring nothing MUST be
confirmed on submit; one requiring approval or a deposit MUST be created **pending**
and MUST hold its slot for the policy's hold duration. Eligibility MUST be checked
at submit as well as at display. A stored policy MUST determine behaviour: persisting
a mode and then treating every booking as automatic does not satisfy this.

### Sign-in at submit, not before

#### REQ: sign-in-at-submit

The basket MUST be assembled and the booking form filled with no account and no
session. Authentication MUST be required only at submit, and the entered draft MUST
survive the sign-in round trip and be committed afterwards without re-entry.
Anonymous authentication MUST NOT be used.

### Both sides see the booking and its state

#### REQ: booking-visible-to-both

After commit, the booking MUST be visible to the visitor who made it and to the
centre's admins, each showing its current state (`pending`, `confirmed`, `declined`,
`cancelled`, `lapsed`) and, while pending, its remaining hold. A state change made by
either party MUST become visible to the other. The centre MUST have a list of its
bookings filterable by asset and by state — Bookius today offers no list or query,
and an approval workflow without a queue to work through is unusable.

## Acceptance Criteria

### AC: visitor-assembles-a-basket (verifies REQ:basket-assembly)

**Scenario:** a birthday party needs three things
**Given** a centre publishing availability on its hall, kitchen and car park for Saturday afternoon
**When** a visitor adds all three to a basket and removes the car park again
**Then** the basket holds the hall and the kitchen, and none of the three has been reserved at any point.

### AC: draft-basket-holds-nothing (verifies REQ:basket-assembly)

**Scenario:** browsing does not block the hall
**Given** a visitor who assembled a basket and left without committing
**When** another visitor looks at the same slots
**Then** they are still offered, and the abandoned draft expires on its own.

### AC: basket-commits-as-one-happening (verifies REQ:basket-commit)

**Scenario:** one hire, one thing to manage
**Given** a basket holding the hall and the kitchen for Saturday 14:00–17:00
**When** the visitor commits it
**Then** a single happening of kind `booking` exists reserving both assets, and both show as busy on the public calendar.

### AC: one-unavailable-item-refuses-the-whole (verifies REQ:basket-commit)

**Scenario:** no half-hires
**Given** a basket of hall, kitchen and car park where the kitchen was taken while the basket was open
**When** the visitor commits
**Then** the commit is refused naming the kitchen, and neither the hall nor the car park is reserved.

### AC: visitor-books-place-at-happening (verifies REQ:basket-commit)

**Scenario:** a place at a class
**Given** a bookable happening with places remaining
**When** a visitor takes a place and commits
**Then** a booking against that existing happening exists, no new happening is created, and the remaining count on the happening page decreases by one.

### AC: last-place-race-refuses-one (verifies REQ:capacity-enforced-transactionally)

**Scenario:** two families, one seat
**Given** a happening with exactly one place remaining
**When** two bookings for that place are committed concurrently
**Then** exactly one is accepted and the other is refused as full, with no state in which both are confirmed.

### AC: unstated-capacity-fails-safe (verifies REQ:capacity-enforced-transactionally)

**Scenario:** an unconfigured room does not oversell
**Given** a room and happening that state no limit for the requested `(unit, kind)` pair
**When** a booking is committed for that pair
**Then** it is refused with a "capacity not stated" outcome rather than accepted as unlimited.

### AC: policy-decides-confirmed-or-pending (verifies REQ:policy-governs-outcome)

**Scenario:** the trustee keeps the gate where it matters
**Given** a hall whose policy requires nothing and a kitchen whose policy requires approval
**When** a visitor commits a basket of the hall alone, and then a basket of both
**Then** the first is confirmed on submit and the second is created pending, holding its slots for the policy's hold duration.

### AC: draft-survives-signin (verifies REQ:sign-in-at-submit)

**Scenario:** the ask comes last
**Given** a signed-out visitor who has assembled a basket and filled in the booking form
**When** they submit and complete sign-in
**Then** no sign-in was demanded before submit, the booking is created from the basket and draft they entered, and nothing is retyped.

### AC: both-parties-see-state (verifies REQ:booking-visible-to-both)

**Scenario:** the decision reaches the visitor
**Given** a `pending` booking
**When** a centre admin confirms it from the centre's booking list, filtered to that asset
**Then** the visitor sees it as `confirmed`, and the admin's list reflects the new state; while it was pending both could see the remaining hold.

## Architecture & Dependencies

- **Decisions** —
  [0002 Bookings are happenings](../../../decisions/0002-bookings-are-happenings.md)
  (Calendarius owns the happening, the reservation and the conflict check; **Bookius**
  keeps the public booking page and the payment axis),
  [0003 A booking is a basket of assets](../../../decisions/0003-basket-of-assets.md)
  and [0004 buffers](../../../decisions/0004-setup-teardown-buffers.md).
- **Prior art to reuse, not reinvent** — Bookius' transactional capacity enforcement
  is real and is the pattern the basket commit generalises to N items;
  `BookingTargetKind` is an open string, so `"room"` needs no Bookius release. The
  gaps to close are the ignored confirmation mode, the absent list/query and the
  absent recurrence.
- **What may be offered** — [room-availability](../room-availability/README.md).
- **What happens on commit** — [booking-policy](../booking-policy/README.md).
- **Effective limit** — layouts and the `min()` rule from
  [room-capacity](../room-capacity/README.md) and
  [room-bound-happenings](../room-bound-happenings/README.md).
- **Auth** — the signup-at-submit principle; an account exists to connect people, so
  it is required at the point a real commitment is made.

## Not Doing

- **Taking payment at commit**, or charging the deposit a policy may require — see
  [the invoicing idea](../../../ideas/hall-hire-invoicing.md). The precondition is
  room **rates**, which do not exist yet.
- **A cancellation and refund policy engine.**
- **Waiting lists** when a happening or a slot is full.
- **Recurring bookings by a visitor** — a hirer wanting every Tuesday still enquires.
- **Baskets spanning several time spans** — one window per basket in this slice.
- **Automatic reminders** before the booked date.

## Open Questions

- **Cancellation** — may a visitor cancel their own booking, and up to when? A trust
  needs notice; a hirer expects to be able to change their mind.
- **What does a refused commit leave behind?** Discarding the basket loses the
  visitor's work; keeping it means offering them a slot they cannot have. Probably
  keep it and mark the failed item, but it needs deciding.
- **Does an admin booking on a hirer's behalf** — the phone call that still happens —
  go through the same path, and does it skip the policy?

---
*This document follows the https://specscore.org/feature-specification*
