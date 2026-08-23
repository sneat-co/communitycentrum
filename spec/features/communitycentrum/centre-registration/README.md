---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: centre-registration

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=request-change) |
**Status:** Draft
**Date:** 2026-08-20
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —
**Grade:** A

## Summary

Registering a community centre **is** creating a Sneat space of the typed
`community-center` space type. A signed-in user provides a centre **title**;
NoticeBoard calls `POST /v0/spaces/create_space {type:'community-center', title}`,
the space-type-aware `create_space` request validates the type and the required
title, a space is created with the user as owner/member, and the user is redirected
into the new centre space (its details/dashboard) with `replaceUrl`. No parallel
tenant or organisation model is introduced — a centre is a space, so membership,
Firebase auth and space-scoped routing carry over unchanged.

## Problem

The whole product hangs on a stable answer to "what is a community centre, and how
does one come into being?". NoticeBoard's answer is: a centre is a Sneat **space**
of type `community-center`, and registration is the ordinary space-creation flow
with that type. Getting this right avoids two failure modes — inventing a parallel
tenant aggregate (which would fork membership, auth and routing), and registering a
space with a free-form, untyped `type` string (which `create_space` would reject or
only accept as a simulated fallback, and which cross-app menus would not recognise,
the exact weakness in `gametable`'s untyped `type:'gametable'` registration). This
Feature specifies the typed registration and the redirect that lands the operator
inside their new centre.

## Behavior

### Registration creates the venue asset

#### REQ: create-venue-asset

Registering a centre MUST also create its **venue asset** — the building itself, as
an Assetus asset — so a centre is never in a state with rooms but no building
([Decision 0005](../../../decisions/0005-venue-is-an-asset.md)). Rooms created later
MUST be sub-assets of it, and the venue MUST be where availability, setup/teardown
buffers, booking policy and slot duration are declared for the centre as a whole,
and where its **total capacity** is recorded. **One space, one centre, one venue**:
a trust running a second building registers a second centre, which is also a second
subscription and consistent with the per-centre pricing rule.

The centre's **public identity is the space slug**, not the venue asset's — space
slugs are globally unique, Assetus slugs are unique only within a space
([Decision 0006](../../../decisions/0006-public-url-shape.md)). Registration MUST
therefore claim a readable, stable public slug for the space, since it is what gets
printed.

### Create a community-center space

#### REQ: create-community-center-space

Registering a community centre MUST create a Sneat space of type `community-center`
by issuing `POST /v0/spaces/create_space` with a body of
`{type:'community-center', title}`. The `community-center` type MUST be a valid,
typed value of the space model (frontend union + validation set, backend
`coretypes` enum + `IsValidSpaceType`), so the request is accepted and validated —
not rejected or accepted only as a simulated fallback. On success the creating user
MUST be the space's owner/member, and the surface MUST NOT invent any tenant or
organisation record outside the space model.

### Title is required

#### REQ: title-required

A centre **title** MUST be required to register. The registration UI MUST prevent
submission without a non-empty title, and the `create_space` request's `Validate()`
MUST reject a `community-center` creation with a missing/empty title (the
`community-center` type is not one of the title-exempt personal/family cases). The
title becomes the created space's display name.

### Redirect into the new centre

#### REQ: redirect-into-new-space

On successful creation the user MUST be redirected **into the new centre space** —
its details/dashboard at `/space/community-center/:spaceID` — using the id returned
by `create_space`, with `replaceUrl` so the registration form is not left on the
back stack. Registration MUST NOT dead-end on a success message or leave the user on
the creation form.

## Acceptance Criteria

### AC: venue-asset-created-with-centre (verifies REQ:create-venue-asset)

**Scenario:** a centre always has a building
**Given** a user registering a new community centre
**When** registration completes
**Then** a venue asset exists in the new space, and a room added afterwards is created as its sub-asset.

### AC: space-created-with-correct-type (verifies REQ:create-community-center-space)

**Scenario:** registering creates a typed community-center space
**Given** a signed-in user on the centre-registration surface who has entered a title
**When** they submit the registration
**Then** `POST /v0/spaces/create_space` is called with `{type:'community-center', title}`, the request is accepted and validated, and a Sneat space of type `community-center` is created with the user as owner/member and no separate tenant record.

### AC: title-required-blocks-empty (verifies REQ:title-required)

**Scenario:** a title is mandatory
**Given** a user on the centre-registration surface with an empty title
**When** they attempt to submit
**Then** submission is blocked client-side and, if a request were sent, `create_space` validation rejects the `community-center` creation for a missing title.

### AC: redirect-into-new-centre (verifies REQ:redirect-into-new-space)

**Scenario:** creation lands the user inside the new centre
**Given** a successful `create_space` response carrying the new space id
**When** creation completes
**Then** the user is redirected to `/space/community-center/:spaceID` (the new centre's details/dashboard) with `replaceUrl`, not left on the registration form.

## Architecture & Dependencies

- **Space creation** — `POST /v0/spaces/create_space` against `api.sneat.cloud`
  (`spaceus` create-space flow: `dto4spaceus.CreateSpaceRequest{Type,Title}` →
  `.Validate()` → `facade4spaceus.CreateSpace()`).
- **Typed space type** — `community-center` added to the frontend space-type union
  (`core-public/space-type.ts`) and validation set (`core/team-type.ts`
  `concreteSpaceTypes`), and the backend `sneat-go-core/coretypes/space_type.go`
  enum + `IsValidSpaceType` switch; `Validate()` requires a title for
  `community-center` (it is not a title-exempt personal/family type).
- **Auth** — Sneat/Firebase (`@sneat/auth-ui`); registration requires a signed-in
  user.
- **Post-create redirect** — the standard Sneat "after create, go to details with
  `replaceUrl`" flow, using the returned space id.

## Not Doing

- **A parallel tenant/organisation aggregate** — a centre is a `community-center`
  space; no other record type is introduced.
- **Extra registration fields (address, city, country, contact, branding)** — out of
  scope for this slice; title only. (Country/city may follow the `gametable`
  `VenueSpaceSpec` shape later.)
- **The choice of `community-center` slug spelling** — decided at the umbrella level
  (Open Question); this Feature uses whichever single slug is adopted consistently.
- **Onboarding wizard / seed content (e.g. auto-creating the six seed rooms)** — the
  rooms model is owned by [rooms](../rooms/README.md); any seed-on-create is a later
  enhancement.

## Open Questions

- Should registration capture optional **city/country** at create time (matching the
  `gametable` `VenueSpaceSpec{City,CountryID}` shape and `create_space`'s optional
  `country`/`requestID`), or stay title-only and enrich later inside the space?
- The exact `community-center` slug (kebab vs snake_case) is inherited from the
  umbrella Open Question and must be identical across the three space-model files and
  the URL segment.

---
*This document follows the https://specscore.md/feature-specification*
