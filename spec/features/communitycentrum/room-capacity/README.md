---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: Room capacity

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

A room's capacity is a set of **capacity groups**. A **fixed** group's entries
always apply; a **flex** group's entries are mutually exclusive alternatives over
the same floor space, of which exactly one applies at a time. Each entry is a
typed triple `{unit, kind, value}` — units `human`/`dog`/`vehicle`, kinds
`standing`/`sitting`/`entry`, both open vocabularies.

A **layout** is a choice of one alternative per flex group, and resolving a room
under a layout gives the numbers a booking is actually checked against. The
founder's own hall: 20 seats fixed, and a main floor that is *either* 10 more
seats *or* 15 standing places — so the room is either **30 seated** or **20
seated and 15 standing**, and never both. Per
[Decision 0001](../../../decisions/0001-capacity-on-asset-and-happening.md).

## Problem

Capacity is the first question a hirer asks and the one number NoticeBoard cannot
answer today — [rooms](../rooms/README.md) leaves capacity at scaffold level, so
the landing page cannot state what any room holds.

A single integer would not fix it, because "capacity: 200" is a wrong answer
waiting to be given. A hall that holds 200 standing holds roughly 120 at tables;
answering "yes, room for 150" to a seated dinner ends in a fire-safety breach or
a refunded booking. Village halls with car parks are limited in vehicles, dog
shows count dogs, and a fête admits people over an afternoon without ever holding
200 at once.

But typing the numbers is only half of it, because the numbers **interact**.
Add them up and a room advertises capacity it does not have — the seats and the
standing room are the same square metres. Make them exclusive and the ordinary
village hall becomes inexpressible: twenty fixed seats round the edge *and* a
clear middle that converts is a real, common building, and it is neither
"200 standing" nor "120 seated". The exclusivity is real, but it is a property of
alternatives competing for one resource, not of the room and not of the kind.

The second half of the problem is authority. The licensed maximum changes when
the building or its certificate changes, perhaps once a decade; the organiser's
limit for tonight's yoga class changes weekly. Storing both in one field forces
one permission model and one audit story onto two things that need two.

## Behavior

### Capacity is a set of typed entries in groups

#### REQ: typed-capacity-entries

A capacity entry MUST be a triple of `unit`, `kind` and a non-negative integer
`value`. `unit` and `kind` MUST be **open vocabularies** with a registered known
set (`human`/`dog`/`vehicle` and `standing`/`sitting`/`entry`), following the
`HappeningKind` precedent, so adding a unit does not require a release. At most
**one entry per `(unit, kind)` pair per group** MUST exist. A room with no
capacity groups MUST read as *capacity not stated* — never as *unlimited* and
never as *zero*.

### Fixed groups always apply; flex groups offer alternatives

#### REQ: fixed-and-flex-groups

A room's capacity MUST be held as a set of groups, each typed **fixed** or
**flex**. Every entry of a **fixed** group MUST apply in every layout. A **flex**
group MUST hold two or more entries of which **exactly one** applies at a time,
because they describe alternative uses of the same floor space. A flex group MUST
designate one of its entries as its **default**. A room MAY carry several groups
of either type.

### Resolving a room under a layout

#### REQ: layout-resolution

A **layout** MUST be a choice of exactly one entry per flex group. Resolving a
room under a layout MUST yield, for each `(unit, kind)` pair, the **sum** of that
pair's value across all fixed entries and all chosen flex entries. A room with no
flex groups MUST resolve identically under every layout and MUST NOT require a
layout to be named. Where no layout is supplied, each flex group's default entry
MUST be used.

### The venue's total constrains its rooms

#### REQ: venue-total-capacity

The **venue** asset MAY carry a **total capacity** for the building, in the same
typed form as a room's. Where it does, creating or editing a room MUST be
**refused** if, for any `(unit, kind)` pair, the sum across the venue's rooms of
each room's **maximum resolvable value** for that pair — its largest value across
all its layouts, the worst case — would exceed the venue's total for that pair.
The refusal MUST state the venue's total, the current sum and the room that
breaches it. Where the venue states no total for a pair, no constraint applies to
that pair. The venue's total MUST NOT be inherited by rooms as a default: it is a
**ceiling**, not a starting value.

Limiting **concurrent bookings** across rooms against the venue's total, and the
override-with-an-audit-log that must accompany it, are **out of scope here** and
recorded in [Decision 0005](../../../decisions/0005-venue-is-an-asset.md).

