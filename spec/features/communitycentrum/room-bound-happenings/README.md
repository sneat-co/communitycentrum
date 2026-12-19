---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: Room-bound happenings

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

Every happening in a `community-center` space names **one or more assets** of that
centre — a hall, or a hall and a kitchen and the car park — and reserves each of
them for each of its occurrences. The reservation is **wider than the published
time** by the room's configurable setup and teardown buffers, so back-to-back
bookings do not collide in the car park while looking fine on screen. Recurring
happenings must carry a term. A happening declares the **layout** it uses, which
resolves each room's flex capacity, and may declare its own organiser capacity on
top, capped by the resolved room.

Per [Decision 0003](../../../decisions/0003-basket-of-assets.md) (a booking is a
basket of assets) and
[Decision 0004](../../../decisions/0004-setup-teardown-buffers.md) (a reservation
is wider than its published time).

## Problem

A centre's calendar is worthless unless every entry says *where*. "Yoga, Tuesday
7pm" answers nothing a caretaker, a hirer or a second organiser needs; "Yoga,
Tuesday 7pm, Studio" answers all three. Yet Calendarius happenings today can exist
without any asset at all, so nothing forces the one field the whole product
depends on.

Worse, Calendarius has **no conflict detection**. Two happenings can be created in
the same room at the same time and the system will cheerfully hold both — the
double-booking a centre hires software to prevent, and the failure that most
damages a trust's standing with its own community.

One asset per happening is not enough either. A fête takes the hall and the car
park; a wedding takes the hall, the kitchen and the car park. Modelled as separate
bookings, those can be half-confirmed and half-refused, leaving a hirer with a
kitchen and no hall — so the hire has to be one happening over several assets,
committing whole or not at all.

Recurrence needs a boundary for the same reason a hire agreement has a term: an
unbounded recurrence in a room-reserving model reserves the room until the end of
time, quietly making it unbookable for every future hirer.

And a booking that fits on paper can still be impossible in practice. The hall is
hired two till five and five till eight; the caretaker needs fifteen minutes to
stack the chairs. Without buffers the system sees no conflict and the two hirers
meet in the doorway.

## Behavior

### A centre happening names its assets

#### REQ: assets-required

Creating or editing a happening in a `community-center` space MUST require at
least one asset of that centre, and MUST permit more than one. The editor MUST
block save while no asset is selected, and the requirement MUST apply identically
to single-occurrence and recurring happenings. Every asset MUST belong to the same
centre space; an asset from another centre MUST NOT be selectable.

### Recurring happenings have a term

#### REQ: recurring-term

A recurring happening MUST carry an explicit end to its recurrence — an end date
or a number of occurrences — reusing the existing Calendarius recurrence fields.
An unbounded recurrence MUST NOT be creatable in a `community-center` space, and
an existing unbounded recurrence MUST be surfaced for the admin to bound rather
than silently truncated.

### The reservation window is wider than the published one

#### REQ: reservation-window

Setup and teardown durations in minutes MUST be declarable on the **venue** and
inherited by its rooms, which MAY override them individually
([Decision 0005](../../../decisions/0005-venue-is-an-asset.md)); they default to
zero, and a happening MAY override them again for itself. An occurrence's
**reservation window** MUST be its published start minus setup to its published
end plus teardown, and MUST be the window the conflict check uses. The
**published window** MUST be the only one shown as the event on any visitor-facing
surface; where buffers are shown to an admin they MUST render as distinct
setup/teardown bands, visibly not the event.

### A happening reserves every asset it names

#### REQ: asset-reservation

Each occurrence MUST reserve **every** asset the happening names, for that
occurrence's reservation window. A reservation MUST propagate through **asset
containment**: reserving a venue MUST make its rooms unavailable, and reserving any
room MUST make its venue unavailable as a whole, so "hire the whole centre" and
"hire the Studio" cannot both be sold for the same hour. Creating, moving, extending or unbounding a
happening such that any occurrence's reservation window overlaps an existing
reservation of any of its assets MUST be **refused**, and the refusal MUST name
the asset, the conflicting happening and the conflicting time — never a bare
"conflict" and never a silent partial save. Where a recurring happening conflicts
on some occurrences only, the refusal MUST list which. Where the overlap falls
only inside a buffer, the refusal MUST say so, since the gap looks free on the
published calendar.

