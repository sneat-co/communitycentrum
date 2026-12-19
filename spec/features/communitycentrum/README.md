---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: NoticeBoard.cc — Community centre in one place (communitycentrum)

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum?op=request-change) |
**Status:** Draft
**Date:** 2026-08-20
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —
**Grade:** A

## Summary

Umbrella for **NoticeBoard.cc** (`communitycentrum`): a thin composition product that gives a community centre one coherent home over the Sneat extension ecosystem, with a centre modelled as a `community-center` space.
NoticeBoard is deliberately thin — its capabilities come from existing Sneat
extensions rather than from new domain logic of its own.
A centre is a Sneat **space** of the typed `community-center` space type; a user
registers one, navigates it through a seven-item space menu, and manages rooms,
calendar, people, bookings, activities and local competitions — each surface
delegated to Calendarius, the Contactus extension, Assetus, Bookius, ToGethered or
Competios via their contract packages. This Feature owns the composition contract
(what NoticeBoard itself is responsible for) and points to its child Features for
the concrete slices, listed under Contents below. The end-to-end journey those slices
add up to — register and subscribe, record rooms and capacities, programme the diary
against real rooms, and let a stranger find and book the hall — is sequenced in the
[venue-booking-journey plan](../../plans/venue-booking-journey.md).

## Contents

| Child | Description |
|---|---|
| [centre-registration](centre-registration/README.md) | Registering a community centre by creating a Sneat space of type `community-center` (`POST /v0/spaces/create_space {type:'community-center', title}`, title required) and redirecting into the new space. |
| [centre-navigation](centre-navigation/README.md) | The space-scoped nav scaffold of seven items (Dashboard, Calendar, Rooms, Bookings, Contacts, Community/Activities, Competitions), each routing under `/space/community-center/:spaceID/<segment>` to a resolvable page. |
| [rooms](rooms/README.md) | Rooms as a first-class NoticeBoard experience over Assetus `dwelling` assets (Main Hall, Sports Hall, Meeting Room, Classroom, Kitchen, Studio), exposing details/capacity/facilities/calendar/availability/bookings at scaffold level. |
| [room-capacity](room-capacity/README.md) | Typed capacity on a room: units (human/dog/vehicle) x kinds (standing/sitting/entry), several per room. |
| [room-bound-happenings](room-bound-happenings/README.md) | Every happening at a centre names the room it occupies; single and recurring-with-a-term. |
| [public-venue-calendar](public-venue-calendar/README.md) | A visitor sees what is on at the centre and in each room, without an account; each room has its own page. |
| [public-happening-page](public-happening-page/README.md) | A visitor sees one happening: what it is, when, which room, and whether it can be booked. |
| [slot-booking](slot-booking/README.md) | A visitor picks a slot and books it, capacity-checked, confirmed straight away or sent for approval per the room's setting. |
| [notices](notices/README.md) | NoticeBoard.cc's own community notice board — a cc-owned `NoticeDbo{Title,Body,AuthorID,CreatedAt,PinnedUntil?,Status}` model, member-posted and member-read, distinct from ToGethered's `regularNotices` receipts. |
| [centre-subscription](centre-subscription/README.md) | Registering a centre includes taking its subscription: $15/mo or $99/yr per centre, via Stripe Billing through paymentus. |
| [room-availability](room-availability/README.md) | A centre publishes when each asset can be booked; bookable time is stated, never inferred from the absence of bookings. |
| [booking-policy](booking-policy/README.md) | Per asset and per happening: who may book, how long a pending hold lasts, and what a booking requires — approval, a deposit, or nothing. |

## Problem

A small community centre needs rooms, a calendar, people and organisations, room
bookings, community activities and local competitions — and today it either buys
and integrates several separate SaaS tools or goes without. The Sneat ecosystem
already provides every one of those primitives as an extension, but nothing frames
them as a single coherent product for a centre operator. The risk in building this
is the opposite failure: reinventing Calendarius, Contactus, Assetus, Bookius,
ToGethered and Competios inside a new app (the maintenance-multiplying mistake), or
inventing a parallel tenant model for "a centre" instead of using a Sneat space
(the cross-app-recognition-breaking mistake that `gametable`'s free-form untyped
space type edges toward). This umbrella pins down what NoticeBoard **is** — a thin
composition layer over a `community-center` space — so its child Features stay
small, honest, and free of duplicated domain logic.

## Behavior

### Thin composition

#### REQ: thin-composition

NoticeBoard.cc MUST deliver its capabilities by **composing existing Sneat
extensions** (Calendarius, the Contactus extension, Assetus, Bookius, ToGethered,
Competios) through their `@sneat/extension-<id>-contract` packages — declared as
peer dependencies and consumed via injected contract service tokens. NoticeBoard
MUST NOT import another extension's runtime, and MUST NOT reimplement a capability an
existing extension already owns. Where a composed extension is incomplete, NoticeBoard
MUST integrate to its **current** capability and document the gap in the relevant
child Feature rather than forking or rebuilding it.

### A centre is a space

#### REQ: centre-is-a-space

A community centre MUST be represented as a Sneat **space** of the typed
`community-center` space type — not a new parallel tenant/organisation model. The
`community-center` type MUST be a first-class value of the typed space model
(frontend union + validation set, backend `coretypes` enum + validator), so that
`create_space` validates it and other Sneat surfaces recognise a centre space.
Space membership, authentication (Firebase) and space-scoped routing
(`/space/community-center/:spaceID/...`) MUST be reused unchanged.

### Complete but honest scaffold

