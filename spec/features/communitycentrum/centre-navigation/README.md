---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: centre-navigation

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-navigation?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-navigation?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-navigation?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-navigation?op=request-change) |
**Status:** Draft
**Date:** 2026-08-20
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —
**Grade:** A

## Summary

The space-scoped navigation scaffold for a centre: an app-level
`communitycentrum-space-menu` component that renders **seven** items — Dashboard,
Calendar, Rooms, Bookings, Contacts, Community/Activities, Competitions — each
routing under `/space/company/:spaceID/<segment>` to a resolvable, lazily
loaded standalone page component. The nav is complete from day one: the three items
with mature reuse (Calendar, Contacts, Rooms) resolve to wired pages, the three
thinner items (Bookings, Community/Activities, Competitions) resolve to scaffold
pages with documented gaps, and Dashboard resolves to a NoticeBoard-native summary.

## Problem

A centre operator needs one obvious menu that covers everything a centre does, and
every item must actually go somewhere. Two failure modes must be avoided: a nav that
only lists the "finished" capabilities (leaving the product feeling incoherent and
hiding the roadmap), and nav items that dead-end on missing routes. This Feature
defines the seven-item space menu, its route segments under the
`company` space path (decision 0006 retired the `community-center` space type;
a centre is a `company` space carrying this extension's id), and the
requirement that every item resolves to a real page — wired where reuse is
mature, honestly scaffolded where it is not.

## Behavior

### Seven-item space menu

#### REQ: space-menu-seven-items

An app-level `communitycentrum-space-menu` component MUST render exactly seven
navigation items, in order: **Dashboard, Calendar, Rooms, Bookings, Contacts,
Community/Activities, Competitions**. Each item MUST carry a label and an icon and
MUST link to the corresponding segment under the active centre space
(`/space/company/:spaceID/<segment>`). The menu is an **app-level**
space-menu (the Contactus space-menu pattern), not declared inside the extension
runtime.

### Every item routes to a resolvable page

#### REQ: item-routing

Each of the seven items MUST route under `/space/company/:spaceID/` to a
resolvable page, via the runtime routing module's lazy standalone page components,
with these segments: Dashboard → `dashboard`, Calendar → `calendar`, Rooms →
`rooms`, Bookings → `bookings`, Contacts → `contacts`, Community/Activities →
`activities`, Competitions → `competitions`. No item may dead-end on a missing
route.

### Wired vs scaffolded surfaces

#### REQ: wired-vs-scaffolded

The surfaces backed by mature reuse — **Calendar** (Calendarius), **Contacts** (the
Contactus extension) and **Rooms** (Assetus, via [rooms](../rooms/README.md)) — MUST
resolve to pages wired to real extension capability. The thinner surfaces —
**Bookings** (Bookius, endpoints are stubs), **Community/Activities** (ToGethered, UI
is an early scaffold) and **Competitions** (Competios, a standalone frontend not yet
a composable extension) — MUST resolve to scaffold pages that state their integration
gap. **Dashboard** MUST resolve to a NoticeBoard-native summary page.

> **Evidence, not progress:** the Calendar page now reads real Calendarius data —
> upcoming singles (`HappeningService.watchUpcomingSingles`) and the weekly
> recurring schedule (`CalendariusSpaceService.watchBriefs`) — straight off
> client Firestore, membership-gated by the shared `spaces/{space}/{document=**}`
> rule, no backend read endpoint
> (`libs/extensions/communitycentrum/runtime/src/lib/pages/calendar/calendar-page.component.ts`).
> Read-only: no add/edit happening — recorded as a gap, not linked to a route
> that doesn't exist. Dashboard was attempted first via reuse (composing
> `sneat-calendar-brief`/`sneat-members-short-list` from the pinned `@sneat/*`
> line) and rejected on inspection — both bake in dead links to routes this app
> doesn't have (see `docs/ROADMAP.md`) — so it renders real counts for Contacts
> and Rooms via their own already-wired services, and an honest `—` for
> Calendar (`pages/dashboard/dashboard-page.component.ts`).

## Acceptance Criteria

### AC: dashboard-item-resolves (verifies REQ:item-routing)

**Scenario:** Dashboard opens a page
**Given** a user in a centre space
**When** they select the Dashboard menu item
**Then** the app navigates to `/space/company/:spaceID/dashboard` and a NoticeBoard-native summary page renders.

### AC: calendar-item-resolves (verifies REQ:item-routing)