### The layout and the organiser's own limit

#### REQ: happening-layout-and-capacity

A happening MUST resolve each of its assets under a **layout** — a choice of one
alternative per flex capacity group, defaulting to each group's default — and the
resolved values MUST be the ceiling for that occurrence. A happening MAY declare
its own capacity entries on top; for any `(unit, kind)` pair, a declared happening
value MUST NOT exceed the resolved asset value for that pair, and where the
happening declares nothing for a pair the resolved asset value applies. The
happening's capacity and layout MUST be editable by whoever runs that happening,
independently of who may edit the room's licensed limits.

## Acceptance Criteria

### AC: happening-requires-an-asset (verifies REQ:assets-required)

**Scenario:** a happening cannot be saved without a room
**Given** the happening editor in a `community-center` space
**When** an admin fills in title and time but selects no asset
**Then** save is blocked with a message naming the missing asset, for both single and recurring happenings.

### AC: happening-may-hold-several-assets (verifies REQ:assets-required)

**Scenario:** the fête takes the hall and the car park
**Given** a centre with a Main Hall and a car park
**When** an admin creates one happening naming both
**Then** it saves as a single happening holding both assets, and each is reserved for its occurrences.

### AC: assets-must-belong-to-centre (verifies REQ:assets-required)

**Scenario:** assets of other centres are not offered
**Given** two centres, each with its own rooms
**When** an admin opens the asset picker in the first centre
**Then** only the first centre's assets are selectable.

### AC: recurring-requires-term (verifies REQ:recurring-term)

**Scenario:** a recurrence must end
**Given** a recurring happening being created in a centre
**When** the admin supplies neither an end date nor an occurrence count
**Then** save is refused, and supplying either one allows it.

### AC: overlapping-occurrence-refused (verifies REQ:asset-reservation)

**Scenario:** the room is not double-booked
**Given** the Main Hall reserved on Saturday 14:00–17:00 by an existing happening
**When** an admin creates a second happening on the Main Hall on Saturday 16:00–18:00
**Then** the creation is refused, naming the asset, the existing happening and the overlapping time; and the same refusal occurs when an existing happening is *moved* into that span.

### AC: conflict-on-any-asset-refuses-the-whole (verifies REQ:asset-reservation)

**Scenario:** one busy asset stops the whole hire
**Given** a happening naming the Main Hall, the kitchen and the car park, where only the kitchen is already reserved for that time
**When** the admin saves it
**Then** the whole happening is refused, naming the kitchen, and none of the three assets is reserved.

### AC: venue-booking-blocks-its-rooms (verifies REQ:asset-reservation)

**Scenario:** hiring the whole centre takes the Studio with it
**Given** a venue booked whole on Saturday afternoon
**When** someone tries to book the Studio, one of its rooms, for that afternoon
**Then** it is refused naming the venue booking; and the reverse — booking the whole venue while the Studio is booked — is refused too.

### AC: partial-recurrence-conflict-listed (verifies REQ:asset-reservation)

**Scenario:** a weekly series that clashes only twice
**Given** a weekly happening for twelve weeks in the Studio, two of whose occurrences overlap existing reservations
**When** the admin saves it
**Then** the save is refused and the two conflicting occurrences are listed by date, with no partial series written.

### AC: buffer-only-overlap-is-refused-and-explained (verifies REQ:reservation-window)

**Scenario:** the caretaker still needs fifteen minutes
**Given** a Main Hall with 15 minutes teardown, hired 14:00–17:00
**When** an admin creates a second happening on the hall at 17:00–20:00
**Then** it is refused, and the refusal says the overlap falls in the teardown buffer rather than reporting a plain clash.

