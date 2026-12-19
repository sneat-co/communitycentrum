---
format: https://specscore.org/decision-specification
status: Draft
---

# Decision: The venue is an asset, and rooms are its sub-assets

**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Tags:** assetus,calendarius,availability
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

Asked where a centre's availability should live — on each room, or once for the
whole centre — the founder answered with a question of his own:

> Maybe have top-level CC asset? Or just availability on space level?

The problem is real and mundane. A village hall has one caretaker, one set of
opening hours and one licence. Making an admin enter the same Monday-to-Friday
pattern six times, once per room, is the busywork that stops a centre publishing
availability at all — and an unpublished centre is invisible to every hirer.

But availability is not the only thing that wants a home above the room. Setup and
teardown buffers, the booking policy, and the slot duration a picker offers all
have the same shape: a sensible default for the building, occasionally overridden
by one room.

The deciding fact came from reading Assetus rather than from reasoning: it already
ships **`ParentAssetID` and `SubAssets`** on its relationships model. Asset nesting
is not something this product would have to invent.

## Decision

**A centre's building is itself an Assetus asset — the *venue* — and its rooms are
that asset's sub-assets. Defaults inherit down the asset tree.**

- Registering a centre creates one **venue asset** alongside the space.
- Rooms are created as **sub-assets** of the venue, using Assetus'
  existing `ParentAssetID` / `SubAssets` relationship.
- **Availability, setup/teardown buffers, booking policy and slot duration are
  declared on the venue and inherited by its rooms**, which may override any of
  them individually. An override is explicit; absence means inherit.
- The **venue is itself bookable**, so "hire the whole centre" is an ordinary
  booking of the venue asset rather than a special case.
- The venue asset carries the centre's **total capacity**, and no set of rooms may
  be created whose capacities exceed it — see below.
- **One space, one centre, one venue.** A trust running a hall *and* a separate
  scout hut registers two centres, which is also two subscriptions and consistent
  with the per-centre pricing rule.
- **Identity belongs to the space, not to the asset.** Assetus slugs are unique
  only within their space, so the public address is rooted at the globally-unique
  space slug ([Decision 0006](0006-public-url-shape.md)). The venue asset is the
  inheritance root and the bookable whole-building object; it is not the name.

### Total capacity constrains the rooms

The venue's capacity is its **total** for the building, in the same typed form as
a room's. Creating or editing a room MUST be refused where, for any
`(unit, kind)` pair, the sum across the venue's rooms of their **maximum
resolvable value** for that pair would exceed the venue's total.

This is deliberately the *static, structural* rule and not the dynamic one.
Founder ruling 2026-08-21: *"yes, it should limit how many people can book places
— but should be overridable with a log. I'd say it's a good question to have and
to resolve later. Let's for now just let venue have total capacity and not allow
to create assets with sum of capacities exceeding total one."*

So limiting **concurrent bookings** across rooms against the building total, and
the override-with-an-audit-log that must accompany it, are explicitly deferred.

## Rationale

Four things wanted a home above the room, and the asset tree gives all four one
mechanism instead of four bespoke fields. Putting availability on the *space*
would have solved exactly one of them and left buffers, policy and slot duration
each needing their own space-level field, their own inheritance rule and their own
override semantics — the same complexity three more times, and none of it reusable
by anything else in the fleet.

Making the venue an asset also gives "hire the whole centre" somewhere to live. A
village hall let as a single unit for a wedding is a completely ordinary hire, and
under a space-level model it has no object to attach to — the space is not a
bookable thing. As a venue asset it needs no new concept at all: it is a booking
like any other, and the basket can hold it.

Multi-building trusts settle the question on their own. A space-level pattern
forces one set of opening hours across a hall and a scout hut that genuinely differ.
Venues make that case correct by construction rather than by exception.

The static capacity rule is the right thing to build first because it is checkable
at the moment of editing, needs no runtime coordination, and fails safe: a building
licensed for 200 cannot be configured into rooms totalling 260. It will occasionally
be stricter than reality — a hall for 200 and a meeting room for 12 are refused even
though the trust knows they are never both full — and that is precisely why the
dynamic rule and its override log are wanted later rather than never. A conservative
constraint that annoys is recoverable; an optimistic one that overfills a licensed
building is not.

And it reuses rather than invents, which was the founder's explicit instruction on
the neighbouring question. `ParentAssetID`/`SubAssets` already exist; this decision
spends them rather than adding a parallel hierarchy.

## Declined Alternatives

### Availability on the space

The lighter option, and the one that looks simpler until the second requirement
arrives. Lost because it solves only availability: buffers, booking policy and slot
duration would each need their own space-level field and inheritance rule. It also
cannot express a trust with two buildings, and leaves "hire the whole centre" with
no object to book.

### Availability on each room only, entered per room

What this repo specified before. Lost on the practical failure it causes: six
identical patterns to type at setup, and a centre that therefore publishes none.
Kept as the **override**, which is where per-room entry genuinely belongs — the
Studio that closes at nine when the rest of the building closes at eleven.

### A new "venue" concept outside Assetus

A first-class venue entity of NoticeBoard's own. Lost against the standing rule
that NoticeBoard is a composition layer: a building is an asset, Assetus already
models assets and their nesting, and a parallel hierarchy would have to be taught
to every surface that already understands assets.

## Consequences at Decision Time

**Expected to follow:**

- Registration creates a venue asset, so the centre is never in a state with rooms
  but no building.
- Every inheritable setting needs one resolution function — *nearest explicit value
  walking up the tree* — used identically by availability, buffers, policy and slot
  duration.
- The public room page and the venue page become the same kind of page at two
  levels of the tree, which is a simplification, not a duplication.
- A booking basket can hold the venue itself; the conflict check must then treat a
  venue booking as occupying its rooms, and vice versa.

**Costs accepted:**

- Booking the whole venue must conflict with booking any of its rooms, in both
  directions. That is a containment-aware conflict check, and it is more than the
  flat overlap test the earlier model implied.
- Inherited values are invisible until someone looks for them: an admin who does
  not know the venue sets the hours will not find them on the room. Every
  inheriting field has to show its source.
- One more object at registration, and a migration path for any centre created
  before venues existed.

**Settled 2026-08-21:** capacity does **not** inherit as a default. The venue's
total is a **ceiling**, enforced structurally against the sum of its rooms.
**Deliberately left open:** the dynamic form — capping concurrent bookings across
rooms against the building total — and the override-with-a-log that has to come
with it.

## Observed Consequences

None observed yet.

## Affected Features

- `communitycentrum/rooms` — rooms become sub-assets of the venue.
- `communitycentrum/centre-registration` — registration creates the venue asset.
- `communitycentrum/room-availability` — declared on the venue, overridden per room.
- `communitycentrum/booking-policy` — inherits down the tree.
- `communitycentrum/room-bound-happenings` — buffers inherit; venue/room conflicts.
- `communitycentrum/public-venue-calendar` — the venue has a page of its own.
- `communitycentrum/room-capacity` — the venue total and the sum constraint.

---
*This document follows the https://specscore.org/decision-specification*
