---
format: https://specscore.org/features-index-specification
---

# Features

Feature specifications for the **NoticeBoard.cc** product (extension id
`communitycentrum`) — a thin composition product that lets a community centre run
its rooms, calendar, people and organisations, bookings, community activities and
local competitions from one place by composing existing Sneat extensions rather
than rebuilding them. The product **root idea** (concept/vision) lives in
[backstage](https://github.com/sneat-co/backstage/blob/main/spec/ideas/communitycentrum.md);
**all feature specs live here in the product repo.**

A community centre is a Sneat **space** of the typed `community-center` space type.
A user **[registers a centre](communitycentrum/centre-registration/README.md)**
(a space is created via `POST /v0/spaces/create_space {type:'community-center', title}`
and they are dropped into it), navigates it through a **[seven-item space
nav](communitycentrum/centre-navigation/README.md)** (Dashboard, Calendar, Rooms,
Bookings, Contacts, Community/Activities, Competitions), and manages
**[Rooms](communitycentrum/rooms/README.md)** as a first-class NoticeBoard
experience backed by Assetus `dwelling` assets. The umbrella —
**[communitycentrum](communitycentrum/README.md)** — captures the thin-composition
architecture that binds these together.

Cross-cutting decisions:

- **A centre is a space, not a new tenant model** — registration adds the typed
  `community-center` space type and reuses Sneat membership, auth (Firebase) and
  space-routing (`/space/community-center/:spaceID/...`) unchanged.
- **Compose, don't rebuild** — capability comes from Calendarius (Calendar), the
  Contactus extension (Contacts), Assetus (Rooms), Bookius (Bookings), ToGethered
  (Community/Activities) and Competios (Competitions) via their
  `@sneat/extension-<id>-contract` packages; NoticeBoard imports no other
  extension's runtime.
- **Scaffold all seven, wire the solid three, stub the thin three** — Calendar,
  Contacts and Rooms wire to mature reuse; Bookings, Community/Activities and
  Competitions ship scaffold-level with their integration gaps documented, so the
  nav is complete and each thin item hardens in place.

## Index

| Feature | Status | Description |
|---------|--------|-------------|
| [NoticeBoard.cc — Community centre in one place (communitycentrum)](communitycentrum/README.md) | Draft | Umbrella for **NoticeBoard.cc** (`communitycentrum`): a thin composition product that gives a community centre one coherent home over the Sneat extension ecosystem, with a centre modelled as a `community-center` space. NoticeBoard is deliberately thin — its capabilities come from existing Sneat extensions rather than from new domain logic of its own. A centre is a Sneat **space** of the typed `community-center` space type; a user registers one, navigates it through a seven-item space menu, and manages rooms, calendar, people, bookings, activities and local competitions — each surface delegated to Calendarius, the Contactus extension, Assetus, Bookius, ToGethered or Competios via their contract packages. This Feature owns the composition contract (what NoticeBoard itself is responsible for) and points to its child Features for the concrete slices, listed under Contents below. The end-to-end journey those slices add up to — register and subscribe, record rooms and capacities, programme the diary against real rooms, and let a stranger find and book the hall — is sequenced in the [venue-booking-journey plan](../../plans/venue-booking-journey.md). |

## Open Questions

- Should the `community-center` slug be kebab-case (`community-center`, the owner's
  literal, URL-friendly) or snake_case (`community_center`, matching existing
  multiword frontend space types like `sport_club`)? One consistent slug must span
  the frontend space-type union/validation set, the backend `coretypes`
  enum/validator and the URL segment.
- What is the reuse mechanism for Competios' capability (extract a composable
  `@sneat/extension-competios` library, embed, or link the standalone
  `@competios/frontend` app)?

---
*This document follows the https://specscore.org/features-index-specification*
