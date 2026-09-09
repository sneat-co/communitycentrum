# NoticeBoard.cc — `communitycentrum`

**Run your community centre in one place.**

NoticeBoard.cc is a Sneat product for **community centres and similar local venues**. It brings a centre's **calendar, rooms, bookings, people & organisations, community activities, and local competitions** into one place. It is deliberately a **thin composition layer** over existing Sneat extensions — it owns presentation and a small backend seam, not parallel stores for spaces, contacts, calendars, bookings, or competitions.

- **Brand:** NoticeBoard.cc · **Domain:** `noticeboard.cc` · **Extension id:** `communitycentrum`
- A **community centre = a Sneat space** of type **`community-center`** (no parallel tenant model).
- Not an ERP. Small on purpose; capabilities come from the extensions it composes.

## Repository model

This repo (`communitycentrum`) is the **implementation** — the Ionic app, the Go backend seam, and the Astro landing site. It was scaffolded from [`sneat-ext-template`](https://github.com/sneat-co/sneat-ext-template) via `./customize.sh communitycentrum`.

[`sneat-ext-contracts`](https://github.com/sneat-co/sneat-ext-contracts)
owns and publishes the public
`@sneat/extension-communitycentrum-contract` package from
`libs/communitycentrum`; this implementation consumes that published contract.

The `@sneat/extension-communitycentrum` runtime is workspace-private. It is
built for the NoticeBoard.cc app and is not an npm release target.

## Layout

```text
apps/
  communitycentrum-app/         # Ionic composition root (the NoticeBoard app)
  communitycentrum-app-e2e/     # Playwright harness
libs/extensions/communitycentrum/
  runtime/                      # @sneat/extension-communitycentrum (pages, space-menu, provide fn, routes)
backend/                        # Go module github.com/sneat-co/communitycentrum/backend (thin ports seam)
landings/                       # Astro marketing site → noticeboard.cc (Cloudflare Worker)
spec/                           # SpecScore feature specs (see below)
docs/                           # design notes incl. the Competios UI-extraction proposal
.github/workflows/              # backend-ci, frontend-ci, deploy-landings (Cloudflare)
```

## Navigation & centre context

The app mounts space-scoped routes at `/space/:spaceType/:spaceID/…` (standard Sneat). Inside a centre (`/space/company/:spaceID/…` — decision 0006 retired the `community-center` space type; a centre is a `company` space carrying this extension's id) the side menu exposes seven items:

| Nav item | Route segment | Backed by | Status |
|---|---|---|---|
| Dashboard | `dashboard` | NoticeBoard-native summary | real counts (Contacts, Rooms) + honest "—" for Calendar |
| Calendar | `calendar` | **Calendarius** (`@sneat/extension-calendarius-*`) | reuse, read-only: live via client Firestore (no read endpoint needed — see gaps for why) |
| Rooms | `rooms` (+ `rooms/:roomID`) | **Assetus** `dwelling` assets | reuse, read-only (dedicated NoticeBoard experience) |
| Bookings | `bookings` | **Bookius** | stub — see gaps |
| Contacts | `contacts` | **Contactus** (`@sneat/extension-contactus-*`) | reuse |
| Community / Activities | `activities` | **ToGethered** `regularActivities` | stub — see gaps |
| Competitions | `competitions` | **Competios** | placeholder — see gaps |

### Centre registration

A user registers a centre → a Sneat space is created with type **`community-center`** via `POST /v0/spaces/create_space { type: 'community-center', title }` (title required), then the app redirects into the new space. See `spec/features/communitycentrum/centre-registration`.

> ⚠️ **The `community-center` space type needs a platform release to work end-to-end.** The app consumes published `@sneat/*` and the deployed backend uses published `sneat-go-core`; the backend's `IsValidSpaceType` must accept `community-center` for `create_space` to succeed. The exact additions are prepared on the `communitycentrum-space-type` branch of `sneat-libs` (`SpaceType` union + `concreteSpaceTypes`) and `sneat-go-core` (`coretypes/space_type.go`), pending a coordinated core release + backend redeploy. Until then, registration submits the type as a string but the backend will reject it.

### Rooms (dedicated, over Assetus)

Rooms are a first-class NoticeBoard feature implemented on Assetus `dwelling` assets. Seed room types: **Main Hall, Sports Hall, Meeting Room, Classroom, Kitchen, Studio** (mapped onto dwelling subtypes / `utility`). A room is scaffolded to expose details, capacity, features, calendar, availability and bookings. See `spec/features/communitycentrum/rooms`.

## Roadmap

What is live, what is next, and what is deliberately not built:
**[`docs/ROADMAP.md`](docs/ROADMAP.md)**.

The ordering rule it enforces is **availability → bookings → money**; each link
is worth little until the one before it exists. Invoicing in particular is
roadmap rather than MVP (founder decision 2026-08-21) and has a detailed Idea
explaining why it is expensive rather than merely unbuilt:
[`spec/ideas/hall-hire-invoicing.md`](spec/ideas/hall-hire-invoicing.md).

## Reused extensions & known integration gaps

NoticeBoard integrates each extension **at its current capability** and documents the gap rather than rebuilding it:

- **Calendarius** — production; drives Calendar. Reads (upcoming singles + weekly recurring schedule) go straight to client Firestore via `CalendariusSpaceService`/`HappeningService`, membership-gated by the shared `spaces/{space}/{document=**}` rule — the platform convention (reads = Firestore, writes = HTTP; a backend read endpoint was considered and correctly rejected, see [`docs/ROADMAP.md`](docs/ROADMAP.md)). No create/edit UI is wired here yet, though a create form exists upstream (`HappeningFormComponent`) — tracked as a gap, not linked to a route that doesn't exist.
- **Contactus** — production; drives Contacts. Contact roles are **group-scoped**, not hard member/instructor/organisation types (a hard partition would need Contactus changes). Roles per the platform model: centre staff = `member`, public = `customer` (Competios decision 0009) — NoticeBoard does **not** invent roles.
- **Assetus** — MVP; rooms modelled as `dwelling` assets. No lending/sharing layer (deferred to a future Yardius). ✅ for inventory.
- **Bookius** — **more complete than this line used to claim.** Verified against `bookius@62a16d8`: booking types, bookings, slots and transactional capacity enforcement are real, `BookingTargetKind` is an open string (so `"room"` needs no Bookius release), and `BookingConfirmationMode` (`automatic`/`manual`/`request`) is persisted per booking type. What is missing is the part we promise: approval is stored but **not implemented** (`CreateBooking` treats every mode as automatic), there is **no list/query**, and there are **no recurring bookings** or rates. See [`docs/ROADMAP.md`](docs/ROADMAP.md#next--bookings). A shared bookings port (rooms ↔ tables) is a cross-product coordination item.
- **ToGethered** — the closest fit for the weekly timetable: it already models `regularActivities`, `regularOccurrences`, `regularMembers` and a `competitionSchedulingRequests` seam. NoticeBoard should **extend** this for activities rather than design a schema. Its `regularNotices` collection is a per-member notification-sent idempotency receipt (no title/body) — not notice content — so it is **not** a source for a community notice board; that needs its own NoticeBoard-owned model (planned separately). UI is an early scaffold, so Activities is a stub.
- **Competios** — real UI exists but only as a **standalone SSR app** (`@competios/frontend`), not yet a composable `@sneat/extension-competios-*` library; its public read API is live (`/v0/api4competios/v1/public/…`). Competitions is a placeholder until the UI is extracted — see [`docs/competios-ui-extraction-proposal.md`](docs/competios-ui-extraction-proposal.md).

### Platform / cross-product coordination (do not change unilaterally)

Coordinated with GameTable.space via [`backstage/NoticeBoard.cc.md`](https://github.com/sneat-co/backstage/blob/main/NoticeBoard.cc.md):

- Firestore rules are read-only + membership-gated → a **public, no-account surface needs a server-side read endpoint** (the Astro marketing site is fine; the app is authed).
- Competios **CORS** does not list `noticeboard.cc`; adding it, a shared public read path, a shared bookings port, and space-type role registration are **shared changes** to agree in backstage — NoticeBoard must not edit `sneat-go/pkg/modules/competios/*` or `sneat-core-modules/linkage/*` directly (GameTable actively changes them).

## Internationalisation (i18n)

NoticeBoard.cc ships **English (default), Polish (`pl`), French (`fr`), German (`de`)** from the start, across both the landing site and the app.

- **Convention:** there is no established Sneat *Ionic* i18n mechanism (all Sneat apps are English-only today), so both surfaces reuse the Sneat **`@sneat/astro` typed-copy idiom** — a `Copy` interface + per-locale TS modules + a `getCopy(lang)` registry + a native-label `langs` list (no flag emoji). No new i18n framework (ngx-translate/transloco/`@angular/localize`) was introduced.
- **Landing:** locales are URL-based — English at `/`, others under `/<lang>/` — via `@sneat/astro`'s `createI18n`. Three lists must stay in sync: `langs` (`src/i18n/languages.ts`) ↔ `RESERVED_LOCALES` (`worker.js`) ↔ sitemap `locales` (`astro.config.mjs`). A header language switcher, `hreflang` alternates, and per-locale sitemap entries follow automatically. `pnpm --dir landings check` validates every locale implements `Copy`.
- **App:** `libs/extensions/communitycentrum/runtime/src/lib/i18n/` holds the copy modules; `CommunitycentrumLanguageService` resolves the initial language (`localStorage['preferredLanguage']` → `navigator.language` → `en`), persists the choice, and sets `<html lang>`/`dir`. An `ion-select` in the space menu switches language at runtime (signal-driven, works with OnPush). `LocaleFormatService` uses `Intl` keyed on the active language so **Calendar / Rooms / Bookings render locale-appropriate dates, times and numbers** (e.g. 12-h clock in `en`, 24-h elsewhere); `registerLocaleData(pl/fr/de)` + a bootstrap `LOCALE_ID` cover Angular pipes.
- **Scope:** only NoticeBoard's own strings are localised (nav, room names, page scaffolds). The composed extensions (Calendarius/Contactus/Assetus/Bookius/ToGethered/Competios) have no i18n upstream yet, so their surfaces render in English until each gains its own — a documented gap, not a parallel NoticeBoard translation.
- **RTL:** all four languages are LTR, but the app is kept RTL-adaptable — `isRtlLang()` drives a `dir` toggle (one line to enable Hebrew later) and custom CSS uses logical properties, not hard-coded left/right. Hebrew is intentionally not implemented now.

## Commands

```sh
pnpm install                                   # install workspace deps
pnpm exec nx build communitycentrum-app        # build the Ionic app
pnpm exec nx test extension-communitycentrum-runtime   # runtime lib unit tests
(cd backend && gofmt -l . && go build ./... && go test ./... -cover)   # backend
pnpm --dir landings dev                        # run the landing site locally
```

The landing's analytics: set `PUBLIC_GA4_MEASUREMENT_ID` (see
`landings/.env.example`) at build time, or commit the id as the default in
`landings/src/i18n/site.ts`. Until one is set nothing renders — no GA4 tag loads
and nothing is recorded.

## Deployment (Cloudflare)

The landing site + app are deployed to **Cloudflare** on push to `main` via `.github/workflows/deploy-landings.yml` (reusable `sneat-co/cicd/.github/workflows/cf-deploy.yml@main`), using org-level `CLOUDFLARE_API_TOKEN` (secret) + `CLOUDFLARE_ACCOUNT_ID` (var). The worker is named `communitycentrum` and serves the custom domain **`noticeboard.cc`** (`landings/wrangler.jsonc`). The `noticeboard.cc` DNS zone already exists.

## Specs

- **Idea:** [`backstage/spec/ideas/communitycentrum.md`](https://github.com/sneat-co/backstage/blob/main/spec/ideas/communitycentrum.md) (SpecScore).
- **Features:** `spec/features/communitycentrum/{centre-registration,centre-navigation,rooms}` — validate with `specscore spec lint`.

## Funnel channels

Runtime user-flow hand-offs this product takes part in — how it feeds, and is
fed by, the rest of the Sneat ecosystem. Canonical map (all products, chains
and statuses): [backstage `docs/architecture/funnel-map.md`](https://github.com/sneat-co/backstage/blob/main/docs/architecture/funnel-map.md); [the record format](https://github.com/sneat-co/backstage/blob/main/docs/standards/funnel-channels-format.md).

These are **not** spec dependencies — see this product's backstage Idea doc
(`Related Ideas`) for those. Rows are verbatim excerpts of the canonical map;
edit them there, not here.

### Outbound

| ID | Source | Target | Channel | Trigger | Payload | Acquisition role | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| FC-communitycentrum-calendarius-01 | communitycentrum | calendarius | activity-to-personal-calendar | Resident signs up for a centre activity | Cross-space calendar projection | acquires:sneat-app — attendee | planned | ADR 0021 §4 names activity centres as a consumer; capability not built |