### AC: published-window-is-what-visitors-see (verifies REQ:reservation-window)

**Scenario:** the event does not start at 13:45
**Given** a happening published 14:00–17:00 on a room with 15 minutes of setup and teardown
**When** a visitor views the public calendar and the happening page
**Then** both show 14:00–17:00, and no buffer time appears as part of the event.

### AC: zero-buffer-is-the-default (verifies REQ:reservation-window)

**Scenario:** the feature is invisible until wanted
**Given** a newly created room with no buffers configured
**When** two happenings are created back to back at 17:00
**Then** neither is refused, because setup and teardown default to zero.

### AC: layout-resolves-the-ceiling (verifies REQ:happening-layout-and-capacity)

**Scenario:** the layout decides the numbers
**Given** a hall that is either 30 seated or 20 seated and 15 standing
**When** a happening declares the standing layout
**Then** its ceiling for that occurrence is 20 sitting and 15 standing, not 30 sitting.

### AC: happening-capacity-capped-by-resolved-room (verifies REQ:happening-layout-and-capacity)

**Scenario:** the organiser cannot raise the building's limit
**Given** a hall resolving to 200 standing under the layout in force
**When** an organiser sets the happening's `{human, standing}` capacity to 20
**Then** it is accepted; and setting it to 400 is refused, naming the room's resolved limit.

### AC: happening-inherits-resolved-capacity (verifies REQ:happening-layout-and-capacity)

**Scenario:** an undeclared pair falls through to the room
**Given** a hall resolving to `{human, sitting, 120}` and a happening declaring only `{human, standing, 50}`
**When** the effective limit for `{human, sitting}` is read
**Then** it is the room's resolved 120.

## Architecture & Dependencies

- **Decisions** —
  [0002 Bookings are happenings](../../../decisions/0002-bookings-are-happenings.md)
  (the reservation, the conflict check and the asset link live in **Calendarius**,
  not in NoticeBoard and not in Bookius; GameTable needs the same mechanism),
  [0003 A booking is a basket of assets](../../../decisions/0003-basket-of-assets.md)
  (one-to-many, all-or-nothing) and
  [0004 A reservation is wider than its published time](../../../decisions/0004-setup-teardown-buffers.md).
- **Asset link** — the happening's relation to its Assetus `dwelling` assets via
  Calendarius' existing `WithRelated`, generalised from one to many.
- **Recurrence** — existing Calendarius `Repeats`/`Weekdays`/`Weeks`, plus the term.
- **Capacity** — groups, layouts and the `min()` rule from
  [room-capacity](../room-capacity/README.md) and
  [Decision 0001](../../../decisions/0001-capacity-on-asset-and-happening.md).
- **Availability** — what a room publishes as bookable is
  [room-availability](../room-availability/README.md); this Feature is what
  *occupies* it.
- **Consumers** — [public-venue-calendar](../public-venue-calendar/README.md)
  derives free/busy from these reservations;
  [slot-booking](../slot-booking/README.md) writes new ones as baskets.

## Not Doing

- **A basket spanning several time spans** — the hall on Saturday *and* the kitchen
  on Sunday as one hire. One window per happening in this slice.
- **Equipment and resource booking** — chairs, projector, the urn.
- **Staff or steward assignment** to an occurrence.
- **Overriding a conflict** — no "book it anyway" escape hatch.
- **Charging for buffer time** — see Decision 0004's open question.

## Open Questions

- **Do `kind=availability` happenings reserve their asset?** An availability window
  says *bookable*, not *busy* — so presumably not, but the conflict check must
  know, and the two kinds share a model.
- **Can a happening's assets have different time spans within one hire?** Ruled out
  above for this slice, but a wedding that wants the kitchen from noon and the hall
  from four is an ordinary request.
- **Who may bound an existing unbounded recurrence** migrated in from elsewhere?
- **Does changing a room's buffer re-check existing reservations?** Widening a
  buffer can retroactively create conflicts in a diary people are relying on.

---
*This document follows the https://specscore.org/feature-specification*
