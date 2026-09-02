# Communitycentrum backend (NoticeBoard.cc)

Go domain module for the NoticeBoard.cc extension (community centres). Module
path: `github.com/sneat-co/communitycentrum/backend` (rooted here in `backend/`,
not at the repo root — same shape as `gametable/backend` and
`togethered/backend`).

This is a **thin composition layer**, not a new subsystem. Capabilities come
from REUSING existing Sneat extensions — Spaceus, Calendarius, Assetus,
ToGethered — composed through **narrow ports**. NoticeBoard does not own a
parallel store for spaces, calendars, assets, or notices.

## Architecture (mirrors `gametable/backend`)

The module follows GameTable's ports-and-adapters shape:

- It imports only the shared platform modules the ports need —
  `sneat-go-core`, `sneat-core-modules` (spaceus DTOs), and
  `calendarius/backend` (happening DTOs).
- It does **not** import any other extension's DAL/DBOs. Everything else crosses
  a **port** (`ports4communitycentrum`), satisfied by an **adapter** the host
  (`sneat-go`) wires at composition time. ToGethered regular activities, in
  particular, are read through a reader port that returns this module's own thin
  view type — never `togethered/backend` records.

This keeps the module independently testable (fake the port — no Firestore
emulator) and independently releasable (`backend/vX.Y.Z`).

## What's here

| Package | What it is |
|---|---|
| `const4communitycentrum` | `ExtensionID` (`communitycentrum`), `SlugNamespace` (`communitycentrum:space`), `SpaceRegistrationProfile` (a centre is a `company` Space; public slugs live in the `communitycentrum:space` namespace), `KnownHosts` + `Extension()` (registers `noticeboard.cc` / `www.noticeboard.cc` for CORS) |
| `models4communitycentrum` | Extension-owned specs & views: `RoomAssetSpec` (+ `RoomType`), and a thin ToGethered read view `ActivityView` |
| `ports4communitycentrum` | The narrow interfaces the host wires: `HappeningCreator`, `RoomAssetWriter`, `RegularActivityReader` |
| `facade4communitycentrum` | `Facade` over injected ports; the only layer with logic. `ProvisionRooms`, `ScheduleHappening`, `ListActivities` |

**Centre registration goes through the platform, not a facade of our own**
(decision 0006, commit 881a91f / PR #14). `const4communitycentrum.Extension()`
declares a `SpaceRegistrationProfile` — a centre is a `company` Space (staff
are members, the public are customers — Competios decision 0009), and its
public slug lives in the `communitycentrum:space` namespace — and the
platform's generic `RegisterSpace` executes it. There is no
`CreateCentreSpace` facade method, no `SpaceCreator` port, and no
`CentreSpaceSpec` type here any more: they were this repo's own copy of an
operation that now exists exactly once, upstream. The retired
`community-center` space type went with them — it had to be added to
`coretypes`, to two TypeScript unions, and to spaceus' ordinary-space check (a
list this repo does not own and was never added to, so a centre Space could
never obtain a capability reservation); `company` needs none of that.

## Ports the host (sneat-go) must wire

Define adapters in the host composition root (e.g.
`sneat-go/pkg/modules/communitycentrum/adapters.go`), mirroring
`facade4gametable/adapters.go`:

| Port | Host adapter delegates to |
|---|---|
| `HappeningCreator` | `facade4calendarius.CreateHappening` |
| `RoomAssetWriter` | Assetus write of a `dwelling` asset (map `RoomType` → Assetus subtype: Main/Sports Hall → warehouse, Meeting Room/Classroom → office, Kitchen → utility, Studio → shop) |
| `RegularActivityReader` | read `togethered/backend` `regularActivities`, map to `ActivityView` |

`Facade` tolerates a nil port (each method reports "not wired" or is a no-op),
so the host can wire these incrementally. Space creation is not a port here at
all any more — the host registers `const4communitycentrum.Extension()`'s
`SpaceRegistrationProfile` with the platform's `RegisterSpace` once, and every
centre registration goes through that shared path (see above).

## Integration gaps (documented, not blocking)

1. **`RoomAssetWriter` / Assetus mapping is a port only.** No Assetus write is
   implemented here; the adapter (and the `RoomType`→subtype mapping) lives in
   the host. Assetus has no sharing/lending layer (future Yardius).
2. **The ToGethered reader adapter is a port only.** `RegularActivityReader`
   returns a thin view; the host supplies the read against `togethered/backend`.
   ToGethered's own UI/DAL surface is still early. There is deliberately no
   notices reader/view: `togethered/backend`'s `regularNotices` collection
   (`models4togd.RegularOccurrenceNoticeDbo`) is a per-member
   notification-sent idempotency receipt, not notice content — it has no
   Title/Body to project. A real NoticeBoard.cc notices feature needs its own
   cc-owned model, which is planned separately (see NoticeBoard.cc.md in
   backstage).
3. **Bookings not modelled here.** Room bookings are the clearest candidate for a
   shared bookings port (tables ↔ rooms, Bookius). Per the GameTable↔NoticeBoard
   coordination doc (C3/Q2) this is a **shared change** — deliberately deferred
   rather than copied locally.
4. **Coordination-locked areas untouched.** No edits to
   `sneat-go/pkg/modules/competios/*` or `sneat-core-modules/linkage/*`
   (actively changed from the GameTable side): CORS origin registration (C1),
   the public read endpoint (C2), and space-type role registration (C4) are
   left as shared changes to coordinate.

## Build & test

```bash
gofmt -l .        # prints nothing when clean
go build ./...
go test ./... -cover
```

All three code packages (`const4`, `models4`, `facade4`) are at 100% statement
coverage; `ports4communitycentrum` is interfaces only (no statements).

## CI & versioning

`../.github/workflows/backend-ci.yml` runs strongo's Standard Go CI (lint ·
test · build) on every push/PR touching `backend/**`, and auto-tags the next
`backend/vX.Y.Z` on push to `main`.

## Where shared types go

If a type here turns out to be needed by more than one extension (a bookings
port is the likely first), it belongs in the public
`sneat-ext-contracts/communitycentrum` contract module or a shared core module
— not here.
