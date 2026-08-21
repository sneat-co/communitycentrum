---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: Room-bound happenings

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-bound-happenings?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

Every happening in a `community-center` space is **tied to exactly one room**, and a
room-bound happening **reserves** that room for each of its occurrences. The happening
editor forces room selection for single and recurring happenings alike; a recurring
happening must carry a term (an end date or an occurrence count); and an occurrence
that overlaps an existing reservation of the same room is refused with an explicit
conflict. A happening may also declare the **organiser's** capacity, in the same
`{unit, kind, value}` shape as the room's, capped by the room's.

## Problem

A centre's calendar is worthless unless every entry says *where*. "Yoga, Tuesday 7pm"
answers nothing a caretaker, a hirer or a second organiser needs; "Yoga, Tuesday 7pm,
Studio" answers all three. Yet Calendarius happenings today can exist without any
asset at all, so nothing forces the one field the whole product depends on.

Worse, Calendarius has **no conflict detection**. Two happenings can be created in the
same room at the same time and the system will cheerfully hold both — which is the
double-booking the centre hires software to prevent, and the failure mode that most
damages a trust's standing with its own community. The reservation and the conflict
check are the missing mechanism, not a nicety.

Recurrence needs a boundary for the same reason. Calendarius already supports
`Repeats`/`Weekdays`/`Weeks`, but an unbounded recurrence in a room-reserving model
reserves the room until the end of time, quietly making the room unbookable for every
future hirer. Every real hall-hire agreement has a term; the model should too.

## Behavior

### A centre happening names its room

#### REQ: room-required

Creating or editing a happening in a `community-center` space MUST require selecting
exactly one room of that centre. The editor MUST block save while no room is
selected, and the requirement MUST apply identically to single-occurrence and
recurring happenings. The room MUST be an Assetus `dwelling` asset belonging to the
same centre space; a room from another centre MUST NOT be selectable.

### Recurring happenings have a term

#### REQ: recurring-term

A recurring happening MUST carry an explicit end to its recurrence — an end date or a
number of occurrences — reusing the existing Calendarius recurrence fields. An
unbounded recurrence MUST NOT be creatable in a `community-center` space, and an
existing unbounded recurrence MUST be surfaced for the admin to bound rather than
silently truncated.

### A room-bound happening reserves its room

#### REQ: room-reservation

Each occurrence of a room-bound happening MUST reserve its room for that occurrence's
time span. Creating, moving, extending or un-bounding a happening such that any of its
occurrences overlaps an existing reservation of the same room MUST be **refused**,
and the refusal MUST name the conflicting happening and the conflicting time — never
a bare "conflict" or a silent partial save. Where a recurring happening conflicts on
some occurrences only, the refusal MUST list which.

### The organiser's own limit

#### REQ: happening-capacity

A happening MAY declare its own capacity set in the same `{unit, kind, value}` shape
as a room's. For any `(unit, kind)` pair, a declared happening value MUST NOT exceed
the room's value for that pair; where the happening declares no entry for a pair, the
room's entry applies unchanged. The happening's set MUST be editable by whoever runs
that happening, independently of who may edit the room's licensed limit.

## Acceptance Criteria

### AC: happening-requires-room (verifies REQ:room-required)

**Scenario:** a happening cannot be saved without a room
**Given** the happening editor in a `community-center` space
**When** an admin fills in title and time but selects no room
**Then** save is blocked with a message naming the missing room, for both single and recurring happenings.

### AC: room-must-belong-to-centre (verifies REQ:room-required)

**Scenario:** rooms of other centres are not offered
**Given** two centres, each with its own rooms
**When** an admin opens the room picker in the first centre
**Then** only the first centre's rooms are selectable.

### AC: recurring-requires-term (verifies REQ:recurring-term)

**Scenario:** a recurrence must end
**Given** a recurring happening being created in a centre
**When** the admin supplies neither an end date nor an occurrence count
**Then** save is refused, and supplying either one allows it.

### AC: overlapping-occurrence-refused (verifies REQ:room-reservation)

**Scenario:** the room is not double-booked
**Given** the Main Hall reserved on Saturday 14:00–17:00 by an existing happening
**When** an admin creates a second happening on the Main Hall on Saturday 16:00–18:00
**Then** the creation is refused, naming the existing happening and the overlapping time; and the same refusal occurs when an existing happening is *moved* into that span.

### AC: partial-recurrence-conflict-listed (verifies REQ:room-reservation)

**Scenario:** a weekly series that clashes only twice
**Given** a weekly happening for twelve weeks in the Studio, two of whose occurrences overlap existing reservations
**When** the admin saves it
**Then** the save is refused and the two conflicting occurrences are listed by date, with no partial series written.

### AC: happening-capacity-capped-by-room (verifies REQ:happening-capacity)

**Scenario:** the organiser cannot raise the building's limit
**Given** a hall carrying `{human, standing, 200}`
**When** an organiser sets the happening's `{human, standing}` capacity to 20
**Then** it is accepted; and setting it to 400 is refused, naming the room's limit.

### AC: happening-inherits-room-capacity (verifies REQ:happening-capacity)

**Scenario:** an undeclared pair falls through to the room
**Given** a hall carrying `{human, sitting, 120}` and a happening declaring only `{human, standing, 50}`
**When** the effective limit for `{human, sitting}` is read
**Then** it is the room's 120.

## Architecture & Dependencies

- **Decision** —
  [0002 Bookings are happenings](../../../decisions/0002-bookings-are-happenings.md):
  the reservation, the conflict check and the room link all live in **Calendarius**,
  not in NoticeBoard and not in Bookius. GameTable needs the same mechanism.
- **Room link** — the happening's relation to its Assetus `dwelling` asset via
  Calendarius' existing `WithRelated`.
- **Recurrence** — existing Calendarius `Repeats`/`Weekdays`/`Weeks`, plus the term.
- **Capacity** — the triple shape and the `min()` rule from
  [room-capacity](../room-capacity/README.md) and
  [Decision 0001](../../../decisions/0001-capacity-on-asset-and-happening.md).
- **Consumers** — [public-venue-calendar](../public-venue-calendar/README.md) derives
  free/busy from these reservations; [slot-booking](../slot-booking/README.md) writes
  new ones.

## Not Doing

- **Multi-room happenings** — a fête using the hall *and* the car park. One room per
  happening in this slice; see Open Questions.
- **Setup and teardown buffers** — the fifteen minutes before and after that a
  caretaker actually needs.
- **Equipment and resource booking** — chairs, projector, the urn.
- **Staff or steward assignment** to an occurrence.
- **Overriding a conflict** — no "book it anyway" escape hatch in this slice.

## Open Questions

- **Multi-room happenings.** Real fêtes and wedding hires take several spaces at once.
  Modelling them as one happening with several rooms, or as several linked happenings,
  changes the conflict check materially — worth settling before the check is written.
- **Setup/teardown buffers.** If a buffer is part of the reservation it changes what
  counts as an overlap; if it is not, back-to-back bookings will collide in reality
  while looking fine on screen.
- **Do `kind=availability` happenings reserve the room?** An availability window says
  *bookable*, not *busy* — so presumably not, but the conflict check must know.
- **Who may bound an existing unbounded recurrence** migrated in from elsewhere?