#### REQ: seven-item-scaffold

NoticeBoard MUST present all **seven** centre surfaces — Dashboard, Calendar, Rooms,
Bookings, Contacts, Community/Activities, Competitions — as a complete nav scaffold.
The three surfaces with mature reuse (Calendar, Contacts, Rooms) MUST be wired to
real extension capability; the three thinner surfaces (Bookings, Community/Activities,
Competitions) MUST be scaffolded to current capability with their integration gaps
documented, so the navigation is complete and each thin surface can harden in place
without a redesign. Dashboard MUST be a NoticeBoard-native summary surface.

## Acceptance Criteria

### AC: capability-via-contracts (verifies REQ:thin-composition)

**Scenario:** composed capability comes from extension contracts, not new logic
**Given** a NoticeBoard surface backed by a reused extension (e.g. Contacts over the Contactus extension)
**When** the surface renders its data
**Then** it obtains that data through the extension's injected contract service token, with the extension declared as a peer dependency and no import of the extension's runtime.

### AC: incomplete-extension-documents-gap (verifies REQ:thin-composition)

**Scenario:** an incomplete extension is integrated to current capability, not forked
**Given** a reused extension that is incomplete (e.g. Bookius endpoints are stubs)
**When** NoticeBoard surfaces its capability
**Then** it integrates to the extension's current capability and the gap is documented in the relevant child Feature, with no duplicated or forked implementation.

### AC: centre-space-is-typed (verifies REQ:centre-is-a-space)

**Scenario:** a centre is a typed community-center space
**Given** the typed space model with `community-center` added to the frontend union/validation set and the backend `coretypes` enum/validator
**When** a centre is created
**Then** it is a Sneat space of type `community-center` (not a parallel tenant model), reusing space membership, Firebase auth and `/space/community-center/:spaceID/...` routing.

### AC: nav-complete-and-honest (verifies REQ:seven-item-scaffold)

**Scenario:** all seven surfaces present; solid wired, thin scaffolded
**Given** a centre space
**When** the space menu renders
**Then** all seven items appear — Calendar, Contacts and Rooms wired to real extension capability; Bookings, Community/Activities and Competitions scaffolded with documented gaps; and Dashboard as a NoticeBoard-native summary.

## Architecture & Dependencies

- **Owning space** — `spaceus`; the new typed `community-center` space type added to
  the frontend space-type union + validation set and the backend
  `sneat-go-core/coretypes` enum + `IsValidSpaceType` validator. Auth and membership
  via Sneat/Firebase.
- **Composed extensions (contract-only)** — Calendarius (Calendar), the Contactus
  extension (Contacts), Assetus (Rooms), Bookius (Bookings), ToGethered
  (Community/Activities), Competios (Competitions), each via
  `@sneat/extension-<id>-contract` and injected service tokens.
- **App shape** — mirrors `sneat-ext-template`: an Nx Angular/Ionic app with an
  app-level `communitycentrum-space-menu`, a runtime routing module of lazy standalone
  pages, an Astro `landings/` site, and the reusable Cloudflare `cf-deploy` CI.
- **Repos** — implementation repo `communitycentrum`; central contract repo
  `sneat-ext-contracts` publishing `@sneat/extension-communitycentrum-contract`.
- **Reference only (not a dependency)** — `gametable` (venue-operating-system) is a
  structural/domain reference; NoticeBoard composes the real extensions instead of
  `gametable`'s local mocks.

**Integration-maturity map:** solid, wireable reuse today — Calendarius, the
Contactus extension, Assetus. Thin/placeholder — Bookius (endpoints are stubs),
ToGethered (UI is an early scaffold), Competios (a standalone `@competios/frontend`
app, not yet a composable `@sneat/extension-competios`). See each child Feature for
the specific gap.

## Not Doing

- **New domain logic for any composed capability** — calendar, contacts, assets,
  bookings, activities and competitions logic stay in their extensions.
- **A new tenant/organisation model** — a centre is a `community-center` space.
- **CRM, messaging, analytics or membership subsystems** — out of scope for this
  product.
- **Money flowing between a centre and its hirers** — hire rates, invoicing hirers
  and taking payment for a booking are roadmap, not this product's current scope; see
  [the invoicing idea](../../ideas/hall-hire-invoicing.md). NoticeBoard's *own*
  subscription billing is the one exception and it is **bought, not built** — Stripe
  Billing via `paymentus` — see
  [centre-subscription](centre-subscription/README.md).
- **Multi-centre hierarchies / franchises / cross-centre rollups** — one space = one
  centre in this slice.
- **The concrete registration, navigation and rooms behavior** — owned by the child
  Features [centre-registration](centre-registration/README.md),
  [centre-navigation](centre-navigation/README.md) and [rooms](rooms/README.md).

## Open Questions

- **`community-center` slug format** — kebab-case `community-center` (owner's literal,
  URL-friendly, current default) vs snake_case `community_center` (matching existing
  multiword frontend types like `sport_club`); one consistent slug must span the
  frontend union/validation set, the backend `coretypes` enum/validator and the URL
  segment.
- **Competitions composition path** — extract a composable `@sneat/extension-competios`
  library, embed, or link the standalone `@competios/frontend` app? (Detailed in
  [centre-navigation](centre-navigation/README.md).)
- **Feature-spec home** — these Features live in the `communitycentrum`
  implementation repo (product-repo convention, as Sourcer does) rather than
  the central `sneat-ext-contracts` contract repo; confirm this is intended.

---
*This document follows the https://specscore.org/feature-specification*
