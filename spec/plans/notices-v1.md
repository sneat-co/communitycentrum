---
format: https://specscore.org/plan-specification
status: Draft
---
# Plan: Notices v1

**Status:** Draft
**Source Feature:** communitycentrum/notices
**Date:** 2026-09-02
**Owner:** alex
**Supersedes:** —
**Feature Approval:** the Source Feature left Draft for **Approved** on 2026-09-02 on
the strength of the adversarial review's re-review verdict of that date — **APPROVE**,
all of MERGE-BLOCKING #1 and SHOULD-FIX #2–#5 and NIT #6 closed and independently
re-verified. The verdict is recorded on the Feature's own PR so the provenance is
resolvable from this repository rather than from a reviewer's local notes:
[communitycentrum#36 comment 5511745691](https://github.com/sneat-co/communitycentrum/pull/36#issuecomment-5511745691).
No founder sign-off gate was applied and none was required — the Feature's own Open
Questions classify the remaining items as non-blocking.

## Summary

Implements the [notices](../features/communitycentrum/notices/README.md) Feature:
NoticeBoard.cc's own community notice board, backed by a **cc-owned**
`NoticeDbo{Title, Body, AuthorID, CreatedAt, UpdatedAt?, LastEditedBy?, PinnedUntil?, Status}`
stored at `/spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}` — the first record
this otherwise-compositional product owns outright. (`UpdatedAt`/`LastEditedBy` are
additive to the Feature's field list, which flags them as candidates in its own Open
Questions; Task 1 explains why v1 needs them rather than deferring them.)

Three subsystems, in this order:

1. **`communitycentrum/backend`** (Go, dalgo, ports-and-adapters) — the dual-tagged model
   and its caps, a `dal4communitycentrum` store keyed the way `eventius` keys its own
   `events`, a `RequireCentreMember` guard that copies `facade4gametable.RequireVenueMember`'s
   structure *and closes the module-enabled gap that guard leaves open*, four facade
   write methods, and an `api4communitycentrum` route package wired in through
   `const4communitycentrum.Extension()`. All business logic lives here — **`sneat-go`
   gets no cc logic**, only a `go.mod` pin bump. This repo's backend imports no
   `dal4spaceus` package and has no `api4*` package today; both are new.
2. **`sneat-firebase`** — a *preflight*, not a change: this Feature ships **zero**
   composite indexes and **zero** `firestore.rules` edits, and Task 7 exists to turn
   those claims — plus the wire-name contract and the rules' declared-vs-live state —
   into checked facts before any reading code ships, because the fleet has twice
   shipped a query whose index was declared-but-not-deployed.
3. **The Angular app** (`libs/extensions/communitycentrum/runtime`) — a notices board
   folded into the existing **Activities** section: reads straight from the member's
   Firestore client (no read endpoint), writes through the real deployed backend or
   else says honestly that it cannot.

The load-bearing sequencing fact: merging the frontend **auto-deploys noticeboard.cc**,
while making the write route live needs a `communitycentrum/backend` tag *and* a
`sneat-go` pin bump *and* a `sneat-go` deploy — a **batched, user-gated checkpoint**.
So there is a real window in which the board reads fine and posting does not work, and
the UI must be truthful in that window rather than mocked (Task 10). That is not a
degradation to tolerate; per REQ:honest-unavailable-until-mounted it is the shipped
behaviour.

## Approach

### Backend first, and only real data

Tasks 1–5 are the whole backend, bottom-up: model → store → membership guard → facade
→ HTTP routes. Nothing in the frontend is written against an imagined shape, and
nothing anywhere is mocked: the frontend calls the real deployed `sneat-go`, and when
that backend does not yet carry the routes the UI says so (Task 10) instead of
pretending. `AGENTS.md`'s "never mock the extension backend" is not a style
preference here — `docs/defects/sneat-go-notfound-cors.md` records that an
unregistered `sneat-go` route answers a browser as an opaque `TypeError` with
`status === 0`, indistinguishable from a dead network, which is exactly why the
honest-unavailable message must state the *consequence* and never guess a cause.

### Reads are Firestore, writes are HTTP — the platform split, already in use here

REQ:client-read-no-endpoint mandates a direct client Firestore read with no read
endpoint. This is not new ground in this repo: the Calendar page already reads
`spaces/{id}/ext/calendarius` and `.../happenings` straight off Firestore through
`CalendariusSpaceService`/`HappeningService`, member-gated by the same recursive
`match /spaces/{space}/{document=**}` rule, and says so in its own header comment
(`pages/calendar/calendar-page.component.ts:42-47`). Notices reuse that split
unchanged. No server-side privacy filtering is needed because there is no anonymous
audience in v1 — the public, no-account notice surface is explicitly **Not Doing**,
deferred to a future additive read path, so this plan introduces **no public read
endpoint and no public-rules design**.

### The index question is answered by not having one

REQ:list-query-strategy is the merge-blocking finding this stream exists to close, and
its answer shapes Task 8: fetch-and-sort. The client issues **at most a single equality
filter**, which Firestore serves from an automatic single-field index, and does *all*
pin-first / reverse-chronological ordering in memory — mirroring `eventius`'s
`ListBySpace`/`ListUpcoming` (`eventius/backend/eventius/store_dalgo.go:157-200`).
The backend, meanwhile, introduces **no Firestore query at all**: every facade method
addresses one document by key. Task 7 nails both down before Task 8 is written.

### …and the *other* silent failure is the wire name, not the index

An index is not the only way a Go-writes / JavaScript-queries board can return zero
documents forever with no error anywhere. `dalgo2firestore` hands the Go struct
**straight** to the Google Firestore client with no conversion layer
(`dal-go/dalgo2firestore/transaction.go:152`, `setter.go:40` — `tx.tx.Set(dr, record.Data())`),
and that client parses **only** the `firestore` struct tag; a field with no `firestore`
tag is stored under its **Go field name**. So an untagged `Status NoticeStatus` is
written as `Status`, while Q1 filters on `status`, and the board renders permanently
empty.

This is the wrong-precedent trap, and both obvious precedents lead into it:
`models4communitycentrum.RoomAssetSpec` carries `json:` tags only (it is a request
DTO, never a Firestore document), and `eventius`'s `eventDBO`
(`store_dalgo.go:22-38`) is `json:"status"` with no `firestore` tag — which `eventius`
gets away with **only because nothing reads its `events` from a browser**: its Go
store reads back what its Go store wrote, so the names are self-consistent whatever
they are. Notices is the opposite case *by design* (REQ:client-read-no-endpoint).

The fleet's real convention for a Firestore-backed DBO is **both** tags —
`sneat-core-modules/invitus/dbo4invitus/invite_dbo.go:21`
(`Status InviteStatus \`json:"status" firestore:"status"\``) and
`gametable/backend/models4gametable/floor_plan_models.go:375-384`, which is the DBO in
the fleet that most resembles what cc is about to write. Task 1 fixes the wire names,
Task 8 derives its filter literal from a shared constant instead of retyping it, and
Task 7 gains a fourth preflight check whose whole job is "the field the client filters
on is the field the server writes".

### Funnel awareness: v1 ships no bridge, deliberately

The Source Feature carries a *Funnel awareness — notices as a bridge surface*
subsection (`notices/README.md:437-453`) tying notices to ADR 0021's
standalone-first-then-bridge doctrine, so this plan owes an answer rather than silence.
**v1 ships no standalone→`sneat.app` bridge and emits no funnel event**, because v1 has
**no anonymous audience at all**: the board is member-read via authenticated Firestore,
and a public (no-account) read surface is explicitly Not Doing in the Feature. A bridge
needs a visitor to bridge *from*, and v1 never shows a notice to one.

What this plan does instead is keep that future cheap: because `NoticeDbo` is a plain
space-scoped record and the read path is a query over it, a future public projection —
following the same server-side-read shape `public-venue-calendar` and
`public-happening-page` already use — is an **additive read path over the same
records**, not a schema change or a migration. When it lands, the notice page becomes a
second genuine invitation into `sneat.app` alongside the calendar and room pages the
parent Feature scaffolds. Nothing in Tasks 1–12 forecloses it; nothing in Tasks 1–12
builds it.

### Small enough to verify, ordered so nothing lies

Every task below lands independently verifiable behaviour with a named test, and the
board statuses are themselves a deliverable (Task 12) — plan boards in this fleet rot,
which the adversarial review flagged as a pattern, so keeping this one true is a task
rather than an intention.

## Release chain and checkpoints

The two halves of this plan ship on different rails, and conflating them is the failure
mode this section exists to prevent.

| Merge | What happens automatically | What is gated |
|---|---|---|
| `backend/**` → `main` | `backend-ci.yml` runs strongo Standard Go CI and **auto-tags `backend/vX.Y.Z`** (conventional-commit bump, `tag_prefix: backend/v`) | Nothing else. The tag is *not* consumed anywhere. |
| Tag consumed | — | **HELD, user-gated:** bump `sneat-go/go.mod`'s `github.com/sneat-co/communitycentrum/backend` pin (currently `v0.2.0`) to the new tag, then deploy `sneat-go`. Merging to `sneat-go` auto-deploys production, so this is a batched propagation checkpoint, exactly as `docs/defects/sneat-go-notfound-cors.md` holds sneat-go PR #1037. |
| `libs/**`, `apps/**` → `main` | Checks: `frontend-ci.yml` (lint · test · build) and `prod-smoke.yml` (build prod · walk routes). **Deploy: `deploy-landings.yml`** ("Deploy landings + app (Cloudflare)", `push: main`, paths `landings/** apps/** libs/**`) → `sneat-co/cicd/.github/workflows/cf-deploy.yml@main` with `working-directory: landings`, whose `build` script runs `astro build && pnpm run build:app` (`build:app` = `nx build communitycentrum-app --base-href=/app/`) and whose `landings/wrangler.jsonc` pins `noticeboard.cc` as a custom domain. So the merge **auto-deploys noticeboard.cc** | Nothing. This is why Task 10 must be honest before Task 11 merges. |
| `sneat-firebase` rules | Nothing — `deploy-firestore-rules.yml` is `workflow_dispatch` only, `dry_run: true` by default | **Founder-dispatched.** Any rules change is a checkpoint item. The read-only `firestore-rules-drift.yml` also carries a live daily `schedule`, and has already run green once (see Task 7). |

Note which workflow does what: `frontend-ci.yml` and `prod-smoke.yml` **gate**, they do
not deploy; `deploy-landings.yml` deploys. The conclusion (a frontend merge reaches
production without a further gate) is the same either way, but the plan should name the
workflow that actually does it.

`sneat-go` requires **no code change** for this Feature: `const4communitycentrum.Extension()`
is already registered at `sneat-go/pkg/sneatmain/sneat_main.go:433`, and
`extension.RegisterRoutes` is a generic mechanism with **40+ non-test call sites across
the fleet, about twenty of them inside `sneat-go` itself** — so the routes arrive with
the pin bump. sneat-go stays wiring-only.

## Firestore: wire names, queries, indexes and rules

### Wire field names — the contract between the Go writer and the JS reader

Because Go writes these documents and JavaScript queries them, the **serialized** field
names are a cross-language contract, and they are pinned here once so Task 1 and Task 8
cannot drift apart. `dalgo2firestore` passes the struct to the Firestore client
unmodified, and that client honours **only** the `firestore` tag — an untagged field is
stored under its Go field name.

| Go field | Wire name (`firestore` tag) | Read by the client? |
|---|---|---|
| `Title` | `title` | yes |
| `Body` | `body` | yes |
| `AuthorID` | `authorID` | yes |
| `CreatedAt` | `createdAt` | yes (sort key) |
| `UpdatedAt` | `updatedAt` | yes |
| `LastEditedBy` | `lastEditedBy` | yes |
| `PinnedUntil` | `pinnedUntil` | yes (sort key) |
| `Status` | `status` | **yes — the only filtered field (Q1/Q2)** |

Every field carries **both** `json:"…"` and `firestore:"…"` with the same value, per
`invite_dbo.go:21` and `floor_plan_models.go:375-384`. Task 1 owns the Go side, Task 8
derives its filter literal from a single exported TS constant rather than retyping
`'status'`, and Task 7 check #4 asserts the two sides agree character-for-character.

### Queries and indexes

Every query this plan introduces, with the index that serves it:

| # | Query | Where | Index | Declared in `firestore.indexes.json`? |
|---|---|---|---|---|
| Q1 | `collection('spaces/{spaceID}/ext/communitycentrum/notices').where('status','==','published')` — no `orderBy`, no second filter | Angular client (Task 8) | Firestore **automatic single-field ascending index** on `status` | **No, and none is needed.** A lone equality clause is served by the automatic single-field index. |
| Q2 | the same query with `'archived'` (the restore-an-archived-notice list) | Angular client (Task 8) | the same automatic single-field index on `status` | No — same index, different value. |
| Q3 | *(none)* | `communitycentrum/backend` | — | The backend issues **no** Firestore query: every facade method addresses one document by key. |

**Composite indexes required: none.** This is a decision, not an accident — see
REQ:list-query-strategy. A future compound query (`where status == … orderBy pinnedUntil desc, createdAt desc`)
would need a named composite index declared in
`sneat-co/sneat-firebase/firebase/firestore.indexes.json` and **confirmed deployed**
via `deploy-firestore-indexes.yml` before the reading code ships; adding one is out of
scope for v1 and any future attempt must go through that gate.

**These are subcollection queries, not collection-group queries.** Q1/Q2 are built with
`collection(spacesCollection, spaceID, 'ext', moduleID, collectionName)` — the exact
path `sneat-libs`' `space-item.service.ts:208-225` constructs — so they are scoped to
one space's subcollection and need no `collectionGroup` index. This matters for a
change nobody is asking for *yet*: a future "read notices across spaces" request would
be a **collection-group** query, which needs both a declared collection-group index
**and** a rules change (the recursive grant is scoped under `/spaces/{space}`, so a
collection-group query escapes it). Naming it here makes that a gate rather than a
discovery.

**Single-field indexing must not be disabled for it.** `fieldOverrides` in
`firestore.indexes.json` can switch a field's automatic index off. Verified at plan
time: there are six overrides, all on `title`
(`happenings`, `teams`, `team_assets`, `team_contacts`, `team_members`, `users`) — none
touches `notices` and none touches `status`. Task 7 re-checks this at implementation
time and is a prerequisite of Task 8, so Q1/Q2 can never ship ahead of the fact they
depend on.

**`firestore.rules` changes required: none.** The existing recursive
`match /spaces/{space}/{document=**} { allow list, read: if isSpaceItemGrantedToUser(...) }`
already covers `/spaces/{spaceID}/ext/communitycentrum/notices/{id}` at any depth
(AC:no-new-firestore-rule-is-needed). Because no rule changes, **no founder-dispatched
`deploy-firestore-rules.yml` run is required by this plan.** What *is* a checkpoint
item is the read-only companion: Task 7 dispatches `firestore-rules-drift.yml` once to
prove declared == live on `sneat-eur3-1` before the client read path ships.

> **Spec drift found while planning.** The Feature's Ops note under
> REQ:client-read-no-endpoint states that "no CI workflow found anywhere in the fleet
> deploys `firestore.rules`". That was true when the Feature was written and is **no
> longer true**: `sneat-co/sneat-firebase` commit `8ab8eb3` ("ci: gated Firestore rules
> deploy + live-vs-declared drift check") added both `deploy-firestore-rules.yml`
> (workflow_dispatch, `dry_run` default true) and `firestore-rules-drift.yml`
> (read-only, daily). The Feature's *requirement* is unaffected — it still needs no rule
> change — but the platform gap it raises to the founder is now closeable rather than
> open, which is why Task 7 can verify declared-vs-live instead of merely asserting it.
> Amending that paragraph is a Feature edit, not a plan task; recorded in Open Questions.

## Reuse inventory

What already exists, verified in the repos at plan time, that this plan reuses rather
than reinvents:

**Backend, this repo**
- `backend/facade4communitycentrum/facade.go` — the facade built over injected ports.
  The four notice methods extend this type; they call `dal4communitycentrum` **directly**
  rather than through a port, because notices are this extension's own data (the Feature's
  Architecture section makes that distinction explicitly).
- `backend/ports4communitycentrum/ports.go`, `backend/models4communitycentrum/room_asset_spec.go`
  — the `Validate()`-on-the-model shape Task 1's caps follow. **Its struct tags are not
  the shape to follow**: `RoomAssetSpec` is `json:`-only because it is a request DTO
  that never becomes a Firestore document. See the wire-names section.
- `sneat-go-core/sneatcoretesting/memory_db.go` — `SetupMemoryDB(t)` (:58-62),
  `ContextWithMemoryDB(parent)` (:50-53) and `NewMemoryDB()` (:37). This is the fleet's
  **purpose-built** test-DB helper, already available on cc's pinned `sneat-go-core v0.66.7`,
  and the last two install the DB as the facade DB via `facade.WithSneatDB` — which is
  the only reason a `dal4spaceus` worker can find it. Its own doc comment is an
  instruction: *"Call sites elsewhere in the fleet should use this helper instead of
  choosing a dalgo2memory profile ad hoc"* and *"Tests should use this instead of
  constructing a dalgo2memory database directly."* Every test in this plan uses it.
- `backend/const4communitycentrum/module.go` — `Extension()` gains exactly one option,
  `extension.RegisterRoutes(registerRoutes)`, alongside the existing
  `RegisterKnownHosts`/`RegisterSpaceProfile`.

**Backend, cross-repo patterns copied (not imported)**
- `gametable/backend/facade4gametable/venue_access.go` — `requireSignedInUser`,
  `checkSpaceID` (guards a `coretypes.NewSpaceKey` **panic** on a malformed
  client-supplied id), and `RequireVenueMember`'s write-nothing
  `dal4spaceus.RunModuleSpaceWorkerWithUserCtx` call at `:84-88`, including the
  `venueModuleWorkerParams` type alias at `:30` and the explicit
  `new(models4gametable.VenueFloorPlanDbo)` `data` argument. Task 3 is this file with
  the venue nouns replaced; its comments about `dal4spaceus` skipping an *empty* userID
  are the same load-bearing facts here. Note what it does **not** do — check that the
  space has the extension's module enabled; Task 3 adds that rather than copying the
  gap (see SF-1 in the plan review).
- `sneat-core-modules/spaceus/facade4spaceus/access_authority.go:28-47` —
  the `VerifyActiveOrdinarySpace(ctx, spaceID, module)` method on
  `*CurrentSpaceAccessAuthority` (constructed via `NewCurrentSpaceAccessAuthority()`,
  `:24-26`), whose `:43-45` is literally
  `if !slices.Contains(space.Data.Modules, module) { … "required Space module is disabled" }`
  and which also folds in a space-active/ordinary check. Task 3 adopts it.
- `sneat-core-modules/invitus/dbo4invitus/invite_dbo.go:21` and
  `gametable/backend/models4gametable/floor_plan_models.go:375-384` — the fleet's
  dual-tag (`json:` + `firestore:`) Firestore-DBO convention Task 1 follows.
  `floor_plan_models.go`'s `UpdatedAt`/`UpdatedBy` pair is also the shape Task 1's
  edit-provenance fields take.
- `gametable/backend/gametableext/floor_plan_routes.go` — `verify.Request(verify.AuthenticationRequired(true), …)`,
  `apicore.VerifyRequestAndCreateUserContext`, and the separate `route_errors.go`.
  Task 5's shape.
- `eventius/backend/eventius/store_dalgo.go:76-100` — the space-module key builder
  (`spaces/{spaceID} -> ext/{moduleID} -> {collection}/{itemID}`) Task 2 mirrors, and
  (lines 157-200) the fetch-then-`sort.Slice` precedent Task 8's client sort mirrors.

**Frontend**
- `libs/extensions/communitycentrum/runtime/src/lib/pages/calendar/calendar-page.component.ts`
  — the in-repo precedent for a client-Firestore read on a space-module path, including
  the pattern of letting two reads **fail independently** rather than blanking a card.
  Task 8/9 follow it.
- `libs/extensions/communitycentrum/runtime/src/lib/services/room-assets.service.ts` —
  the in-repo precedent for a small, self-contained service reading real data with an
  explicit comment on why it does *not* pull a broken upstream Angular package.
- `sneat-libs/libs/api/src/lib/sneat-firestore.service.ts` (`SneatFirestoreService<Brief, Dbo>`,
  with `IQueryArgs{limit, filter, orderBy}`) and
  `sneat-libs/libs/space/services/src/lib/services/space-item.service.ts`
  (`SpaceItemBaseService.collectionRef(spaceID)`/`queryItems`) — the platform read
  primitives Task 8 builds on. Note the API *permits* `orderBy`; Task 8 must not pass it.
- `libs/.../i18n/copy/types.ts` + `en|de|fr|pl.ts` — the four-locale copy contract; the
  type-checker forces all four to be filled, so notices copy cannot half-ship.
- `libs/.../communitycentrum-sections.ts` + `communitycentrum-routing.ts` — the
  single-source nav/route pair that stays in lock-step.
- `gametable/web/src/views/floor-plan-editor.ts:217` `unavailable()` — the exact
  honest-unavailable wording model for Task 10 (states the consequence, names no cause).

**Deliberately *not* reused / not promoted**
- No shared "pinned/status list" core is extracted. The floor-plan editor's reusable
  `plan-editor/` core is the precedent for *when* to extract — a second real consumer —
  and there is none: schoolus markets "Send announcements" with no model behind it, and
  the Feature's Reusability section rules that the *convention* travels and the concrete
  Go package does not until a second implementation exists. Extracting now would repeat
  `regularNotices`' mistake in the opposite direction.
- ToGethered's `regularNotices` / `models4togd.RegularOccurrenceNoticeDbo` — ruled out
  by the Feature; a receipt table, not content.

## Tasks

### Task 1: `NoticeDbo` model, status vocabulary and content caps

**Id:** task-1
**Verifies:** communitycentrum/notices#ac:notice-has-no-togethered-dependency, communitycentrum/notices#ac:oversized-title-or-body-is-refused-before-the-round-trip
**Depends-On:** —
**Status:** complete

Add `backend/models4communitycentrum/notice.go`. Every field carries **both** tags, with
the `firestore` value matching the wire-names table character-for-character — this is the
Go half of the Go↔JS contract, not cosmetics:

```go
type NoticeDbo struct {
    Title        string       `json:"title" firestore:"title"`
    Body         string       `json:"body" firestore:"body"`
    AuthorID     string       `json:"authorID" firestore:"authorID"`
    CreatedAt    time.Time    `json:"createdAt" firestore:"createdAt"`
    UpdatedAt    *time.Time   `json:"updatedAt,omitempty" firestore:"updatedAt,omitempty"`
    LastEditedBy string       `json:"lastEditedBy,omitempty" firestore:"lastEditedBy,omitempty"`
    PinnedUntil  *time.Time   `json:"pinnedUntil,omitempty" firestore:"pinnedUntil,omitempty"`
    Status       NoticeStatus `json:"status" firestore:"status"`
}
```

with `NoticeStatusPublished`/`NoticeStatusArchived` and `Validate()` enforcing Title ≤
140 and Body ≤ 4,000 runes plus a known `Status` — following `RoomAssetSpec.Validate()`'s
*method* shape, but `invite_dbo.go`'s *tag* shape.

The package also exports the wire names as constants (`NoticeFieldStatus = "status"`, …).
A Go struct tag is a string literal and **cannot** reference a constant, so the constants
do not generate the tags — they are the independently-declared expected values that the
acceptance test below compares the *parsed tags* against. That is the point: if someone
edits a tag, the test fails; if someone edits a constant, the test fails. The constants
are also what any Go-side caller uses instead of retyping a field name.

`UpdatedAt` and `LastEditedBy` are new relative to the Feature's field list, which
names them as additive candidates in its own Open Questions. They are here because
`REQ:edit-and-pin-existing-notice` lets **any** member edit **any** notice while
`AuthorID`/`CreatedAt` stay byte-identical: without them the board renders member B's
words under member A's name and timestamp with nothing recording that B touched it —
a misattribution hazard in a staff-announcement tool, and it also makes
`REQ:pin-and-lifecycle`'s "kept … for **audit**" not actually an audit trail. Both are
server-set with the same spoof-proof guarantee as `AuthorID`, and `SetNoticeStatus`
stamps them too, so an archive records who and when.

**Acceptance:** the type compiles with **no import of `models4togd` or any ToGethered
symbol** anywhere in the module; every field's `firestore` tag value equals its entry in
the wire-names table, and `Status`'s is exactly `status`; `Validate()` refuses an
over-cap Title and an over-cap Body independently and accepts both at exactly the limit.
**Tests:** `backend/models4communitycentrum/notice_test.go` —
`TestNoticeDbo_FirestoreTagsMatchTheWireContract`, which walks the struct **by
reflection** and asserts each field's parsed `firestore` tag name against the expected
literal (this is the regression guard for the whole Go→Firestore→JS boundary and must
assert *serialized* names, never Go names); table-driven cap and status-vocabulary
cases including the multi-byte boundary (caps count runes, not bytes); and an assertion
that the package's imports contain no `togd` path.

### Task 2: `dal4communitycentrum` notice store on the space-module key path

**Id:** task-2
**Verifies:** communitycentrum/notices#ac:notice-has-no-togethered-dependency
**Depends-On:** 1
**Status:** complete

New `backend/dal4communitycentrum` package: `noticeKey(spaceID, noticeID)` and
`noticesCollectionRef(spaceID)` built with `record.NewKeyWithParentAndID` exactly as
`eventius/backend/eventius/store_dalgo.go` builds `eventKey`, plus `GetNotice`,
`PutNotice` and an `UpdateNotice(mutate)` that reads and writes one document inside one
`RunReadwriteTransaction`. **No query API is added** — the store cannot list, by design
(Q3 in the Firestore table above).

**Acceptance:** a stored notice round-trips at
`/spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}` — asserted on the built key
string, not just on a successful round-trip, so a wrong-but-self-consistent path cannot
pass.
**Tests:** `backend/dal4communitycentrum/notice_store_test.go` over a real dalgo
in-memory DB obtained from **`sneatcoretesting.SetupMemoryDB(t)`** — never
`dalgo2memory.New(...)` directly. That helper is the fleet's single place naming
Firestore as the emulated backend, and it returns a context with the DB installed as
the facade DB, which the later tasks' `dal4spaceus` calls require. **Hoisted-reads
rule:** the strict profile it selects rejects a read issued *after* a write inside the
same transaction (`dalgo2memory`'s `ErrReadAfterWriteInTransaction`,
`adapters/dalgo2memory/schema.go:15`), so every `tx.Get` must be hoisted above the
first `tx.Set` — `UpdateNotice` is the one place that structurally matters and the test
asserts the read-modify-write ordering directly.

### Task 3: `RequireCentreMember` — the two-phase membership guard

**Id:** task-3
**Verifies:** communitycentrum/notices#ac:only-a-member-can-post
**Depends-On:** —
**Status:** complete

New `backend/facade4communitycentrum/centre_access.go`, structurally a copy of
`gametable/backend/facade4gametable/venue_access.go`: `requireSignedInUser` (because
`dal4spaceus` skips its membership compare for an **empty** userID rather than refusing
it), `checkSpaceID` (because `coretypes.NewSpaceKey` **panics** on a malformed id that
arrives straight from a URL path), and `RequireCentreMember`.

**The `data D` argument is mandatory and must not be `NoticeDbo`.**
`RunModuleSpaceWorkerWithUserCtx[D SpaceModuleDbo](ctx, spaceID, moduleID, data D, worker)`
(`sneat-core-modules/spaceus/dal4spaceus/module_space_worker.go:119-125`) requires a
concrete `data`, and its constraint is only `interface{ Validate() error }`
(`:35-37`) — so `new(models4communitycentrum.NoticeDbo)` would **compile** and would be
exactly the shoehorn the Feature forbids in bold. cc has no `SpaceModuleDbo`-shaped type
today, so this task defines one:

- `models4communitycentrum.CentreModuleDbo` — the payload of the single
  `spaces/{spaceID}/ext/communitycentrum` module document, mirroring
  `VenueFloorPlanDbo`'s *role* (not its contents). v1 stores nothing in it, so it is an
  empty struct with a `Validate() error { return nil }`; it exists to occupy the
  `SpaceModuleEntry` slot and to be the thing a future per-centre module setting lands
  in. Dual-tagged like every other DBO if a field is ever added.
- `type centreModuleWorkerParams = dal4spaceus.ModuleSpaceWorkerParams[*models4communitycentrum.CentreModuleDbo]`,
  mirroring `venue_access.go:30`.
- the call is
  `RunModuleSpaceWorkerWithUserCtx(ctx, spaceID, centreModuleID, new(models4communitycentrum.CentreModuleDbo), func(...) error { return params.GetRecords(ctx, tx) })`
  with `centreModuleID = coretypes.ExtID(const4communitycentrum.ExtensionID)`, marking
  nothing changed.

**Plus the module-enabled check.** Membership alone is not enough: `authorizeSpaceAccess`
(`dal4spaceus/space_worker.go:100-111`) compares the caller against `space.Data.UserIDs`
and nothing else, so without a further check any member of *any* `company` space — a
plumber's business, a chess club — could `POST` a `NoticeDbo` into a space that never
registered NoticeBoard. `RequireVenueMember` does not check this either, so copying it
structurally copies the gap. `RequireCentreMember` therefore also calls `VerifyActiveOrdinarySpace(ctx, spaceID,
const4communitycentrum.ExtensionID)` on an **instance** of the authority
(`access_authority.go:28-47`), which asserts the space is active and ordinary **and**
that `communitycentrum` is in `space.Data.Modules`. The instance comes from the
constructor `facade4spaceus.NewCurrentSpaceAccessAuthority()` (`:24-26`) — the type name
is not itself callable. It holds no per-request state and re-reads membership on every
call, so build it **once, lazily**, as the fleet's own precedent does
(`sneat-core-modules/linkage/api4linkage/http_apply_space_link.go:26-30`, a
`sync.OnceValue` holding `facade4spaceus.NewCurrentSpaceAccessAuthority()`).

This is **phase 1 only**: it authorizes and writes nothing; the notice write is a
separate transaction in Task 4. `NoticeDbo` never enters the `SpaceModuleEntry` slot.
Precisely: the membership decision happens **before** any transaction opens — the worker
does a non-transactional `db.Get` (`module_space_worker.go:137`) then calls
`authorizeSpaceAccess` (`:140`); the in-transaction compare via `params.GetRecords` is a
second, defence-in-depth check. The transaction it then opens writes nothing because
nothing is marked changed and `applySpaceModuleUpdates` (`space_worker.go:275-277`)
short-circuits.

Dependency note: `sneat-core-modules` is already a direct require in `backend/go.mod`;
this adds new *package* imports (`spaceus/dal4spaceus`, `spaceus/facade4spaceus`) and
promotes `github.com/dal-go/dalgo` from `// indirect` to a direct require.

**Accepted cost: three reads of the space document per authorized write** —
`VerifyActiveOrdinarySpace`'s own `db.Get` (`access_authority.go:37`),
`RunModuleSpaceWorkerWithUserCtx`'s non-transactional `db.Get`
(`module_space_worker.go:137`), and the in-transaction `GetRecords`. This is accepted,
not overlooked: authorization is not the hot path (a centre posts a handful of notices a
month), and collapsing the two reads would mean reimplementing the space worker's own
lookup, which is worse. Two consequences for the implementer: order the checks so the
**cheap syntactic ones run first** — `requireSignedInUser`, then `checkSpaceID`, then
the two DB-touching checks — and note that `checkSpaceID` partly duplicates
`VerifyActiveOrdinarySpace`'s own `ValidateSpaceID` (`:29`); keep it anyway, because it
is what stops a malformed id reaching `coretypes.NewSpaceKey` and panicking, and it
costs nothing.

**Acceptance:** a signed-in non-member is refused with a `facade.ErrUnauthorized`-shaped
error; an empty userID is refused by `requireSignedInUser` before `dal4spaceus` is
reached; a malformed spaceID returns a bad-request error and does **not** panic; **a
member of a space whose `Modules` does not contain `communitycentrum` is refused**, and
no `ext/communitycentrum` data is written for it.
**Tests:** `backend/facade4communitycentrum/centre_access_test.go` using
`sneatcoretesting.SetupMemoryDB(t)` — which is what makes the test runnable at all, since
`RunModuleSpaceWorkerWithUserCtx` resolves its DB through `facade.GetSneatDB(ctx)`
(`module_space_worker.go:134`) and merely constructing a `dal.DB` never reaches the
context. Cases: member / non-member / empty-user / malformed-id / member-of-a-
module-disabled-space, plus an explicit `TestRequireCentreMember_WritesNothing`
asserting the space-module document is unchanged after a successful authorization.

### Task 4: Four facade write methods with server-authoritative provenance

**Id:** task-4
**Verifies:** communitycentrum/notices#ac:author-and-created-at-are-server-set, communitycentrum/notices#ac:existing-notice-title-and-body-can-be-corrected, communitycentrum/notices#ac:pin-can-be-set-extended-or-cancelled-after-creation, communitycentrum/notices#ac:archiving-hides-but-does-not-delete, communitycentrum/notices#ac:only-author-or-staff-can-edit
**Depends-On:** 2, 3
**Status:** complete

Add `CreateNotice`, `UpdateNoticeContent` (Title/Body), `SetNoticePinnedUntil`
(set / extend / clear) and `SetNoticeStatus` (publish ↔ archive) to
`facade4communitycentrum` — the four methods the Feature's Architecture names. Each
calls `RequireCentreMember` first, then the Task 2 store. `Validate()` runs server-side
on every write, edits included. Only
`Title`/`Body`/`PinnedUntil`/`Status` are mutable **by the caller**; `AuthorID`,
`CreatedAt`, `UpdatedAt` and `LastEditedBy` are mutable only by the **server**:

- `AuthorID`/`CreatedAt` are set once, at creation, from the request context and the
  server clock, and **overwrite whatever the payload contained**. They never move again.
- `UpdatedAt`/`LastEditedBy` are stamped by the server on **every** mutating call —
  content edit, pin change and status change alike — from the same two sources and with
  the same spoof-proof guarantee. So an edit by member B under member A's notice is
  attributable, and an archive records who archived and when, which is what makes
  `REQ:pin-and-lifecycle`'s "kept … for audit" an actual audit trail.

**How three routes map onto four methods — and why one `PUT` is still one write.**
Task 5's `PUT …/notices/:noticeId` carries *both* content and pin, which
`UpdateNoticeContent` and `SetNoticePinnedUntil` own separately. Calling the two methods
in sequence from one handler would mean two authorizations, two transactions, `UpdatedAt`
stamped twice, and a **partial-failure window** in which the content is saved and the pin
is not — a request that reports failure while having half-applied. That is not acceptable
for a `PUT`, whose whole contract is that the body is a full replacement.

So the four public methods are thin wrappers over **one** unexported single-transaction
core, `updateNotice(ctx, spaceID, noticeID, mutation)`, which authorizes once, opens one
transaction, applies whichever of Title/Body/PinnedUntil/Status the mutation carries,
stamps `UpdatedAt`/`LastEditedBy` **once**, and commits. `UpdateNoticeContent` and
`SetNoticePinnedUntil` remain as the Feature names them (each passing a mutation touching
only its own fields), and the `PUT` handler passes a mutation carrying both. One request
is one transaction either way; there is no window in which a notice is half-updated.

**Amendment 2026-09-02 (founder decision): only the author or centre staff may
edit, pin, or archive an EXISTING notice.** v1 originally shipped any-member
edit; the founder has since narrowed `REQ:edit-and-pin-existing-notice` to
`ac:only-author-or-staff-can-edit`. Create is unaffected (still member-only,
via `RequireCentreMember` alone). "Staff" is **not** a cc-local concept: it
reuses `facade4invitus.AuthorityConferringSpaceMemberRoles`
(`sneat-core-modules/invitus/facade4invitus/grantable_member_role.go:52` —
owner/admin/creator/contributor) via that package's own
`HasSpaceManagementAuthority(roles []string) bool` predicate, the same table
and predicate the fleet already uses wherever a caller must hold authority
over a Space (e.g. `contactus/backend`'s `canManageMembership`) — no second,
competing role list.

The caller's roles are resolved by extending Task 3's `RequireCentreMember`
guard: it now returns `(callerRoles []string, err error)` instead of just
`error`, reading them from the caller's OWN `dbo4userus.UserDbo.Spaces[spaceID].Roles`
(`UserSpaceBrief`) INSIDE the same `GetRecords`/`GetMulti` call it already
makes for the `ext/communitycentrum` module document — one more key in the
same batched read, not a second database round trip. A new unexported
`requireAuthorOrStaff(actorID, authorID string, callerRoles []string) error`
in `notice_write.go` enforces `actorID == authorID || HasSpaceManagementAuthority(callerRoles)`,
returning `facade.ErrForbidden` (403-shaped, distinct from
`RequireCentreMember`'s `facade.ErrUnauthorized`) on failure. `updateNotice`
calls it inside `store.UpdateNotice`'s mutate callback, AFTER `exists` is
confirmed and BEFORE any field is mutated, for every non-create mutation —
so a non-member is still refused by `RequireCentreMember`, before any notice
is ever read (guard order unchanged: membership, then existence, then
author-or-staff — no existence leak to a non-member), while a member who
fails only the author-or-staff check learns nothing was written, not
whether the notice exists (it already knows that; it is a member).

Consequence for the this task's dependency chain: `sneat-core-modules` is
bumped from `v0.65.13` to `v0.67.0` (the earliest release carrying
`AuthorityConferringSpaceMemberRoles`), pulling `sneat-go-core` to `v0.67.4`
and `sneat-ext-contracts/contactus` to `v0.12.4` along with it (Go's minimal
version selection); this rides the same first `sneat-go` pin-bump checkpoint
Task 6 already holds open, since `backend/v0.4.0` was not yet consumed there.

**Acceptance (mapping):** a `PUT` carrying a changed Title and a changed `PinnedUntil`
results in exactly **one** `UpdatedAt` value, not two, and if the write fails **neither**
field has changed — the notice is byte-identical to before the request.

**Acceptance:** a create carrying a spoofed `AuthorID`, `CreatedAt`, `UpdatedAt` and
`LastEditedBy` stores the caller's own id and the server's clock for all four; an edit
by the notice's own author OR by a caller holding centre-staff authority changes
Title/Body while leaving `AuthorID`/`CreatedAt` byte-identical **and** advancing
`UpdatedAt`/`LastEditedBy` to the editor; a centre member who is neither the author
nor staff is refused with `facade.ErrForbidden` and the stored notice is unchanged; a
pin can be set, extended and cleared back to `nil` on an already-published notice by
the author or staff, and refused the same way otherwise; archiving leaves the document
present with `Status: archived` plus the archiving member and time recorded, and
republishing restores it, again gated by the same author-or-staff rule.
**Tests:** `backend/facade4communitycentrum/notice_write_test.go` over
`sneatcoretesting.SetupMemoryDB(t)` — one test per AC above, including
`TestCreateNotice_IgnoresClientSuppliedProvenance` (all four fields),
`TestUpdateNoticeContent_KeepsAuthorAndCreatedAtButRecordsTheEditor` (editor now holds
a staff role, per the 2026-09-02 amendment),
`TestSetNoticeStatus_ArchiveIsReversibleAndNeverDeletes` (asserts the document still
exists after archiving, with the archive actor recorded), and
`TestUpdateNotice_ContentAndPinInOneRequestIsOneAtomicWrite` — one `UpdatedAt` for a
combined change, and a forced mid-write failure leaves the stored notice byte-identical.
The 2026-09-02 amendment adds
`TestUpdateNoticeContent_AuthorMayEditOwnNotice`,
`TestUpdateNoticeContent_NonAuthorPlainMemberIsForbidden`,
`TestUpdateNoticeContent_StaffMayEditAnothersNotice` (table-driven over every role in
`AuthorityConferringSpaceMemberRoles`, plus a plain `"member"` role proven insufficient),
`TestSetNoticePinnedUntil_NonAuthorPlainMemberIsForbidden`/`_StaffMayPinAnothersNotice`,
`TestSetNoticeStatus_NonAuthorPlainMemberIsForbiddenToArchive`/`_StaffMayArchiveAnothersNotice`,
`TestUpdateNoticeContentAndPin_NonAuthorPlainMemberIsForbidden` (the actual `PUT` entry
point), and `TestUpdateNoticeContent_NonMemberIsRefusedBeforeAnyNoticeRead` (proves the
no-existence-leak guard order); `centre_access_test.go` adds
`TestRequireCentreMember_ReturnsCallerRolesFromTheirUserSpaceBrief` and
`TestRequireCentreMember_MemberWithNoRoleBriefGetsNilCallerRoles`.

### Task 5: `api4communitycentrum` routes, and `Extension()` registers them

**Id:** task-5
**Verifies:** communitycentrum/notices#ac:anonymous-write-is-refused-before-membership-is-checked, communitycentrum/notices#ac:only-author-or-staff-can-edit
**Depends-On:** 4
**Status:** complete

New `backend/api4communitycentrum` package mirroring
`gametable/backend/gametableext/floor_plan_routes.go`:

- `POST /v0/communitycentrum/spaces/:spaceId/notices` — create
- `PUT  /v0/communitycentrum/spaces/:spaceId/notices/:noticeId` — content and pin
- `PUT  /v0/communitycentrum/spaces/:spaceId/notices/:noticeId/status` — publish/archive

**`PUT`, not `PATCH`, and that is load-bearing.** `SneatApiService` — the client Task 10
calls — exposes `post` (:47), `put` (:63), `get` (:76), `getAsAnonymous` (:92),
`postAsAnonymous` (:106) and `delete` (:113) and **has no `patch()`**
(`sneat-libs/libs/api-public/src/lib/sneat-api.service.ts`; a grep across
`libs/api-public/` and `libs/api/` for `patch`, excluding `dispatch`, returns nothing).
Specifying `PATCH` would leave Task 10 unable to call Task 5's own routes without a
cross-repo `sneat-libs` change — an `@sneat/api-public` npm publish plus a cc
`package.json` bump, an entire extra release rail this plan's release table does not
carry and would have to. `PUT` is also the fleet's existing precedent for a mutating
extension route (`floor_plan_routes.go:57-60` registers `MethodGet`/`MethodPut` on
`/v0/gametable/spaces/:spaceId/floor_plan`). Both `PUT` bodies are full replacements of
the mutable field set, which is what `PUT` means and what the facade methods already do.

Each route sits behind
`verify.Request(verify.AuthenticationRequired(true), verify.MinimumContentLength(verify.MinJSONRequestSize), verify.MaximumContentLength(maxNoticeRequestBytes))`.

**Size the cap in bytes, not characters.** The platform default is
`verify.DefaultMaxJSONRequestSize = 7 * KB` (`sneat-go-core/apicore/verify/constants.go:10`)
— far too small, because Task 1 caps in **runes**: 4,000 runes of CJK or emoji is up to
16,000 UTF-8 bytes, and up to ~24,000 after JSON `\uXXXX` escaping, plus a 140-rune
Title and the envelope. Picking "≈4KB" would have the **verifier** reject legitimate
multilingual content with a content-length error instead of `Validate()` rejecting it
with the cap message — quietly defeating
`AC:oversized-title-or-body-is-refused-before-the-round-trip` in the one case where it
matters. So `maxNoticeRequestBytes` is **at least 32KB** (gametable's own comparable
choice is `256 * 1024`, `floor_plan_routes.go:41`), with the byte math written in the
constant's comment.

`const4communitycentrum.Extension()` gains `extension.RegisterRoutes(registerRoutes)`.
Route errors go in a sibling `route_errors.go`, per the gametable layout.

**Amendment 2026-09-02 (founder decision): `returnNoticeError` distinguishes
two different 403s.** Task 4's `requireAuthorOrStaff` raises `facade.ErrForbidden`,
a sentinel distinct from `RequireCentreMember`'s `facade.ErrUnauthorized` --
both map to HTTP 403, but `returnNoticeError` (`notice_routes.go`) now carries
a SEPARATE `case errors.Is(err, facade.ErrForbidden)` branch with its own
client-facing message ("only the notice's author or centre staff may make
this change"), rather than falling into the not-a-member message. No route
path or method changed; this is a response-body/error-mapping change only.

**Acceptance:** an unauthenticated request is refused **by the verifier**, before the
handler body runs and before `dal4spaceus` is consulted at all; `Extension()`'s
registered route table contains exactly the three routes above — one `POST`, two `PUT`,
no `PATCH`, no read route; a maximal legitimate payload (4,000 CJK runes + a 140-rune
Title) passes the verifier and is then judged by `Validate()`, not by content length; a
centre member who is neither a notice's author nor centre staff gets a 403 whose body
names that reason specifically, distinct from the not-a-member 403.
**Tests:** `backend/api4communitycentrum/notice_routes_test.go` (anonymous request →
refused with no facade call, asserted via a spy; plus
`TestNoticeRoutes_MaximalMultibyteBodyIsNotRefusedByContentLength`) and
`backend/const4communitycentrum/module_test.go` extended with
`TestExtension_RegistersNoticeRoutesAndNoReadRoute` — the mirror of gametable's own
`TestRegisterRoutes_HasNoVenueSummaryRoute` — asserting the methods as well as the paths.
The 2026-09-02 amendment adds, in `notice_routes_member_test.go`:
`TestHandleUpdateNoticeContentAndPin_NonAuthorPlainMemberIsForbidden` (real route,
asserts the 403 body's `error.code`/`error.message` distinguish this from the
not-a-member case) and `TestHandleUpdateNoticeContentAndPin_StaffMayEditAnothersNotice`
(the success half, staff role seeded via a new `grantMemberRouteStaffRole` test helper).

### Task 6: Backend release → automated pin-bump (checkpoint dropped by founder decision)

**Id:** task-6
**Depends-On:** 5
**Status:** complete

No AC: this is release mechanics, and saying so is more honest than attaching one.

Merging PR #42 (Tasks 1–5, squash-merged `b5772dc351b44b60d544a4534b3c7bc116f1737f`) to
`main` made `backend-ci.yml` auto-tag **`backend/v0.4.0`** (2026-09-02, `feat` →
minor bump, `tag_prefix: backend/v`; prior tag was `v0.3.1`, not the `v0.2.0` this
section originally named — that baseline was already six tags stale at review time,
see the PR #42 re-review's SF-8/MB-2).

This section previously said the tag then **stops** at a **user-gated batched
checkpoint** before `sneat-go/go.mod`'s `github.com/sneat-co/communitycentrum/backend`
pin is bumped. That premise was found **false** during PR #42's adversarial review
(MB-2): `sneat-go`'s Renovate config (`.github/renovate.json` extending
`sneat-renovate-go` + `strongo/cicd`) groups every `github.com/sneat-co/**`-sourced
minor/patch bump into a `sneat-co dependencies` PR with `automerge: true`, and
`sneat-go/deploy-cloudrun.yml` auto-deploys Cloud Run on every green Go CI on `main` —
no human gate anywhere in that chain. The founder's resolution (2026-09-02): **the
Renovate automerge stays; the manual gate is dropped.** So the pin bump and the
Cloud Run deploy are expected to happen unattended, not to be raised at a batched
checkpoint. No `sneat-go` code change is needed either way: the extension is already
registered at `sneat_main.go:433` and `extension.RegisterRoutes` is generic.

**How the pin actually lands — and why it hasn't yet.** Polled
`gh pr list --repo sneat-co/sneat-go --search "author:app/renovate" --state all` every
2 minutes for 30 minutes after the tag landed; no `renovate/sneat-co-dependencies` PR
bumping `communitycentrum/backend` to `v0.4.0` appeared. This is not (only) the
`strongo/cicd` schedule (`minimumReleaseAge: "1 day"`, `schedule: ["* 0-3 * * 1"]`,
Monday 00:00–03:59 Europe/Dublin): `sneat-go`'s Renovate is currently **deadlocked** —
the `sneat-co dependencies` group runs in branch-automerge mode, which waits on status
checks that never run on a branch with no open PR, so it has not automerged anything
since 2026-08-18 (tracked on the Renovate dashboard, item #273). A separate lane is
fixing the preset (converting that group to raise a real PR instead of a bare
automerge branch) and forcing a re-run; the orchestrator has already ticked the
dashboard checkbox to convert the stuck `sneat-co dependencies` branch to a PR. No
manual pin bump was opened here, per the founder's instruction not to work around the
automated path while that fix lands.

**Acceptance:** the tag exists (`backend/v0.4.0` @ `b5772dc351b44b60d544a4534b3c7bc116f1737f`)
and its version is recorded above; then the `sneat-go` pin bump, its merge, and the
resulting Go CI + Cloud Run deploy on `sneat-go` `main`. The frontend tasks below must
be correct both before and after this lands.

**Evidence — the pin landed and production serves the routes (2026-09-02, verified
first-hand during communitycentrum#44's fix round 1, two independent ways):**

1. **The pin.** `sneat-co/sneat-go`'s `go.mod` on `main` now reads
   `github.com/sneat-co/communitycentrum/backend v0.5.0` (line 82, read via
   `gh api repos/sneat-co/sneat-go/contents/go.mod`) — past the `v0.4.0` this section
   was waiting on, and including cc#45's author-or-staff guard, which
   `backend-ci.yml` auto-tagged as `backend/v0.5.0`.
2. **The deploy.** `POST https://api.sneat.cloud/v0/communitycentrum/spaces/{id}/notices`
   answers **401 with a JSON error body** ("Firebase authentication token is required")
   — the route EXISTS and is asking for auth. For contrast, a genuinely unmounted path
   under the same prefix answers **404 `text/plain` "404 page not found"**. Both probes
   were unauthenticated, so neither could write anything; the 401/404 contrast is also
   exactly the discriminator Task 10's `'unavailable'`-vs-`'not-found'` classification
   rests on (MB-2), so this evidence does double duty.

So the write routes are live, and the honest-unavailable state is now the
rollback/regression path rather than the everyday one — which is why the frontend keeps
it, and keeps it cause-free.

### Task 7: Firestore preflight — no composite index, no rule change, declared == live

**Id:** task-7
**Verifies:** communitycentrum/notices#ac:no-new-firestore-rule-is-needed
**Depends-On:** —
**Status:** in_progress

The gate Task 8 sits behind, and the direct answer to both silent-failure findings.
Four checks at implementation time, no reading code written until they pass:

1. **No composite index is required**, because Q1/Q2 are single-equality-filter queries
   with no `orderBy` — recorded here so a later "just add an `orderBy`" change has to
   confront the gate rather than slip past it.
2. **No `fieldOverrides` entry disables single-field indexing** for a `status` field on
   a `notices`-shaped collection in `firebase/firestore.indexes.json` (checked at plan
   time: six overrides exist, all on `title`, none applicable). If one ever appears, Q1
   stops working silently in every member's browser and Task 8 must not ship.
3. **Declared rules == live rules.** No rule change is needed, but "the declared rule
   grants this" is only useful if the declared rule is the deployed one. Re-dispatch the
   read-only `firestore-rules-drift.yml` against `sneat-eur3-1`, record the run id, and
   require a clean result before Task 8 merges. **Baseline: run `33643064238`,
   `workflow_dispatch`, conclusion `success`, 2026-09-02T14:35:49Z** — so the WIF
   service account already holds `roles/firebaserules.viewer`, no 403 occurred, and the
   workflow's daily `schedule` trigger is live. This check is a re-confirmation at
   implementation time, not an unknown.
4. **The field the client filters on is the field the server writes.** The Go
   `firestore` tag values (Task 1) and the TS wire-name constant (Task 8) must match the
   wire-names table character-for-character. Diff the two lists as part of this
   preflight — this is the one cross-boundary property no single-language test can see,
   and getting it wrong empties the board in every member's browser with no error
   anywhere. It is cheap here and invisible in production.

**Acceptance:** all four checks recorded with evidence (the workflow run id for #3, the
two field lists for #4) in the plan board note. A failed #2, #3 or #4 blocks Task 8; it
does not get worked around.
**Tests:** checks #1–#3 are a CI/ops gate whose output is the evidence link; check #4 is
additionally pinned in code by Task 1's reflection test and Task 8's shared constant, so
it cannot silently regress after the preflight passes.
**Checkpoint:** #3 is founder-dispatched (`workflow_dispatch`), so it is raised at the
same checkpoint as Task 6 rather than run unilaterally.

**Evidence (recorded at Task 8/9/10 implementation time, 2026-09-02):**

1. **No composite index required.** `libs/.../services/notices.service.ts`'s
   `watchNoticesByStatus` passes exactly one `{field, '==', value}` filter and no
   `orderBy` to `ModuleSpaceItemService.watchModuleSpaceItems` — asserted directly on
   the constructed query args by `notices.service.spec.ts` (`'queries with exactly one
   equality filter ... and no orderBy'`), not by inspection. Confirmed against
   `sneat-firebase/firebase/firestore.indexes.json` (repo HEAD `18d8680`,
   2026-08-06): its 4 declared composite indexes are `happenings` (×3) and
   `qualificationStates` — none for `notices`, matching the "none declared, none
   needed" claim.
2. **No `fieldOverrides` disables single-field indexing on `status`.** Re-checked
   `firestore.indexes.json` at implementation time: 6 `fieldOverrides` entries exist,
   all on `title` (`happenings`, `teams`, `team_assets`, `team_contacts`,
   `team_members`, `users`) — none on `status`, none on any `notices`-shaped
   collection. Unchanged from the plan-time count.
3. **Declared rules == live rules — STALE, re-dispatch owed at the checkpoint. This is
   why this task reads `in_progress`, not `complete`.** The plan's recorded baseline
   (run `33643064238`, 2026-09-02T14:35:49Z) predates a rules change that landed on
   `sneat-firebase` `main` the same day: `cc00ddb` (2026-09-02T17:04:11+01:00,
   "fix(firestore-rules): deny existence probing"), whose own commit message states
   **"NOT DEPLOYED... merging this makes the file drift from live until a human
   dispatches it"** — i.e. `sneat-firebase` `main` is, right now, in a disclosed
   declared-vs-live drift, independent of and predating this PR. One of this task's
   four defining checks therefore is not current, and a task with a defining check
   admittedly not current is not complete — which is why this task, alone among the
   frontend tasks, is not. (Corrected in review round 1 on communitycentrum#44, SF-3:
   this evidence note was accurate and this task's Status contradicted it. The line
   originally pointed at Task 6 as the precedent for reading `planning`; Task 6 has
   since landed and reads `complete`, so that cross-reference was stale from the very
   commit that fixed plan truth — review round 2, N-3.)

   This is **not a notices-specific problem**, and the conclusion — safe to ship the
   read path against the live rules — still holds; the earlier *reasoning* for it was
   inaccurate and is corrected here (also SF-3, verified independently by the reviewer
   against both rule versions):

   - **Live** (`cc00ddb^`, deployed):
     `match /spaces/{space}/{document=**} { allow list, read: if isSpaceItemGrantedToUser(database, space); }`
   - **Declared** (`cc00ddb`, not deployed):
     `match /spaces/{space}/{document=**} { allow list, read: if isUserListedOnDoc() || isSpaceMember(database, space); }`

   So the live rules contain no `isSpaceMember()` at all (the earlier note claimed that
   grant was "unchanged before and after" — it is not the same predicate), and they
   additionally carry the `resource == null` existence-oracle clause `cc00ddb` removes.
   What actually makes Q1/Q2 safe under BOTH versions is narrower and checkable: a space
   member's `list` on `/spaces/{id}/ext/communitycentrum/notices` is granted either way,
   a non-member's is denied either way, and the notices read path only ever issues a
   `list` — it never `get`s a document by id, which is the only path the `resource ==
   null` oracle affected. Check #3 still cannot be re-stamped clean from the stale
   baseline: `firestore-rules-drift.yml` needs a fresh `workflow_dispatch` against the
   current commit, and per this task's own Checkpoint note that dispatch is
   founder-gated — it was to be raised alongside Task 6's pin-bump, which has since
   landed on its own (see Task 6's evidence), so this dispatch is now the ONE item this
   task is still waiting on.
4. **Wire-name diff.** Go side (`backend/models4communitycentrum/notice.go`'s
   `NoticeField*` constants, merged `b5772dc` / `backend/v0.4.0`): `title`, `body`,
   `authorID`, `createdAt`, `updatedAt`, `lastEditedBy`, `pinnedUntil`, `status`. TS
   side (`libs/extensions/communitycentrum/runtime/src/lib/services/notice.ts`'s
   `NOTICE_FIELD_*` constants): the identical eight values, character-for-character.
   Diffed by hand at implementation time — and now pinned by a guard that actually
   crosses the language boundary.

   **Corrected in review round 1 on communitycentrum#44 (SF-1).** The first version of
   this note claimed `notice.spec.ts` plus `notice_test.go` meant "the two can no
   longer silently drift apart". They did not: `notice_test.go` compares Go struct tags
   against **Go constants**, and `notice.spec.ts` compared TS constants against string
   literals **hard-coded in that same TS file**. Neither read the other language's
   source, so a coherent Go-side rename (constant, `firestore` tag and `json` tag moved
   together — the ordinary way a rename happens) passed every test in both languages
   while emptying the board in every member's browser, with no error anywhere. The
   claim was false as written.

   The guard that makes it true is a golden file:
   `backend/models4communitycentrum/testdata/notice-wire-fields.json` is generated from
   `NoticeDbo`'s **reflected** `firestore` tags and asserted on every backend test run
   by `TestNoticeWireFieldsMatchGoldenFile`
   (`notice_wire_fields_golden_test.go`; refresh with `UPDATE_GOLDEN=1 go test
   ./models4communitycentrum/...`), while `notice.spec.ts` reads that SAME file and
   asserts its `NOTICE_FIELD_*` constants equal it. Editing only the Go tag fails the
   Go test; editing only the golden file also fails the Go test; refreshing the golden
   file to match a Go rename fails the **TS** test until the TS constants move too — in
   the same change, not silently in production. Demonstrated non-vacuously in that
   review round by performing exactly such a rename and observing each of those three
   failures in turn.

### Task 8: Client notices read — a single equality filter and an in-memory sort

**Id:** task-8
**Verifies:** communitycentrum/notices#ac:notice-list-is-fetch-and-sort-not-a-compound-query, communitycentrum/notices#ac:pinned-notice-sorts-first-until-it-elapses, communitycentrum/notices#ac:archiving-hides-but-does-not-delete
**Depends-On:** 7
**Status:** complete

New `libs/extensions/communitycentrum/runtime/src/lib/services/notices.service.ts`
reading `spaces/{spaceID}/ext/communitycentrum/notices` through the platform's
`SneatFirestoreService`/space-item collection-ref primitives (which build exactly that
subcollection path — `space-item.service.ts:208-225`), with **exactly one**
`where(NOTICE_FIELD_STATUS, '==', …)` constraint and **no** `orderBy` passed — the API
accepts `orderBy`; this call site must not use it. The field literal comes from a
single exported constant (`NOTICE_FIELD_STATUS = 'status'`, alongside
`NOTICE_STATUS_PUBLISHED`/`NOTICE_STATUS_ARCHIVED`) that the service, the board and the
tests all import — never retyped, so it cannot drift from Task 1's `firestore` tag.
A pure, framework-free `sortNotices(notices, now)` helper does
pin-first-then-reverse-chronological ordering in memory (the `calendar-grouping.ts`
precedent: pure so it is unit-testable without Angular or Firestore).

This task also owns the **client half** of `AC:archiving-hides-but-does-not-delete`:
Task 4 proves the archived document survives on the server, and the `status == published`
filter here is what makes it disappear from the default board render. Splitting the AC
across the two tasks that actually implement its two halves is deliberate — Task 4 alone
could not verify it.

**Acceptance:** the composed Firestore query carries one filter and zero order-by
constraints, asserted on the constructed query args rather than by inspection, and its
field literal is the shared constant; a notice with `PinnedUntil` one hour ahead sorts
first, and the **same input** evaluated with a `now` past that instant sorts it back
into plain reverse-chronological position with no write; an archived notice is absent
from the default board list while remaining fetchable by the explicit archived query.
**Tests:** `notices.service.spec.ts` (query-shape assertion — the regression guard for
the whole merge-blocking finding — plus
`TestDefaultListExcludesArchived`-equivalent for the render-exclusion half of the AC)
and `notice-sort.spec.ts` (pure sort, including the pin-elapses case and a stable
tie-break so two same-second notices order deterministically).

**Shipped as:** `libs/extensions/communitycentrum/runtime/src/lib/services/notice.ts`
(the shared wire-name constants, `INoticeDbo`/`INoticeListItem`, `runeLength` —
see Task 7 evidence #4) + `notices.service.ts` (`NoticesService extends
ModuleSpaceItemService`, `watchPublishedNotices`/`watchArchivedNotices`, exactly one
filter, no `orderBy`) + `pages/activities/notice-sort.ts` (`sortNotices`, pure).
Tests: `notice.spec.ts`, `notices.service.spec.ts` (9 cases), `notice-sort.spec.ts`
(6 cases, including the pin-elapses before/after pair and the same-second tie-break).

### Task 9: The notice board on the Activities section, rendered as plain text

**Id:** task-9
**Verifies:** communitycentrum/notices#ac:body-renders-as-text-never-as-markup
**Depends-On:** 8
**Status:** complete

Render the board inside the **existing Activities section**, below the ToGethered
timetable — not as an eighth nav item, because the umbrella Feature's
`REQ:seven-item-scaffold` fixes the nav at seven and an eighth would need that Feature
amended (the Source Feature leaves nav placement open; this plan takes the option that
needs no amendment). Titles and bodies bind through Angular interpolation only —
**no `innerHTML`, no `[innerHTML]`, no sanitizer bypass, no Markdown pipe** — with
`white-space: pre-wrap` for line breaks. Copy for all four locales
(`en`/`de`/`fr`/`pl`), which the copy type-checker enforces.

**Acceptance:** a notice whose Body contains `<script>alert(1)</script>` and `**bold**`
renders those characters literally, executes nothing, and applies no formatting; the
board renders with all four locale bundles.
**Tests:** `notices-board.component.spec.ts` — the XSS payload case asserted on the
rendered text content **and** on the absence of a `<script>` element in the component
DOM; a lint-level or unit assertion that the template contains no `innerHTML` binding;
`copy.spec.ts` extended for the new keys in every locale.

**Shipped as:** `pages/activities/notices-board.component.ts`, composed into the
existing `activities-page.component.ts` (now `extends SpaceBaseComponent` to supply
`$spaceID()` to the board) as its OWN `<ion-card>`, a sibling below the ToGethered
placeholder card. (**Corrected in review round 1 on communitycentrum#44, SF-5:** the
board was first rendered INSIDE the ToGethered card — the one carrying a "Coming soon"
badge and a note calling the section "a roadmap placeholder" — so the one thing that
actually works shipped under a label saying it does not exist yet. Same fix removes the
Ionic oddity of an `<ion-list>` sitting directly inside `<ion-card>` rather than
`<ion-card-content>`.) Also from that round, **SF-6**: the "Post a notice" entry point
is hidden for a signed-out visitor — `/space/:spaceType/:spaceID` has no auth guard, so
anyone can reach this page, and the server's `verify.AuthenticationRequired(true)` can
only refuse their Save — and, from round 2 (N-2), replaced by a "Sign in to post a
notice" link into the app's own `/login` via `@sneat/auth-core`'s `loginRedirectPath`
(the same helper `sneatAuthGuard` uses, so the `/login#<path>` return-here convention is
reused, not re-derived). Hiding the button was honest but left a visitor arriving from
search with no way in, on the one page anonymous visitors can reach; this is the
ecosystem-funnel default, and the founder can overrule it; and **SF-4**: the archived-notices watch (and the contact-briefs
watch MB-1 adds) start only when actually needed, instead of doubling live Firestore
listeners and permission-denied `logError` (Sentry feedback-dialog) calls on every
visit, signed-out ones included. `notices-board.component.ts`'s template binds title/body
through interpolation only — no `innerHTML`, no sanitizer bypass, no Markdown pipe —
confirmed by `notices-board.component.spec.ts`'s XSS-payload case (a body containing
`<script>alert(1)</script>` and `**bold**`), asserted on `textContent` **and** on
`host.querySelector('script')`/`'strong'`/`'b'` all being `null`. Copy: `notices.heading`
("Notice board") is a static label rendered unconditionally — see Task 11. All four
locales (`en`/`de`/`fr`/`pl`) extended; `copy.spec.ts`'s existing shape-diff test covers
the new keys automatically (no changes needed to that test itself).
**Founder decision, mid-implementation (2026-09-02):** edit/pin/archive/restore
affordances are gated to the notice's author or centre staff — see Task 10's note and
`notice-permissions.ts`. This did not change Task 9's own scope (plain-text rendering);
it changed which action buttons a given viewer sees next to each notice.

### Task 10: Composer, edit/pin/archive, and the honest-unavailable state

**Id:** task-10
**Verifies:** communitycentrum/notices#ac:unmounted-route-shows-honest-state, communitycentrum/notices#ac:existing-notices-still-read-while-write-route-is-unmounted, communitycentrum/notices#ac:oversized-title-or-body-is-refused-before-the-round-trip
**Depends-On:** 9
**Status:** complete

The write surface: post, edit Title/Body, set/extend/clear a pin, archive and restore —
each calling the **real** Task 5 routes on the deployed backend through `SneatApiService`.
Client-side caps (140 / 4,000) block save with a message naming the limit, so the author
is told before the round trip; the server enforces them independently (Task 1/4).
When the write call fails — which it will until Task 6's checkpoint lands, and which the
browser reports as an opaque `status === 0` `TypeError` because of the sneat-go
404-no-CORS defect — the UI shows the `unavailable()` state modelled on
`gametable/web/src/views/floor-plan-editor.ts`: **state the consequence, name no cause**
("Posting a notice isn't available for this centre yet"). Nothing is mocked, nothing is
persisted locally and replayed as if saved. The read path is wired **independently** of
the write path, following the calendar page's two-independent-failures precedent.

**Acceptance:** with the write route unmounted, existing notices still render normally
and only the post/edit actions show the unavailable state; the unavailable message names
no cause; no notice is ever written to `localStorage`/in-memory and shown as saved; an
over-cap Title or Body is blocked client-side with the limit named.
**Tests:** `notice-composer.component.spec.ts` — a failing write shows the unavailable
state and no optimistic row; a successful write does not; caps blocked with the limit in
the message; and a test asserting the board list still renders while the composer is
unavailable.

**Shipped as:** `services/notice-write.service.ts` (`NoticeWriteService`,
`createNotice`/`updateNoticeContentAndPin`/`setNoticeStatus` over
`SneatApiService.post`/`put`, never `patch`) + `pages/activities/notice-composer.component.ts`
(create/edit form, client-side caps, the honest-unavailable note) +
`notices-board.component.ts` (post/edit/archive/restore wiring, the board list read
independently of any write outcome). `NoticeWriteResult` is a plain discriminated
union (`'ok' | 'unavailable' | 'not-found' | 'network-error' | 'forbidden' | 'error'`).

**Corrected in review round 1 on communitycentrum#44 (MB-2).** The first version
classified `status === 0 || status === 404` as `'unavailable'`, reasoned entirely from
`docs/defects/sneat-go-notfound-cors.md`, and was never checked against a live server.
sneat-go PR #1037 merged and deployed to production (`4c033d9d`, 2026-09-02T16:56:30Z)
**before** that code shipped, which moved both premises it rested on, and the reviewer
proved it by probing `api.sneat.cloud` read-only:

- `status === 0` no longer means "route not mounted" (the preflight succeeds now and the
  request returns a readable 404). It means the CALLER's connection failed — so telling
  someone on a dropping mobile signal that "notices aren't available at this centre yet"
  is a false statement about the centre, permanent-sounding, and would have them report
  the feature as broken.
- `404` is ALSO what the mounted route answers for a real missing notice
  (`notice_routes.go`'s `writeRouteError(..., "not_found", "no such notice")`), e.g.
  archiving a notice another staff member archived a second earlier.

The two 404s are distinguished structurally, never by status alone: the router's
unmounted-route handler (`pkg/sneatgaeapp/http_routing.go`'s `notFoundHandler`) returns
`text/plain` `"404 page not found"`, so `HttpErrorResponse.error` is a raw string, while
every `writeRouteError` body is JSON `{"error":{"code","message"}}`, so `.error` is an
object. Hence: 404 + no structured body → `'unavailable'` (cause-free copy, unchanged);
404 + structured body → `'not-found'` ("This notice no longer exists.", four locales);
`status === 0` → `'network-error'` ("Couldn't reach the server. Please try again.", four
locales) — retryable, still naming no cause, and no longer blaming the centre for the
visitor's own connection.

**Round 2, N-1:** a 5xx was briefly folded into `'network-error'` too. It is not: the
server WAS reached — it answered — so "couldn't reach the server" is a false statement
about a cause, the same species MB-2 was about, just milder. A 5xx falls through to
`'error'`, which shows the server's own safe message when it sent one
(`returnNoticeError`'s already-generic text) and the cause-free "The request could not be
completed." when it did not.

Tests: `notice-write.service.spec.ts` (19 cases: ok/unavailable/not-found/network-error/
forbidden/error across the three write calls, the three 404-vs-status-0 shapes built as
REAL `HttpErrorResponse` objects matching the live probe, plus the nested
`{error:{code,message}}` response-body parsing) and `notice-composer.component.spec.ts`
(15 cases: create/edit, both caps, unavailable, not-found, network-error, forbidden,
server error, the pin round-trip (SF-7), and the no-optimistic-row / no-emit-on-failure
assertions).

**Founder decision, mid-implementation (2026-09-02): author-or-staff gate on
edit/pin/archive/restore.** After this task's write surface was built, the founder
ruled that editing content/pin and changing status are restricted to a notice's AUTHOR
or centre STAFF; ANY member may still create. The companion backend branch
(`notices-author-staff`, communitycentrum#45, merged `b24e3b3`, deployed as
`backend/v0.5.0`) adds the server-side 403; this PR adds the two things that were this
repo's to add:
- **UI-level gate** (`pages/activities/notice-permissions.ts`, `canManageNotice`/
  `isCentreStaff`): mirrors the SERVER's own authority table and reads it from the SAME
  record the server reads. The table is
  `facade4invitus.AuthorityConferringSpaceMemberRoles`
  (`sneat-core-modules/invitus/facade4invitus/grantable_member_role.go:52-57`):
  `owner`, `admin`, `creator`, `contributor`, exported here as
  `AUTHORITY_CONFERRING_ROLES` and pinned by a test naming that file. The source is the
  caller's own **contact brief** — `CONTACTUS_SPACE_SERVICE.watchContactBriefs(spaceID)`
  from `@sneat/extension-contactus-contract`, already used elsewhere in this library
  (`pages/contacts/contacts-page.component.ts:121`), matched on `brief.userID === uid`.
  `notices-board.component.ts` shows Edit/Archive/Restore only when
  `canManageNotice(notice.authorID, currentUserID, roles)` is true.

  **Corrected in review round 1 on communitycentrum#44 (MB-1).** The first version
  checked `roles.includes('staff') || roles.includes('creator')` against
  `SneatUserService.userState`'s `record.spaces[spaceID].roles`. Both halves were wrong.
  `staff` is not a contactus role at all — it belongs to `@sneat/auth-models`'
  `SpaceMemberTypeEnum` (member TYPE: `creator | member | pet | pupil | staff`), a
  different vocabulary — so the client and the server agreed on exactly ONE of five
  values: an owner, an admin and a contributor each saw NO Edit button on someone
  else's notice although the server would have allowed the write, while a `staff`-typed
  member saw the button and was refused with a 403 whose message calls them "centre
  staff". And `record.spaces[].roles` is a join-time, union-only mirror never corrected
  on promotion or demotion, which cc#45's own `RequireCentreMember` doc comment names as
  stale and deliberately avoids for the identical reason. Reading the live contact brief
  fixes both, and reuses a reader that was already three files away in this same library.
  Tests: `notice-permissions.spec.ts` (17 cases, incl. the four-role table pinned against
  `grantable_member_role.go:52-57` and the old `staff` value now refused) and seven
  gating cases in `notices-board.component.spec.ts` — author, each of the four authority
  roles, a `staff`-typed member refused, and a DEMOTION arriving on the live briefs
  stream removing the button with no reload.
- **Honest 403 handling** (`notice-write.service.ts`'s `toResult`): a 403 from
  `updateNoticeContentAndPin`/`setNoticeStatus` is classified `'forbidden'`, distinct
  from a generic `'error'` — the composer/board show a fixed, client-owned message
  ("Only the notice's author or centre staff can change it.", all four locales)
  rather than echoing text from a backend branch this client cannot read yet. No retry
  loop anywhere. `createNotice`'s 403 stays a plain `'error'` with the server's real
  text, since create has no author/staff gate — a 403 there can only be the
  pre-existing not-a-member/module-disabled refusal.
- This is a UI-level convenience only; the server (merged as cc#45, live from
  `backend/v0.5.0`) is the actual gate, and an incorrect client-side role snapshot can
  only mis-render a button, never let an unauthorized write through — the 403 handling
  above is what makes that failure mode honest regardless.

### Task 11: Prod-smoke route walk, then frontend merge → auto-deploy

**Id:** task-11
**Depends-On:** 10
**Status:** in_progress

No AC: this is the release gate for the frontend half.

**There is no notices route to add** — Task 9 deliberately adds none. The route that
must be walked is the Activities section that now hosts the board:
`/space/company/probe-centre-id/activities`, which `ROUTES`
(`apps/communitycentrum-app-e2e/src/prod-smoke.spec.ts:22-48`) does **not** contain
today — it has `/`, `/login`, the **five** `/register/*` (`start`, `sign-in`, `plan`,
`welcome`, `return` — `prod-smoke.spec.ts:25-29`), the space root, `/rooms`,
`/rooms/:roomID`, `/contacts`, `/calendar`, `/dashboard` and `/my`. So this is a **new**
entry in the walk, not an extension of an existing one.

**What the walk can and cannot prove.** It is **anonymous** — nothing signs in anywhere
in that file, its own comment says auth-gated pages redirect to `/login` and that this
is an expected path, and the probe space does not exist so reads 404/403. Therefore the
`CONTENT_ASSERTIONS` entry must be a **static label rendered before any data arrives**
(the calendar's is the literal `'Centre calendar'`), never notice content, never an
empty-state string that depends on a completed read — an assertion on rendered notices
could never pass. What the walk proves is that the production bundle mounts the new
component without an `NG0xxx`: the NG0201 duplicate-peer class that unit tests cannot
see, which is exactly the risk of adding a component that newly injects platform
Firestore services. What it does not and cannot prove is that reads or writes work —
reads need a real member session, writes need Task 6's checkpoint.

**Acceptance:** `/space/company/probe-centre-id/activities` is present in `ROUTES` with
a static-label `CONTENT_ASSERTIONS` entry; `lint · test · build` and `build prod · walk
routes` both green on the PR; merging triggers `deploy-landings.yml` and noticeboard.cc
serves the board. (The "posting honestly unavailable until Task 6's checkpoint" clause
this acceptance was written with is now moot: Task 6 landed first — `sneat-go` pins
`backend/v0.5.0` and production answers the write routes — so posting is live, and the
unavailable state is the rollback path. See Task 6's evidence.)

**Evidence.** `apps/communitycentrum-app-e2e/src/prod-smoke.spec.ts`'s `ROUTES` now
carries `/space/company/probe-centre-id/activities`, and `CONTENT_ASSERTIONS` maps it to
`'Notice board'` — the notice board's OWN static heading
(`i18n/copy/en.ts`'s `pages.activities.notices.heading`).

**Corrected in review round 1 on communitycentrum#44 (SF-2).** The first version
asserted `'Planned: ToGethered'`, the pre-existing ToGethered placeholder card's
subtitle — a label that rendered fine before this plan's frontend existed and would
still render if `NoticesBoardComponent` were deleted outright, so the assertion was
vacuous with respect to the thing Task 11 exists to smoke. `notices.heading` is the very
first line of `notices-board.component.ts`'s template, outside every `@if`, so it is
just as static and just as independent of the probe centre's (404/403) Firestore read —
it simply covers the new component instead of the old card. (The ToGethered card's own
TITLE remains unusable for this: it renders inline with a `comingSoon` `ion-badge` in
the SAME element, so an `exact: true` Playwright match on `'Community activities'` would
never resolve.)

**Status is `in_progress`, not `complete`:** the CI half of the AC was green on the
round-1 head (`build prod · walk routes` 2m12s, `lint · test · build` 3m18s, checked via
`gh pr checks` rather than inferred from a local run) and is re-run on this fix round's
head; the other half — merging triggers `deploy-landings.yml` and noticeboard.cc
actually serves the board — is a fact about a MERGE this PR deliberately has not
performed (held for adversarial review, then for this fix round's re-check). Neither
half is asserted here as more than it is.

### Task 12: Keep this board true as tasks ship

**Id:** task-12
**Depends-On:** —
**Status:** planning

A standing task, not a phase. As each task above lands, flip its `**Status:**` from
`planning` to `complete` **in the same PR that lands it**, and record under Task 6 the
actual `backend/vX.Y.Z` tag, the `sneat-go` pin value, and Task 7's drift-check run id.
When every task is complete, transition the plan and the Source Feature through the
documented CLI route (`specscore plan change-status` / `specscore feature change-status`),
never by hand-editing a Status line.

**Acceptance:** at any commit on `main`, this plan's board reflects what is actually
shipped — `specscore plan info notices-v1`'s rollup matches reality, and no task reads
`planning` after its code is merged. The adversarial review flagged board rot as a
pattern in this fleet; this task is the counter-measure.

## Money

**None.** This plan touches no pricing, billing, wallet or settlement surface: notices
are free content inside an already-subscribed centre, and the centre subscription lives
in a different Feature entirely (`centre-subscription`, planned in
[venue-booking-journey](venue-booking-journey.md)). No `paymentus`, no Stripe, no
credits, no ledger.

If any task here ever grows a pricing surface — a paid/promoted notice, a per-notice
charge, anything that reads or writes money — the fleet's **100% statement-coverage rule
for money code** applies to that code without exception, and it would need its own task
and its own coverage gate rather than riding along on this plan.

## Test plan

**Go (`backend/`)** — `gofmt -l . && go build ./... && go test ./... -cover` before every
commit, per `AGENTS.md`; CI is `backend-ci.yml` (strongo Standard Go CI: lint · test ·
build). All persistence tests run against a **real dalgo in-memory DB** obtained from
**`sneatcoretesting.SetupMemoryDB(t)`** (or `ContextWithMemoryDB` where a `*testing.T`
is not to hand) — never `dalgo2memory.New(...)` directly. Two reasons, both binding:
that helper is the fleet's single place naming Firestore as the emulated backend (its
own doc comment instructs call sites to use it rather than choosing a profile ad hoc),
and it returns a **context with the DB installed as the facade DB**, which is the only
way `dal4spaceus`' `facade.GetSneatDB(ctx)` can find it — a bare `dal.DB` would fail
before any membership logic ran. The store code under test is the same code that runs on
Firestore in production; nothing is a hand-rolled fake. **Hoisted-reads rule:** the
strict profile rejects a read issued after a write within one transaction
(`ErrReadAfterWriteInTransaction`), so every transactional read-modify-write (Task 2's
`UpdateNotice`, Task 4's edit paths) must perform all `tx.Get` calls before the first
`tx.Set`; this is asserted, not assumed.

**The one property no single-language test can see** is the wire name. Task 1's
reflection test pins the Go side, Task 8's shared constant pins the TS side, and Task 7
check #4 diffs them. Neither test alone would catch a `Status`-vs-`status` mismatch —
a Go round-trip through dalgo2memory stores Go values and passes whatever the tags say,
and a TS query-shape test asserts the client against its own constant.

**Angular (`libs/`)** — vitest unit specs alongside each new file
(`notices.service.spec.ts`, `notice-sort.spec.ts`, `notices-board.component.spec.ts`,
`notice-composer.component.spec.ts`), plus `copy.spec.ts` extended for the four locales;
CI is `frontend-ci.yml` (`lint test build`). The pure sort helper is deliberately
framework-free so its behaviour is provable without Angular or Firestore, following
`calendar-grouping.ts`.

**Production bundle** — `prod-smoke.yml`'s "build prod · walk routes" job builds the real
bundle, serves `dist/`, and walks every route in Chromium failing on any `NG0xxx`. Task
11 adds the notices route and a content assertion to it. This is the only gate that
catches the duplicate-peer NG0201 class.

**Not tested here** — Firestore security rules themselves (no rule change ships; Task 7
verifies declared-vs-live instead) and any anonymous/public read path (Not Doing in the
Feature).

## Deferred AC Coverage

None — all 14 of the Source Feature's Acceptance Criteria are covered by at least one
task above.

## Open Questions

- **A Feature edit is owed for `UpdatedAt`/`LastEditedBy`.**
  `REQ:edit-and-pin-existing-notice` states that "only
  `Title`/`Body`/`PinnedUntil`/`Status` are **ever** mutable after creation", and Task 1
  adds two more fields the *server* mutates. The plan is entitled to add them — the
  Feature's own Open Questions name `UpdatedAt` as a ratifiable, additive candidate, and
  Task 1 argues why v1 needs them rather than deferring — but the REQ's wording should be
  amended to distinguish **caller-mutable** (`Title`/`Body`/`PinnedUntil`/`Status`) from
  **server-mutable** (`UpdatedAt`/`LastEditedBy`), so the Feature and this plan do not
  read as contradicting each other. Amend when the Feature is next touched, alongside the
  stale Ops note below. Blocks nothing; the field set is additive either way.
- **The Feature's rules-deploy Ops note is now stale.** REQ:client-read-no-endpoint
  states no CI workflow in the fleet deploys `firestore.rules`; `sneat-firebase` commit
  `8ab8eb3` added a gated `deploy-firestore-rules.yml` and a read-only
  `firestore-rules-drift.yml` after the Feature was written. The requirement is
  unaffected (still zero rule changes) but the paragraph should be amended when the
  Feature is next touched. Blocks nothing; Task 7 already uses the new workflow.
- **Nav placement is settled *for this plan*, not for the product — and the alternative
  is cheap.** Task 9 folds the board into the existing Activities section because
  `REQ:seven-item-scaffold` fixes the nav at seven and `copy.spec.ts` actively asserts
  "covers all seven nav sections", so an eighth item breaks a real test, not just a REQ.
  But that is REQ-arithmetic, not a product judgement, and the founder should have the
  price: a dedicated `/notices` route plus an eighth nav item costs **one REQ and one AC
  in the umbrella Feature, one entry in `COMMUNITYCENTRUM_SECTIONS`, one route in
  `communitycentrum-routing.ts`, one copy key × four locales, and one updated
  `copy.spec.ts` assertion** — genuinely small. For a product called **NoticeBoard.cc**,
  burying the notice board two levels under "Activities" is worth deciding deliberately
  rather than inheriting from a count. Would reopen Task 9.
- **`Status` vocabulary** — `published`/`archived` only, per the Feature. If a
  `draft`/`pending-moderation` value is ever wanted, it changes Q1's filter value set
  but not its *shape*, so it would not reopen the index decision. Inherited from the
  Feature's own Open Questions; blocks nothing.
- **RESOLVED 2026-09-02.** Editing is narrowed, but not to author-only: the founder
  ruled that editing, pinning, and archiving an EXISTING notice requires the caller to
  be either the notice's author OR a holder of centre-staff authority
  (`facade4invitus.AuthorityConferringSpaceMemberRoles`) — see Task 4's 2026-09-02
  amendment above and the Feature's `ac:only-author-or-staff-can-edit`. This landed as
  a Task 4 change (`requireAuthorOrStaff`) plus a Task 3 signature extension
  (`RequireCentreMember` now also returns `callerRoles`); Task 10's UI affordance
  change (hide edit/pin/archive actions for a plain member on someone else's notice)
  remains open, tracked there rather than reopened here.
- **A Feature/plan edit is owed: the "four facade methods" are now three-plus-two-unused
  in the shipped v1 HTTP surface (review round, SF-5 on PR #42).** The Feature's
  Architecture section and this plan's Task 4 name exactly four `facade4communitycentrum`
  methods (`CreateNotice`, `UpdateNoticeContent`, `SetNoticePinnedUntil`,
  `SetNoticeStatus`). Task 5's combined `PUT .../notices/:noticeId` route needs ONE atomic
  transaction for content **and** pin together, and `noticeMutation`/`updateNotice` are
  unexported, so a route in a different package (`api4communitycentrum`) cannot reach them
  directly — the plan's own words ("the `PUT` handler passes a mutation carrying both") are
  not implementable as literally written. The shipped fix is a fifth, disclosed thin
  wrapper, `UpdateNoticeContentAndPin`, which is the **only** entry point the PUT route
  calls. `UpdateNoticeContent` and `SetNoticePinnedUntil` are consequently reachable only
  from tests today — they remain because they are what Task 4's own Tests section names
  directly (`TestUpdateNoticeContent_KeepsAuthorAndCreatedAtButRecordsTheEditor`, the pin
  set/extend/clear tests) to verify `ac:existing-notice-title-and-body-can-be-corrected`
  and `ac:pin-can-be-set-extended-or-cancelled-after-creation` at the facade layer directly,
  independent of which route(s) happen to call them, and because they are the natural
  future entry points if a dedicated content-only or pin-only route is ever added. This is
  recorded here rather than left implicit so a later reader does not delete two
  exported-but-uncalled methods as dead code, and so the Feature's Architecture section can
  be amended to say "three routes, five facade methods" the next time it is touched. Blocks
  nothing; the field set and the route table are both already correct and tested.

---
*This document follows the https://specscore.org/plan-specification*
