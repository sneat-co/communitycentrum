---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: centre-registration

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-registration?op=request-change) |
**Status:** Draft
**Date:** 2026-08-20
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —
**Grade:** A

## Summary

Registering a community centre **is** creating a Sneat space through the
platform's unified space-registration endpoint and marking it as a centre — not
minting a product-specific space type. A signed-in user provides a centre
**title**; NoticeBoard calls `POST /v0/spaces/register_space
{extensionID:'communitycentrum', title}`. The backend looks up NoticeBoard's own
`SpaceRegistrationProfile` (`backend/const4communitycentrum`) to learn what kind
of space this product registers — a `company` space (Competios decision 0009:
centre staff are `member`s, the public are `customer`s, which is exactly what
`company` means) — creates it with the user as owner/member, records
`communitycentrum` as a module marker in `SpaceDbo.Modules`, claims the public
slug in NoticeBoard's own namespace, and the user is redirected into the new
centre space (`/space/company/:spaceID`) with `replaceUrl`. No parallel tenant or
organisation model is introduced — a centre is a space, so membership, Firebase
auth and space-scoped routing carry over unchanged.

This supersedes an earlier design (still visible in git history) that minted a
product-specific `community-center` space type and called
`POST /v0/spaces/create_space {type:'community-center', title}` directly. That
type had to be added to `sneat-go-core/coretypes`, to two TypeScript unions, and
to `spaceus`' ordinary-space check — a list NoticeBoard does not own and was
never added to, so a centre space could never obtain a capability reservation;
Assetus had meanwhile reached for the same concept and spelled it `"community"`.
See [sneat-specs decision 0006](https://github.com/sneat-co/sneat-specs/blob/main/spec/decisions/0006-unified-space-registration.md).

## Problem

The whole product hangs on a stable answer to "what is a community centre, and how
does one come into being?". NoticeBoard's answer is: a centre is an ordinary
`company` Sneat **space** carrying NoticeBoard's own module marker — not a new
space type, and not a new tenant model. Getting this right avoids three failure
modes: inventing a parallel tenant aggregate (which would fork membership, auth
and routing); registering a space with a free-form, untyped `type` string (the
weakness in `gametable`'s original untyped `type:'gametable'` registration, which
cross-app menus would not recognise); and — the mistake this product's own
`community-center` type made — minting a *product-specific* typed space that has
to be threaded through every list of "ordinary" space types across the platform
before it works anywhere. The platform's `register_space` endpoint exists
precisely so a product declares what it needs (space type, slug namespace) once,
in its own registration profile, and the platform does the rest. This Feature
specifies that registration and the redirect that lands the operator inside their
new centre.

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

### Register a centre through the platform's unified endpoint

#### REQ: register-centre-space

Registering a community centre MUST issue `POST /v0/spaces/register_space` with a
body of `{extensionID:'communitycentrum', title}` — never `create_space`, and
never a client-supplied space `type`. The backend MUST resolve the space type
(`company`) and the slug namespace (`communitycentrum:space`) from NoticeBoard's
own `SpaceRegistrationProfile` (`backend/const4communitycentrum`,
`extension.RegisterSpaceProfile`), so the client asks only for "a NoticeBoard
centre" and never names a type the platform must separately recognise. On success
the creating user MUST be the space's owner/member, the space's
`Modules` MUST record `communitycentrum` as the marker that makes it a centre (the
space `type` itself stays the platform's ordinary `company`), and the surface MUST
NOT invent any tenant or organisation record outside the space model. Because the
signed-in user's `users/{uid}` record may not exist yet for a brand-new account —
whose very first API call is this one — registration MUST first ensure it exists
(`POST /v0/users/init_user_record`, idempotent) before calling `register_space`.

### Title is required

#### REQ: title-required

A centre **title** MUST be required to register. The registration UI MUST prevent
submission without a non-empty title, and the `register_space` request's
`Validate()` MUST reject a submission with a missing/empty title. The title
becomes the created space's display name.

### Redirect into the new centre

#### REQ: redirect-into-new-space

On successful creation the user MUST be redirected **into the new centre space** —
its details/dashboard at `/space/company/:spaceID` — using the space id and type
returned by `register_space`, with `replaceUrl` so the registration form is not
left on the back stack. Registration MUST NOT dead-end on a success message or
leave the user on the creation form.

## Acceptance Criteria

### AC: venue-asset-created-with-centre (verifies REQ:create-venue-asset)

**Scenario:** a centre always has a building
**Given** a user registering a new community centre
**When** registration completes
**Then** a venue asset exists in the new space, and a room added afterwards is created as its sub-asset.

### AC: space-registered-with-module-marker (verifies REQ:register-centre-space)

**Scenario:** registering creates a `company` space carrying the centre module marker
**Given** a signed-in user on the centre-registration surface who has entered a title
**When** they submit the registration
**Then** `POST /v0/spaces/register_space` is called with `{extensionID:'communitycentrum', title}` (no client-supplied space type), the request is accepted and validated against NoticeBoard's own registration profile, and a `company` Sneat space is created with the user as owner/member, `communitycentrum` recorded in its `Modules`, and no separate tenant record.

### AC: title-required-blocks-empty (verifies REQ:title-required)

**Scenario:** a title is mandatory
**Given** a user on the centre-registration surface with an empty title
**When** they attempt to submit
**Then** submission is blocked client-side and, if a request were sent, `register_space` validation rejects the submission for a missing title.

### AC: redirect-into-new-centre (verifies REQ:redirect-into-new-space)

**Scenario:** creation lands the user inside the new centre
**Given** a successful `register_space` response carrying the new space id
**When** creation completes
**Then** the user is redirected to `/space/company/:spaceID` (the new centre's details/dashboard) with `replaceUrl`, not left on the registration form.

## Architecture & Dependencies

- **Space registration** — `POST /v0/spaces/register_space` against
  `api.sneat.cloud` (`spaceus` unified registration flow, owned by
  `sneat-core-modules/spaceus`: `dto4spaceus.RegisterSpaceRequest` →
  `.Validate()` → `facade4spaceus`'s register-space facade), reading NoticeBoard's
  registration profile via `extension.RegisterSpaceProfile` — see
  [sneat-specs decision 0006](https://github.com/sneat-co/sneat-specs/blob/main/spec/decisions/0006-unified-space-registration.md).
- **NoticeBoard's registration profile** —
  `backend/const4communitycentrum.SpaceRegistrationProfile`: `SpaceType:
  coretypes.SpaceTypeCompany`, `SlugNamespace: "communitycentrum:space"`. This is
  the ONE place NoticeBoard declares what registering a centre means; there is no
  product-owned `create_space`/`create-space` facade.
- **User record precondition** — `POST /v0/users/init_user_record` (idempotent,
  create-if-missing), called before `register_space` since a brand-new account's
  first-ever API call would otherwise 500 on a missing `users/{uid}` record.
- **Auth** — Sneat/Firebase (`@sneat/auth-ui`); registration requires a signed-in
  user.
- **Post-create redirect** — the standard Sneat "after create, go to details with
  `replaceUrl`" flow, using the space id and type `register_space` returns.

## Not Doing

- **A parallel tenant/organisation aggregate** — a centre is a `company` space
  carrying the `communitycentrum` module marker; no other record type is
  introduced.
- **A product-specific space type** — the retired `community-center` type is not
  reintroduced; see the Summary above and
  [sneat-specs decision 0006](https://github.com/sneat-co/sneat-specs/blob/main/spec/decisions/0006-unified-space-registration.md)
  for why.
- **Extra registration fields (address, city, country, contact, branding)** — out of
  scope for this slice; title only. (Country/city may follow the `gametable`
  `VenueSpaceSpec` shape later; `register_space` already accepts an optional
  `countryID`.)
- **Onboarding wizard / seed content (e.g. auto-creating the six seed rooms)** — the
  rooms model is owned by [rooms](../rooms/README.md); any seed-on-create is a later
  enhancement.

## Open Questions

- Should registration capture optional **city/country** at create time (matching the
  `gametable` `VenueSpaceSpec{City,CountryID}` shape and `register_space`'s optional
  `countryID`/`requestID`), or stay title-only and enrich later inside the space?

**Resolved:** the slug question this section used to carry (`community-center`
slug spelling, kebab vs snake_case) is moot — decision 0006 replaced the typed
space type with a module marker, and NoticeBoard's slug namespace
(`communitycentrum:space`, in `backend/const4communitycentrum`) is already fixed
in code, not an open choice.

---
*This document follows the https://specscore.org/feature-specification*
