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
| `const4communitycentrum` | `ExtensionID` (`communitycentrum`), `SpaceTypeCommunityCentre` (`community-center`), `KnownHosts` + `Extension()` (registers `noticeboard.cc` / `www.noticeboard.cc` for CORS) |
| `models4communitycentrum` | Extension-owned specs & views: `CentreSpaceSpec`, `RoomAssetSpec` (+ `RoomType`), and a thin ToGethered read view `ActivityView` |
| `ports4communitycentrum` | The narrow interfaces the host wires: `SpaceCreator`, `HappeningCreator`, `RoomAssetWriter`, `RegularActivityReader` |
| `facade4communitycentrum` | `Facade` over injected ports; the only layer with logic. `CreateCentreSpace`, `ProvisionRooms`, `ScheduleHappening`, `ListActivities` |

`CreateCentreSpace` is the keystone seam: it validates a `CentreSpaceSpec` and
delegates to the `SpaceCreator` port with space type
`const4communitycentrum.SpaceTypeCommunityCentre` — registering a community
centre IS creating a Sneat Space of that type.

## Ports the host (sneat-go) must wire

Define adapters in the host composition root (e.g.
`sneat-go/pkg/modules/communitycentrum/adapters.go`), mirroring
`facade4gametable/adapters.go`:

| Port | Host adapter delegates to |
|---|---|
| `SpaceCreator` | `facade4spaceus.CreateSpace` |
| `HappeningCreator` | `facade4calendarius.CreateHappening` |
| `RoomAssetWriter` | Assetus write of a `dwelling` asset (map `RoomType` → Assetus subtype: Main/Sports Hall → warehouse, Meeting Room/Classroom → office, Kitchen → utility, Studio → shop) |
| `RegularActivityReader` | read `togethered/backend` `regularActivities`, map to `ActivityView` |

`Facade` tolerates a nil port (each method reports "not wired" or is a no-op),
so the host can wire these incrementally.

## Integration gaps (documented, not blocking)

1. **`community-center` space type not yet accepted by the platform.** The real
   `SpaceCreator` adapter calls `facade4spaceus.CreateSpace`, whose
   `Validate()` rejects any type not in `coretypes.IsValidSpaceType`. Adding
   `SpaceTypeCommunityCentre` there is a **coordinated `sneat-go-core` release +
   redeploy** (plus the TS enums in `sneat-libs`). Until then a centre registers
   only with a fallback space type. This module already emits the correct
   `"community-center"` value; the gate is downstream.
2. **`RoomAssetWriter` / Assetus mapping is a port only.** No Assetus write is
   implemented here; the adapter (and the `RoomType`→subtype mapping) lives in
   the host. Assetus has no sharing/lending layer (future Yardius).
3. **The ToGethered reader adapter is a port only.** `RegularActivityReader`
   returns a thin view; the host supplies the read against `togethered/backend`.
   ToGethered's own UI/DAL surface is still early. There is deliberately no
   notices reader/view: `togethered/backend`'s `regularNotices` collection
   (`models4togd.RegularOccurrenceNoticeDbo`) is a per-member
   notification-sent idempotency receipt, not notice content — it has no
   Title/Body to project. A real NoticeBoard.cc notices feature needs its own
   cc-owned model, which is planned separately (see NoticeBoard.cc.md in
   backstage).
4. **Bookings not modelled here.** Room bookings are the clearest candidate for a
   shared bookings port (tables ↔ rooms, Bookius). Per the GameTable↔NoticeBoard
   coordination doc (C3/Q2) this is a **shared change** — deliberately deferred
   rather than copied locally.
5. **Coordination-locked areas untouched.** No edits to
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
