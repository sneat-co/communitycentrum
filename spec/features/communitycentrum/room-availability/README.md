---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: Room availability

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-availability?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-availability?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-availability?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-availability?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

A centre **publishes when each asset can be booked**, as availability windows on
the asset (`kind=availability` happenings, per
[Decision 0002](../../../decisions/0002-bookings-are-happenings.md)). Bookable
time is **stated, never inferred** from the absence of bookings, so a hall can be
free on Christmas morning and still not bookable. Windows recur, carry a term,
and can be excepted for a single date. What a visitor is offered is availability
minus existing reservations minus buffers.

## Problem

*"Nobody has booked the hall on Christmas Day"* and *"the hall can be booked on
Christmas Day"* are different statements, and a system that treats them as the
same one will take a booking the centre then has to ring someone to cancel —
which is the exact failure the product exists to remove. Inferring availability
from silence is tempting because it needs no data entry, and wrong for the same
reason a blank diary does not mean a free day.

Real halls are also not available around the clock. There is a licence that ends
at eleven, a caretaker who is not there before nine, a Sunday morning the church
has in perpetuity, and a fortnight in August when the floor is being re-sealed. A
centre that cannot express those either takes bookings it must refuse by hand, or
refuses to publish anything at all — and the second is what actually happens.

This is also the surface that makes the visitor's basket possible. They do not
know at the start which rooms they need; they find out by seeing what is genuinely
free. That requires the room to say what it offers, not merely what it has not
yet lost.

## Behavior

### A centre publishes availability per asset

#### REQ: availability-is-published

Each asset MUST be able to carry **availability windows** declaring when it can be
booked, recorded as `kind=availability` happenings on that asset. An asset with no
availability windows MUST be treated as **not bookable**, and MUST NOT fall back to
"available whenever nothing else is booked". A centre MUST be able to see, per
asset, that it has published no availability — because an unpublished asset is
invisible to every hirer and is the most likely way to get a centre wrong.

### Availability recurs and ends

#### REQ: recurring-availability

An availability window MUST support recurrence with a term — "Monday to Friday,
09:00–23:00, until the end of next year" — reusing the Calendarius recurrence
fields, and MUST reject an unbounded recurrence for the same reason a hire cannot
run forever. A centre MUST be able to record **exceptions** that remove or replace
occurrences on named dates, so the fortnight the floor is re-sealed and the
Christmas closure do not require deleting the whole pattern.

### Offered time is availability minus what is taken

#### REQ: offered-slots-are-derived

The bookable time offered to a visitor for an asset MUST be its published
availability, **minus** every existing reservation of that asset, **minus** the
setup and teardown buffers those reservations imply
([Decision 0004](../../../decisions/0004-setup-teardown-buffers.md)). It MUST be
derived at read time from those sources, never maintained as a separate record
that can drift. A window shorter than any usable booking MUST NOT be offered as a
slot.

### Availability does not occupy the room

#### REQ: availability-does-not-reserve

An availability window MUST NOT reserve its asset and MUST NOT conflict with
another availability window or with a booking. It states that time is *bookable*,
not that it is *busy*. Overlapping availability windows MUST be permitted and MUST
resolve to their union.

## Acceptance Criteria

### AC: unpublished-asset-is-not-bookable (verifies REQ:availability-is-published)

**Scenario:** silence is not consent
**Given** a room with no availability windows and no bookings
**When** a visitor looks for bookable time on it
**Then** none is offered, and the centre's admin view shows that the room has published no availability.

### AC: closed-day-is-expressible (verifies REQ:recurring-availability)

**Scenario:** the hall is free on Christmas morning and still not bookable
**Given** a room available Monday to Sunday 09:00–23:00 with an exception removing 25 December
**When** a visitor looks for bookable time on 25 December
**Then** none is offered, even though nothing is booked that day.

### AC: recurring-availability-needs-a-term (verifies REQ:recurring-availability)

**Scenario:** availability cannot run forever
**Given** an admin creating a weekday availability pattern
**When** they supply neither an end date nor an occurrence count
**Then** it is refused, and supplying either one allows it.

### AC: offered-slots-exclude-reservations (verifies REQ:offered-slots-are-derived)

**Scenario:** what is left after what is taken
**Given** a room available Saturday 09:00–23:00 with an existing hire 14:00–17:00 and 15 minutes of teardown
**When** a visitor views the room's bookable time for that Saturday
**Then** the offered slots run 09:00–13:45 and 17:15–23:00, and the offer changes with no separate publish step when the hire moves.

### AC: overlapping-availability-unions (verifies REQ:availability-does-not-reserve)

**Scenario:** two patterns, no clash
**Given** a room with a weekday pattern 09:00–17:00 and a separate evening pattern 18:00–23:00 that a third pattern overlaps
**When** they are saved
**Then** none is refused as a conflict and the bookable time is their union.

## Architecture & Dependencies

- **Model** — `kind=availability` happenings on the Assetus asset, per
  [Decision 0002](../../../decisions/0002-bookings-are-happenings.md); the kind
  already exists in Calendarius.
- **Recurrence and exceptions** — Calendarius `Repeats`/`Weekdays`/`Weeks` plus
  `Adjustments`, which already models per-occurrence changes.
- **Buffers** — [Decision 0004](../../../decisions/0004-setup-teardown-buffers.md);
  offered slots shrink by the buffers of the reservations around them.
- **Consumers** — [slot-booking](../slot-booking/README.md) can only offer what is
  published here; [public-venue-calendar](../public-venue-calendar/README.md)
  shows it; [room-bound-happenings](../room-bound-happenings/README.md) is what
  occupies it.

## Not Doing

- **Pricing availability differently by time** — peak/off-peak rates are part of
  the rates work, not this.
- **Capacity varying by window** — capacity is a property of the room, not of when.
- **Auto-generating availability** from opening hours entered elsewhere.
- **Approving or restricting who sees which window** — who may *book* it is
  [booking-policy](../booking-policy/README.md).

## Open Questions

- **Is availability per asset, or can a centre set an opening pattern once** and
  have rooms inherit it? Most halls have one caretaker and one set of opening
  hours, so per-asset entry may be busywork that stops centres publishing at all.
- **Minimum and maximum booking length, and slot granularity** — is a room offered
  in hours, half-hours, or as a free span within the window? This decides what the
  visitor's picker looks like.
- **Do exceptions need a reason** that a visitor sees ("closed for maintenance")
  rather than the time silently not being there?
