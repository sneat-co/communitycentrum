---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: Room capacity

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/room-capacity?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

A room carries a **set of typed capacities**, not a number. Each entry is a triple
`{unit, kind, value}` — `unit` ∈ {`human`, `dog`, `vehicle`}, `kind` ∈ {`standing`,
`sitting`, `entry`}, `value` a non-negative integer — so a Main Hall reads *200
standing, 120 seated* and its car park reads *40 vehicles*. This is the room's
**physical and licensed** limit: it is a fact about the building, it is the ceiling
every happening and every booking is checked against, and no organiser can raise it.
Both vocabularies are open sets with a registered known list, per
[Decision 0001](../../../decisions/0001-capacity-on-asset-and-happening.md).

## Problem

Capacity is the first question a hirer asks and the one number NoticeBoard cannot
answer today — [rooms](../rooms/README.md) leaves capacity at scaffold level, and the
landing page therefore cannot state what any room holds.

A single integer would not fix it, because "capacity: 200" is a wrong answer waiting
to be given. A hall that holds 200 standing holds roughly 120 at tables; answering
"yes, room for 150" to a seated dinner ends in a fire-safety breach or a refunded
booking. Village halls with car parks are limited in vehicles, dog shows count dogs,
and a fête admits people over an afternoon without ever holding 200 at once. One
number cannot carry any of that, and the failure is silent — it returns confident
wrong answers rather than errors.

The second half of the problem is authority. The licensed maximum changes when the
building or its certificate changes, perhaps once a decade; the organiser's limit for
tonight's yoga class changes weekly. Storing both in one field forces one permission
model and one audit story onto two things that need two.

## Behavior

### A room carries a set of typed capacities

#### REQ: typed-capacity-set

A room MUST carry a **set** of capacity entries. Each entry MUST be a triple of
`unit`, `kind` and a non-negative integer `value`. At most **one entry per
`(unit, kind)` pair** MUST exist on a room. An empty set MUST be valid and MUST mean
*capacity not stated* — never *unlimited* and never *zero*. `unit` and `kind` MUST be
**open vocabularies** with a registered known set (`human`/`dog`/`vehicle` and
`standing`/`sitting`/`entry` respectively), following the precedent of
`HappeningKind`, so adding a unit does not require a Calendarius or Assetus release.

#### REQ: capacity-is-physical-limit

A room's capacity set MUST be the physical/licensed ceiling. No happening on that
room, and no booking against it, may be accepted for a `(unit, kind)` pair at a value
above the room's entry for that pair. Where the room states no entry for a pair, the
pair MUST be treated as *not stated* and MUST NOT be silently defaulted to unlimited
by the booking check — see [slot-booking](../slot-booking/README.md) for how a
not-stated pair is handled at the point of acceptance.

### Editing capacity

#### REQ: capacity-editing

The room details surface's **capacity** facet MUST let a centre admin add, edit and
remove capacity entries. The editor MUST offer the registered known units and kinds
as the primary choice, MUST reject a second entry for a `(unit, kind)` pair that
already exists (offering to edit the existing one instead), and MUST reject a
negative value. The stored model MUST accept a unit or kind outside the known set so
that the vocabulary stays open even though the picker is closed.

### Capacity is presented in words

#### REQ: capacity-display

Wherever a room's capacity is shown to a visitor — the room page, a venue calendar
row, a happening page — it MUST render as human-readable phrases derived from the
triples ("200 standing · 120 seated", "40 vehicles"), never as a bare integer and
never as a raw `unit`/`kind` token. A room with an empty capacity set MUST omit the
capacity line entirely rather than showing "0" or "unlimited".

## Acceptance Criteria

### AC: room-carries-several-capacities (verifies REQ:typed-capacity-set)

**Scenario:** one room, several typed capacities
**Given** a Main Hall room in a centre
**When** an admin records `{human, standing, 200}` and `{human, sitting, 120}`
**Then** both entries are stored on the room and neither replaces the other.

### AC: capacity-pair-is-unique (verifies REQ:typed-capacity-set)

**Scenario:** a duplicate (unit, kind) pair is refused
**Given** a room that already carries `{human, sitting, 120}`
**When** an admin tries to add a second `{human, sitting, …}` entry
**Then** the addition is refused and the admin is directed to edit the existing entry.

### AC: empty-capacity-is-not-stated (verifies REQ:typed-capacity-set)

**Scenario:** an unstated capacity is not an unlimited one
**Given** a room with no capacity entries
**When** its capacity is read by any consumer
**Then** the result is *not stated*, distinguishable from both zero and unlimited.

### AC: happening-cannot-exceed-room (verifies REQ:capacity-is-physical-limit)

**Scenario:** the licensed ceiling holds
**Given** a hall carrying `{human, standing, 200}`
**When** a happening on that hall declares `{human, standing, 400}`
**Then** the happening is refused, naming the room's limit for that pair.

### AC: capacity-edited-by-admin (verifies REQ:capacity-editing)

**Scenario:** an admin maintains the capacity set
**Given** the capacity facet of a room's details surface
**When** an admin adds, edits and removes entries choosing unit and kind from the known sets
**Then** each change persists to the room, and a negative value is refused.

### AC: capacity-rendered-in-words (verifies REQ:capacity-display)

**Scenario:** capacity reads as a sentence, not a field dump
**Given** a room carrying `{human, standing, 200}` and `{human, sitting, 120}`
**When** a visitor opens the room page
**Then** the capacity reads as "200 standing · 120 seated", with no raw token shown; and a room with no entries shows no capacity line at all.

## Architecture & Dependencies

- **Storage** — on the room's Assetus `dwelling` asset (see
  [rooms](../rooms/README.md)), reached through the injected `AssetService` contract.
  Whether the set is a typed field on the asset or a structured attribute group is an
  open question below.
- **Decision** —
  [0001 Capacity lives on both the asset and the happening, and is typed](../../../decisions/0001-capacity-on-asset-and-happening.md).
- **Sibling half** — the organiser's limit on the happening, specified in
  [room-bound-happenings](../room-bound-happenings/README.md).
- **Consumer** — the effective-limit `min()` rule is applied at acceptance time by
  [slot-booking](../slot-booking/README.md).
- **Cross-product** — capacity belongs in Assetus/Calendarius, not in NoticeBoard;
  GameTable consumes the same shape. Coordinate via backstage rather than forking.

## Not Doing

- **Layout presets** (banquet / theatre / cabaret as named seating plans). The triple
  captures the numbers; naming the layouts is a later refinement.
- **Time-varying capacity** — a room whose limit differs by time of day or season.
- **Storing the licence or fire certificate** that justifies the number.
- **Capacity-based search** across rooms or centres ("find me a hall for 150").

## Open Questions

- **Are kinds mutually exclusive at the room level?** A hall is 200 standing *or* 120
  seated, not both at once — so must a happening declare which layout it uses before
  its capacity can be checked? Carried forward from Decision 0001.
- Should the set be a **typed field on the Assetus asset** or a structured attribute
  group? A typed field is validatable and comparable; an attribute group needs no
  Assetus release.
- **Who may edit it?** The licensed maximum arguably deserves a narrower permission
  than the rest of a room's details — trustee-only rather than any centre admin.
