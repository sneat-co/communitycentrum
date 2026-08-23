---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: rooms

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/rooms?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/rooms?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/rooms?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/rooms?op=request-change) |
**Status:** Draft
**Date:** 2026-08-20
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —
**Grade:** A

## Summary

**Rooms** is a first-class NoticeBoard experience — a dedicated centre nav item —
implemented on **Assetus** underneath: a room is an Assetus asset of the `dwelling`
category. A centre seeds the spaces it actually has (Main Hall, Sports Hall, Meeting
Room, Classroom, Kitchen, Studio); NoticeBoard lists them and opens a room's details
surface, which scaffolds the room's capacity, facilities, calendar, availability and
bookings. NoticeBoard composes Assetus through its injected contract service
(`AssetService`) — it does not fork Assetus, and it adds no sharing/lending layer
(deferred to a future Yardius).

## Problem

A community centre's core physical reality is its rooms and halls, and the operator
thinks in those terms ("book the Sports Hall", "what's on in the Classroom") — so
Rooms deserves to be a dedicated, room-shaped menu item, not a generic "assets" list.
But the underlying model is exactly what Assetus already provides: assets typed by
category and subtype, with a `dwelling` category for spaces. The task is to present a
room-centric experience (a rooms list and a room details surface) over Assetus
`dwelling` assets, without duplicating Assetus' model and without over-building
before the deeper capabilities (real booking, availability) exist upstream.

## Behavior

### Rooms are Assetus dwelling assets

#### REQ: rooms-over-assetus-dwelling

A room MUST be represented as an Assetus asset of the `dwelling` category within the
centre space, and MUST be a **sub-asset of the centre's venue asset** via Assetus'
existing `ParentAssetID`/`SubAssets` relationship
([Decision 0005](../../decisions/0005-venue-is-an-asset.md)), so that availability,
buffers, booking policy and slot duration inherit from the venue unless the room
overrides them; NoticeBoard MUST read and create rooms through Assetus' injected
contract service (`AssetService`) and MUST NOT introduce a separate room data model
or import the Assetus runtime. The six seed room kinds a centre may have — **Main
Hall, Sports Hall, Meeting Room, Classroom, Kitchen, Studio** — MUST each map to a
`dwelling` asset (subtype mapping, e.g. halls → `warehouse`, Meeting Room/Classroom →
`office`, Kitchen → `utility`, Studio → `shop`).

### Rooms list

#### REQ: rooms-list

The Rooms surface (`/space/community-center/:spaceID/rooms`) MUST list the centre's
rooms — the centre's `dwelling` assets read via `AssetService` — each row showing at
least the room name and, where present, its capacity/subtype, with an empty state
when the centre has no rooms yet. Each row MUST link to that room's details surface.

### Room details surface

#### REQ: room-details

Selecting a room MUST open its **details surface** for the room's Assetus asset,
scaffolding these facets: **details** (name/subtype), **capacity**, **facilities**,
**calendar**, **availability** and **bookings**. In this slice the surface presents
the room's Assetus-backed details/capacity/facilities and provides the
calendar/availability/bookings facets at **scaffold level** (structure and
placeholders wired to the room), so the shape is right before the deeper booking and
availability capability lands.

## Acceptance Criteria

### AC: rooms-listed-from-assetus (verifies REQ:rooms-list)

**Scenario:** the Rooms page lists the centre's dwelling assets
**Given** a centre space whose rooms exist as Assetus `dwelling` assets (e.g. Main Hall, Sports Hall)
**When** the user opens `/space/community-center/:spaceID/rooms`
**Then** the rooms are listed via the injected `AssetService`, each row shows the room name (and capacity/subtype where present) and links to the room's details surface, with an empty state shown when no rooms exist.

### AC: room-details-shown (verifies REQ:room-details)

**Scenario:** opening a room shows its details surface
**Given** a room that exists as a `dwelling` asset in the centre
**When** the user selects that room from the list
**Then** the room's details surface opens for its Assetus asset, showing details/capacity/facilities and scaffolding the calendar, availability and bookings facets.

### AC: rooms-are-dwelling-assets (verifies REQ:rooms-over-assetus-dwelling)

**Scenario:** rooms are Assetus dwelling assets, not a new model
**Given** the six seed room kinds (Main Hall, Sports Hall, Meeting Room, Classroom, Kitchen, Studio)
**When** they are created as rooms in a centre
**Then** each is an Assetus `dwelling` asset created through `AssetService` (with an appropriate `dwelling` subtype) and parented to the centre's venue asset, with no separate room data model and no import of the Assetus runtime.

## Architecture & Dependencies

- **Venue** — the building itself is an Assetus asset, one per centre; rooms are
  its sub-assets and inherit its defaults, except **capacity**, where the venue's
  total is a ceiling the rooms' sum may not exceed. Rooms inherit
  ([Decision 0005](../../decisions/0005-venue-is-an-asset.md)). The venue is itself
  bookable, so "hire the whole centre" needs no special case.
- **Rooms model** — Assetus `dwelling` category assets, space-scoped to the centre;
  accessed via the injected `AssetService` contract token
  (`@sneat/extension-assetus-contract`), consumed but not imported at runtime.
- **Subtype mapping** — Main Hall / Sports Hall → `warehouse`, Meeting Room /
  Classroom → `office`, Kitchen → `utility`, Studio → `shop` (from the `dwelling`
  subtype set {apartment, house, office, shop, land, garage, warehouse, utility}).
- **Nav entry** — the Rooms item from
  [centre-navigation](../centre-navigation/README.md), segment `rooms`.
- **Details facets** — details/capacity/facilities from the Assetus asset; calendar
  (Calendarius), availability and bookings (Bookius) facets are scaffolded here and
  deepen as those extensions and the [rooms] surface mature.

## Not Doing

- **A separate room data model** — rooms are Assetus `dwelling` assets.
- **A sharing / lending / borrowing layer** — Assetus has none (deferred to a future
  Yardius); Rooms exposes details/availability at scaffold level, not a lending
  workflow.
- **Real booking and live availability** — the calendar/availability/bookings facets
  are scaffold-level until Bookius exposes real endpoints (see
  [centre-navigation](../centre-navigation/README.md) Bookings gap).
- **Facility/equipment inventory management** — facilities are shown at scaffold level,
  not managed as sub-assets in this slice.

## Open Questions

- Is the Main Hall / Sports Hall → `warehouse` subtype mapping the right fit, or
  should NoticeBoard request a first-class `hall`/`room` subtype (or a `utility`
  category) upstream in Assetus so rooms read more naturally than "warehouse"?
- Should a room's **capacity** and **facilities** be stored as structured Assetus
  attributes now, or kept as free-form scaffold fields until the details surface
  hardens?
- Does room **availability** derive from the room's Calendarius calendar, from Bookius
  booking slots, or both — and which is authoritative once Bookius exposes real
  endpoints?

---
*This document follows the https://specscore.md/feature-specification*
