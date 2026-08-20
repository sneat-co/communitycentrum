# Proposal: a composable Competios UI library

**From:** NoticeBoard.cc (`communitycentrum`) · **Date:** 2026-08-20 · **Status:** Draft proposal for the Competios owner

## Why

NoticeBoard.cc needs a **Competitions** surface (leagues / tournaments / fixtures for a community centre). GameTable.space needs the same (venue tournaments). Both currently would have to **hand-build bracket and event UI**, because the real Competios UI lives in a place neither product can compose:

`competios/frontend` (`@competios/frontend`) is a **standalone Angular 21 SSR app** (Angular CLI, PrimeNG, its own `server.ts` / `main.server.ts` / `app.routes.ts`). It is a great product surface but it is **not a library** — there is no `@sneat/extension-competios-contract` / `-runtime` / `-ui` package to import, and `ext-competios` ships only `backend/` + `grants/` + `spec/` (no `frontend/`). So today the only reuse paths are "copy the code" or "iframe the site" — both wrong.

The Competios **backend public API is already the right shape** for reuse (per backstage `NoticeBoard.cc.md`, verified 2026-08-20):

```
GET https://api.sneat.cloud/v0/api4competios/v1/public/catalogue   → 200 {"series":[],"competitions":[]}
     …/v1/public/series/{slug}[/editions/{editionSlug}]
     …/v1/public/competitions/{slug}
```

(no query string — `servePublic` 404s any `RawQuery`; `OPTIONS` → 405.)

So the missing piece is purely **frontend packaging**: lift the presentational + read-data pieces out of the SSR app into a Sneat extension library that NoticeBoard, GameTable, and the Competios app itself all consume.

## What to move (and where)

Following the standard Sneat split (`contract` = types + tokens; `runtime`/`ui` = components + services), created in a new `ext-competios/frontend` (mirror `ext-contactus/frontend`) and published as npm packages:

| Current file in `competios/frontend/src/app/…` | Target package | Notes |
|---|---|---|
| `events/event.models.ts` | `@sneat/extension-competios-contract` | Event/series/competition DTOs — align 1:1 with the `/v1/public/*` wire shapes |
| `formats/format-scenarios.ts` (types), `single-elimination-tree.adapter.ts` (bracket model) | `@sneat/extension-competios-contract` | Tournament/bracket/format types + the pure bracket-tree adapter (no Angular deps) |
| a new `CompetiosPublicApi` token + interface | `@sneat/extension-competios-contract` | `InjectionToken` over the read routes above, so hosts inject their own transport (browser fetch **or** their own backend proxy — see CORS note) |
| `events/event-list.component.ts`, `event-detail.component.ts`, `event-tournament.component.ts` | `@sneat/extension-competios-ui` | Read-only, **input-driven** standalone components (take data via `@Input`/signals, emit events; do NOT own routing/resolvers) |
| `formats/format-gallery.component.ts`, `format-detail.component.ts`, `scenario-player.component.ts` | `@sneat/extension-competios-ui` | Same — presentational only |
| `events/event-api.service.ts` | `@sneat/extension-competios-runtime` | Concrete read service binding `CompetiosPublicApi` to the public API; `provideCompetios()` factory |
| `primeng-external-base-style.ts`, `primeng-organization-chart-csp.ts` | `@sneat/extension-competios-ui` (internal) | PrimeNG is the bracket renderer → declare it a **peerDependency** of `-ui` so hosts dedupe it; keep the CSP shim with the component that needs it |

### Leave in the `@competios/frontend` app (do NOT lift)

- SSR shell: `server.ts`, `main.server.ts`, `app.config*.ts`, `app.routes*.ts`, `main.ts`.
- **Write/auth flows:** `event-auth.service.ts`, `event-form*.ts`, `event-create.resolver.ts`, `event-registration.component.ts`. Writes go through the Go backend + require the roles model (`member`/`customer`) — keep app-owned until a shared write path exists (backstage Q1/C2).
- Sport-specific pickers (`sport-options.ts`, `fulfilment-modes.ts`) unless a consumer needs them.

## Dependency untangling (do first)

1. `@competios/frontend` depends on `@sneat/extension-sportius-contract@0.3.0`. Decide whether the extracted **contract** genuinely needs sportius types or whether that coupling is app-level; keep the competios contract sportius-free if possible.
2. PrimeNG (`primeng@21`) becomes a **peer** of `-ui`, not a hard dep, so NoticeBoard/GameTable dedupe it against their own Angular/Ionic tree (this repo pins Angular 21.2.19 + Ionic 8.8.17 via pnpm overrides — a second PrimeNG/Angular copy would fracture DI, exactly the failure the overrides guard against).
3. The app is **Angular CLI**, the extensions are **Nx** — the lifted libs must build under ng-packagr in `ext-competios/frontend` (mirror `ext-contactus/frontend`'s `project.json`/`ng-package.json`).

## How NoticeBoard would consume it

Replace the Competitions **placeholder** page (current scaffold) with:

```ts
// runtime/.../pages/competitions/competitions-page.component.ts
import { EventListComponent } from '@sneat/extension-competios-ui';
import { COMPETIOS_PUBLIC_API } from '@sneat/extension-competios-contract';
// inject the read API (scoped to this centre's series/competitions), pass data to <competios-event-list/>
```

`provideCompetios()` added once in `communitycentrum-app/src/main.ts`, same pattern as `provideContactus()`. No bespoke bracket code in NoticeBoard.

## CORS / read-path decision (blocks browser-direct reads)

Per `NoticeBoard.cc.md` §2.5 + C1: Competios `AllowedOrigins` defaults to `competios.com`; **`noticeboard.cc` and `gametable.space` are not listed**, so a browser-direct call from either origin is blocked. Two clean options — pick one and the `CompetiosPublicApi` token supports both:

- **A. Add both origins** to `AllowedOrigins` (one shared edit in `sneat-go/pkg/modules/competios/environment.go`) → browsers call the public API directly.
- **B. Each product proxies** `/v1/public/*` through its own backend (also satisfies the "no anonymous Firestore read → server-side read" constraint uniformly).

NoticeBoard leans **B** (keeps one auth/host story), but the library shouldn't care — that's why transport is behind the injection token.

> ⚠️ Coordination: `sneat-go/pkg/modules/competios/*` is actively changed from the GameTable side (backstage `NoticeBoard.cc.md` §4). This extraction and any CORS edit must be agreed there first, not done unilaterally from NoticeBoard.

## Suggested sequence

1. Create `ext-competios/frontend` from `sneat-ext-contract-template`; add `contract` + `ui` + `runtime` libs.
2. Move the **types + bracket adapter** into `-contract` (pure, no Angular) and cut the sportius coupling if possible.
3. Move the **read-only components** into `-ui` (input-driven), PrimeNG as peer.
4. Move `event-api.service` into `-runtime` with `provideCompetios()` + the transport token.
5. Repoint `@competios/frontend` at the new libs (it becomes a thin SSR consumer) — proves the extraction.
6. NoticeBoard + GameTable consume `-ui` + `-contract`; delete their bespoke bracket/event UI.