### Capacity is the physical ceiling

#### REQ: capacity-is-physical-limit

A room's resolved capacity MUST be the physical/licensed ceiling for the layout in
force. No happening on that room, and no booking against it, may be accepted for a
`(unit, kind)` pair at a value above the room's resolved value for that pair. A
pair the resolved layout does not state MUST be treated as *not stated* and MUST
NOT be silently defaulted to unlimited — see
[slot-booking](../slot-booking/README.md) for how that is handled at acceptance.

### Editing capacity

#### REQ: capacity-editing

The room details surface's **capacity** facet MUST let a centre admin create fixed
and flex groups, add, edit and remove entries within them, and nominate a flex
group's default. The editor MUST offer the registered known units and kinds as the
primary choice, MUST refuse a second entry for a `(unit, kind)` pair within the
same group, MUST refuse a negative value, and MUST refuse a flex group with fewer
than two entries. The stored model MUST accept a unit or kind outside the known
set so the vocabulary stays open even though the picker is closed.

### Capacity is presented as layouts, in words

#### REQ: capacity-display

Wherever a room's capacity is shown to a visitor it MUST render as human-readable
phrases derived from the resolved layouts ("30 seated, or 20 seated and 15
standing"), never as a bare integer, never as a raw `unit`/`kind` token, and never
as a sum across mutually exclusive alternatives. A room with no capacity groups
MUST omit the capacity line entirely rather than showing "0" or "unlimited".

## Acceptance Criteria

### AC: room-carries-fixed-and-flex-groups (verifies REQ:fixed-and-flex-groups)

**Scenario:** the founder's hall
**Given** a room whose capacity is a fixed group of `{human, sitting, 20}` and a flex group of `{human, sitting, 10}` and `{human, standing, 15}`
**When** the room's capacity is read
**Then** both groups are stored with their types, the flex group has a nominated default, and neither flex entry replaces the other.

### AC: flex-group-needs-two-entries (verifies REQ:fixed-and-flex-groups)

**Scenario:** a flex group with nothing to choose between
**Given** the capacity editor
**When** an admin tries to save a flex group holding a single entry
**Then** it is refused, since a group with one alternative is a fixed group.

### AC: layout-resolves-to-the-right-numbers (verifies REQ:layout-resolution)

**Scenario:** two layouts, two answers
**Given** the room above
**When** it is resolved under the flex group's seated alternative, and then under its standing alternative
**Then** the first yields 30 sitting and the second yields 20 sitting and 15 standing, and at no point is 45 of anything produced.

### AC: no-flex-needs-no-layout (verifies REQ:layout-resolution)

**Scenario:** the simple room stays simple
**Given** a meeting room carrying only a fixed `{human, sitting, 12}`
**When** it is resolved with no layout supplied
**Then** it yields 12 sitting, and naming a layout is neither required nor offered.

### AC: default-layout-applies (verifies REQ:layout-resolution)

**Scenario:** an unspecified layout falls to the default
**Given** a room with a flex group whose default is the standing alternative
**When** it is resolved with no layout supplied
**Then** the standing alternative is used.

### AC: entry-pair-is-unique-per-group (verifies REQ:typed-capacity-entries)

**Scenario:** a duplicate pair within one group is refused
**Given** a fixed group already carrying `{human, sitting, 20}`
**When** an admin tries to add a second `{human, sitting, …}` entry to that same group
**Then** the addition is refused and the admin is directed to edit the existing entry; and adding `{human, sitting, 10}` to a *different* group is accepted.

### AC: empty-capacity-is-not-stated (verifies REQ:typed-capacity-entries)

**Scenario:** an unstated capacity is not an unlimited one
**Given** a room with no capacity groups
**When** its capacity is read by any consumer
**Then** the result is *not stated*, distinguishable from both zero and unlimited.

### AC: happening-cannot-exceed-room (verifies REQ:capacity-is-physical-limit)

**Scenario:** the licensed ceiling holds
**Given** a hall resolving to 200 standing under the layout in force
**When** a happening on that hall declares `{human, standing, 400}`
**Then** the happening is refused, naming the room's resolved limit for that pair.

### AC: rooms-cannot-exceed-venue-total (verifies REQ:venue-total-capacity)

**Scenario:** a building licensed for 200 cannot be carved into 260
**Given** a venue with a total of `{human, standing, 200}` and rooms already summing to 180 standing
**When** an admin adds a room whose maximum resolvable standing value is 40
**Then** it is refused, stating the venue's total of 200, the current sum of 180 and the room that breaches it; and a room of 20 is accepted.

### AC: worst-case-layout-counts-toward-the-sum (verifies REQ:venue-total-capacity)

**Scenario:** the sum uses each room's largest layout
**Given** a room that is either 30 seated or 20 seated and 15 standing
**When** it is counted toward the venue's `{human, sitting}` total
**Then** 30 is used — its maximum resolvable value for that pair — not the value of whichever layout happens to be current.

### AC: venue-total-is-a-ceiling-not-a-default (verifies REQ:venue-total-capacity)

**Scenario:** rooms do not inherit the building's number
**Given** a venue with a total of `{human, standing, 200}` and a room stating no capacity of its own
**When** the room's capacity is read
**Then** it is *not stated* — the room does not silently become a 200-capacity room.

### AC: capacity-edited-by-admin (verifies REQ:capacity-editing)

**Scenario:** an admin maintains the capacity set
**Given** the capacity facet of a room's details surface
**When** an admin creates a fixed and a flex group, adds and edits entries, and nominates the flex default
**Then** each change persists to the room, and a negative value is refused.

### AC: capacity-rendered-as-layouts (verifies REQ:capacity-display)

**Scenario:** capacity reads as a sentence, not a field dump
**Given** the founder's hall above
**When** a visitor opens the room page
**Then** it reads as its two layouts — "30 seated, or 20 seated and 15 standing" — with no raw token shown and no combined total; and a room with no groups shows no capacity line at all.

## Architecture & Dependencies

- **Storage** — on the room's Assetus `dwelling` asset (see
  [rooms](../rooms/README.md)), reached through the injected `AssetService`
  contract. Whether groups are a typed field on the asset or a structured
  attribute group is an open question below.