**Scenario:** Calendar opens a page
**Given** a user in a centre space
**When** they select the Calendar menu item
**Then** the app navigates to `/space/company/:spaceID/calendar` and a Calendar page (wired to Calendarius) renders.

### AC: rooms-item-resolves (verifies REQ:item-routing)

**Scenario:** Rooms opens a page
**Given** a user in a centre space
**When** they select the Rooms menu item
**Then** the app navigates to `/space/company/:spaceID/rooms` and the Rooms page (per [rooms](../rooms/README.md)) renders.

### AC: bookings-item-resolves (verifies REQ:item-routing)

**Scenario:** Bookings opens a page
**Given** a user in a centre space
**When** they select the Bookings menu item
**Then** the app navigates to `/space/company/:spaceID/bookings` and a Bookings scaffold page renders, stating the Bookius-endpoints-are-stubs gap.

### AC: contacts-item-resolves (verifies REQ:item-routing)

**Scenario:** Contacts opens a page
**Given** a user in a centre space
**When** they select the Contacts menu item
**Then** the app navigates to `/space/company/:spaceID/contacts` and a Contacts page (wired to the Contactus extension) renders.

### AC: activities-item-resolves (verifies REQ:item-routing)

**Scenario:** Community/Activities opens a page
**Given** a user in a centre space
**When** they select the Community/Activities menu item
**Then** the app navigates to `/space/company/:spaceID/activities` and a Community/Activities scaffold page renders, stating the ToGethered-UI-scaffold gap.

### AC: competitions-item-resolves (verifies REQ:item-routing)

**Scenario:** Competitions opens a page
**Given** a user in a centre space
**When** they select the Competitions menu item
**Then** the app navigates to `/space/company/:spaceID/competitions` and a Competitions scaffold page renders, stating the Competios-not-yet-composable gap.

### AC: menu-lists-seven-items (verifies REQ:space-menu-seven-items)

**Scenario:** the menu shows all seven surfaces
**Given** a centre space is active
**When** the `communitycentrum-space-menu` renders
**Then** exactly seven items appear in order — Dashboard, Calendar, Rooms, Bookings, Contacts, Community/Activities, Competitions — each with a label, an icon, and a link to its `/space/company/:spaceID/<segment>` route.

## Architecture & Dependencies

- **Space menu** — an app-level `communitycentrum-space-menu.component.{ts,html}`
  (Contactus space-menu pattern): an `<ion-list>` of
  `<ion-item [routerLink]="['/space', space.type, space.id, '<segment>']">` +
  `<ion-icon>` + `<ion-label>`. Suggested icons: `home`, `calendar`, `albums`,
  `checkmark-done`, `people`, `flash`, `trophy`.
- **Routing** — `runtime/src/lib/communitycentrum-routing.module.ts` exporting
  `communitycentrumRoutes: Route[]`, each `{ path, data:{title}, loadComponent }`
  to a lazy standalone page in `runtime/src/lib/pages/<name>/<name>-page.component.ts`.
- **Composed services (contract-only, injected in the wired pages)** — Calendarius
  schedule/nav service (Calendar), Contactus `ContactService` (Contacts), Assetus
  `AssetService` (Rooms). The scaffold pages (Bookings/Activities/Competitions) hold
  documented-gap placeholders and inject `BookService` / ToGethered `ListService`
  where a contract exists.
- **Space routing** — `/space/:spaceType/:spaceID/...`; for a centre,
  `/space/company/:spaceID/<segment>`.

## Not Doing

- **Deep content for the wired surfaces** — Calendar and Contacts render via their
  extensions; Rooms behavior is owned by [rooms](../rooms/README.md).
- **Real capability for the thin surfaces** — Bookings, Community/Activities and
  Competitions are scaffold pages until Bookius exposes real endpoints, ToGethered's
  UI lands, and Competios becomes composable.
- **The registration entry** — owned by
  [centre-registration](../centre-registration/README.md); this Feature covers
  in-space navigation only.

## Open Questions

- **Competitions composition path** — Competios' capability lives in a standalone
  `@competios/frontend` Angular app, not a composable `@sneat/extension-competios`
  library; whether Competitions embeds, links, or waits on an extracted extension lib
  is undecided, so its item resolves to a scaffold page for now.
- Should **Community/Activities** use the segment `activities` (chosen here for a
  clean URL) even though the underlying extension is ToGethered, or mirror
  ToGethered's own `/lists` vocabulary?
- Does **Dashboard** default to the space landing (`/space/company/:spaceID`)
  with `dashboard` as an alias, or is `dashboard` a distinct child route?

---
*This document follows the https://specscore.org/feature-specification*