- **Decision** —
  [0001 Capacity lives on both the asset and the happening, and is typed](../../../decisions/0001-capacity-on-asset-and-happening.md),
  including the fixed/flex refinement settled 2026-08-21.
- **Venue total** — the ceiling the rooms are checked against, on the venue asset
  ([Decision 0005](../../../decisions/0005-venue-is-an-asset.md)). Capacity is the
  one inheritable-looking setting that does **not** inherit: it constrains rather
  than defaults.
- **Sibling half** — the organiser's limit on the happening, and the happening's
  declared layout, in
  [room-bound-happenings](../room-bound-happenings/README.md).
- **Consumer** — the effective-limit `min()` rule is applied at acceptance time by
  [slot-booking](../slot-booking/README.md), against the *resolved* room capacity.
- **Cross-product** — capacity belongs in Assetus/Calendarius, not in NoticeBoard;
  GameTable consumes the same shape. Coordinate via backstage rather than forking.

## Not Doing

- **Named layout presets** (Banquet / Theatre / Cabaret as first-class objects).
  A layout is a choice among flex entries; naming the combinations is a later
  refinement — see Open Questions.
- **A flex alternative carrying several entries at once** — one entry per
  alternative in this slice.
- **Capping concurrent bookings across rooms** against the venue's total at
  runtime, and the override-with-a-log that must come with it — deferred by
  founder ruling; the structural sum check is what ships first.
- **Time-varying capacity** — a room whose limit differs by time of day or season.
- **Storing the licence or fire certificate** that justifies the number.
- **Capacity-based search** across rooms or centres ("find me a hall for 150").

## Open Questions

- **Should a flex alternative be able to carry several entries at once?** A real
  "cabaret" layout might be 40 seated *and* 20 standing as one option. The model
  here says one entry per alternative, which cannot express that; generalising it
  means naming alternatives rather than identifying them by their kind.
- **Should layouts be named and reusable** ("Theatre", "Cabaret") rather than
  derived from the flex choices? Names are what a hirer and a caretaker actually
  say to each other.
- Should groups be a **typed field on the Assetus asset** or a structured
  attribute group? A typed field is validatable and comparable; an attribute group
  needs no Assetus release.
- **Who may edit it?** The licensed maximum arguably deserves a narrower
  permission than the rest of a room's details — trustee-only rather than any
  centre admin.

---
*This document follows the https://specscore.org/feature-specification*
