---
format: https://specscore.md/plan-specification
status: Draft
---
# Plan: Notices v1

**Status:** Draft
**Source Feature:** communitycentrum/notices
**Date:** 2026-09-02
**Owner:** alex
**Supersedes:** —
**Feature Approval:** the Source Feature left Draft for **Approved** on 2026-09-02 on
the strength of the adversarial review's re-review verdict of that date
(`review-w6-notices-spec.md`, "Re-review — 2026-09-02, commit `e40421e`": **APPROVE**,
all of MERGE-BLOCKING #1 and SHOULD-FIX #2–#5 and NIT #6 closed and independently
re-verified). No founder sign-off gate was applied and none was required — the
Feature's own Open Questions classify the remaining items as non-blocking.

## Summary

Implements the [notices](../features/communitycentrum/notices/README.md) Feature:
NoticeBoard.cc's own community notice board, backed by a **cc-owned**
`NoticeDbo{Title, Body, AuthorID, CreatedAt, PinnedUntil?, Status}` stored at
`/spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}` — the first record this
otherwise-compositional product owns outright.

Three subsystems, in this order:

1. **`communitycentrum/backend`** (Go, dalgo, ports-and-adapters) — the model and its
   caps, a `dal4communitycentrum` store keyed the way `eventius` keys its own `events`,
   a `RequireCentreMember` guard that is a copy of `facade4gametable.RequireVenueMember`
   in structure, four facade write methods, and an `api4communitycentrum` route package
   wired in through `const4communitycentrum.Extension()`. All business logic lives
   here — **`sneat-go` gets no cc logic**, only a `go.mod` pin bump. This repo's
   backend has no `dal4spaceus` dependency and no `api4*` package today; both are new.
2. **`sneat-firebase`** — a *preflight*, not a change: this Feature ships **zero**
   composite indexes and **zero** `firestore.rules` edits, and Task 7 exists to turn
   both of those claims into checked facts before any reading code ships, because the
   fleet has twice shipped a query whose index was declared-but-not-deployed.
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
| `libs/**`, `apps/**` → `main` | `frontend-ci.yml` (lint · test · build) and `prod-smoke.yml` (build prod · walk routes); merge **auto-deploys noticeboard.cc** | Nothing. This is why Task 10 must be honest before Task 11 merges. |
| `sneat-firebase` rules | Nothing — `deploy-firestore-rules.yml` is `workflow_dispatch` only, `dry_run: true` by default | **Founder-dispatched.** Any rules change, and the read-only `firestore-rules-drift.yml` verification in Task 7, are checkpoint items. |

`sneat-go` requires **no code change** for this Feature: `const4communitycentrum.Extension()`
is already registered at `sneat-go/pkg/sneatmain/sneat_main.go:433`, and
`extension.RegisterRoutes` is the generic mechanism ~15 other extensions already use —
so the routes arrive with the pin bump. sneat-go stays wiring-only.

## Firestore: queries, indexes and rules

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
  — the `Validate()`-on-the-model shape Task 1's caps follow.
- `backend/const4communitycentrum/module.go` — `Extension()` gains exactly one option,
  `extension.RegisterRoutes(registerRoutes)`, alongside the existing
  `RegisterKnownHosts`/`RegisterSpaceProfile`.

**Backend, cross-repo patterns copied (not imported)**
- `gametable/backend/facade4gametable/venue_access.go` — `requireSignedInUser`,
  `checkSpaceID` (guards a `coretypes.NewSpaceKey` **panic** on a malformed
  client-supplied id), and `RequireVenueMember`'s authorize-only
  `dal4spaceus.RunModuleSpaceWorkerWithUserCtx` transaction. Task 3 is this file with
  the venue nouns replaced; its comments about `dal4spaceus` skipping an *empty* userID
  are the same load-bearing facts here.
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
**Status:** planning

Add `backend/models4communitycentrum/notice.go`: `NoticeDbo{Title, Body, AuthorID string;
CreatedAt time.Time; PinnedUntil *time.Time; Status NoticeStatus}` with
`NoticeStatusPublished`/`NoticeStatusArchived`, and `Validate()` enforcing Title ≤ 140
and Body ≤ 4,000 runes plus a known `Status` — following `RoomAssetSpec.Validate()`'s
shape in the same package.

**Acceptance:** the type compiles with **no import of `models4togd` or any ToGethered
symbol** anywhere in the module; `Validate()` refuses an over-cap Title and an over-cap
Body independently and accepts both at exactly the limit.
**Tests:** `backend/models4communitycentrum/notice_test.go` — table-driven cap and
status-vocabulary cases, including the multi-byte boundary (cap counts runes, not bytes);
plus a module-wide `grep`-style assertion in `notice_test.go` that the package's imports
contain no `togd` path.

### Task 2: `dal4communitycentrum` notice store on the space-module key path

**Id:** task-2
**Verifies:** communitycentrum/notices#ac:notice-has-no-togethered-dependency
**Depends-On:** 1
**Status:** planning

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
in-memory DB (`dalgo2memory.New(dalgo2memory.FirestoreProfile())`, as
`eventius/backend/cmd/eventiusd/main.go` builds it). **Hoisted-reads rule:** dalgo2memory
rejects a read *after* a write inside the same transaction, so every `tx.Get` in a
transaction must be hoisted above the first `tx.Set` — Task 2's `UpdateNotice` is the
one place that structurally matters and the test asserts the read-modify-write ordering
directly.

### Task 3: `RequireCentreMember` — the two-phase membership guard

**Id:** task-3
**Verifies:** communitycentrum/notices#ac:only-a-member-can-post
**Depends-On:** —
**Status:** planning

New `backend/facade4communitycentrum/centre_access.go`, structurally a copy of
`gametable/backend/facade4gametable/venue_access.go`: `requireSignedInUser` (because
`dal4spaceus` skips its membership compare for an **empty** userID rather than refusing
it), `checkSpaceID` (because `coretypes.NewSpaceKey` **panics** on a malformed id that
arrives straight from a URL path), and `RequireCentreMember` calling
`dal4spaceus.RunModuleSpaceWorkerWithUserCtx` with
`moduleID = coretypes.ExtID(const4communitycentrum.ExtensionID)`, marking nothing
changed. This is **phase 1 only**: it authorizes and writes nothing; the notice write is
a separate transaction in Task 4. `NoticeDbo` is never put in the `SpaceModuleEntry`
slot — that document is one-per-`(space, moduleID)` and is not a notice. Adds this
repo's first `sneat-core-modules/spaceus/dal4spaceus` dependency.

**Acceptance:** a signed-in non-member is refused with a `facade.ErrUnauthorized`-shaped
error; an empty userID is refused by `requireSignedInUser` before `dal4spaceus` is
reached; a malformed spaceID returns a bad-request error and does **not** panic.
**Tests:** `backend/facade4communitycentrum/centre_access_test.go` over dalgo2memory —
member / non-member / empty-user / malformed-id cases, plus an explicit
`TestRequireCentreMember_WritesNothing` asserting the space-module document is unchanged
after a successful authorization.

### Task 4: Four facade write methods with server-authoritative provenance

**Id:** task-4
**Verifies:** communitycentrum/notices#ac:author-and-created-at-are-server-set, communitycentrum/notices#ac:existing-notice-title-and-body-can-be-corrected, communitycentrum/notices#ac:pin-can-be-set-extended-or-cancelled-after-creation, communitycentrum/notices#ac:archiving-hides-but-does-not-delete
**Depends-On:** 2, 3
**Status:** planning

Add `CreateNotice`, `UpdateNoticeContent` (Title/Body), `SetNoticePinnedUntil`
(set / extend / clear) and `SetNoticeStatus` (publish ↔ archive) to
`facade4communitycentrum`. Each calls `RequireCentreMember` first, then the Task 2
store. `AuthorID` and `CreatedAt` come from the request context and the server clock and
**overwrite whatever the payload contained**; `Validate()` runs server-side on every
write, edits included. Only `Title`/`Body`/`PinnedUntil`/`Status` are ever mutable.

**Acceptance:** a create carrying a spoofed `AuthorID` and `CreatedAt` stores the
caller's own id and the server's clock; an edit changes Title/Body while leaving
`AuthorID`/`CreatedAt` byte-identical; a pin can be set, extended and cleared back to
`nil` on an already-published notice; archiving leaves the document present with
`Status: archived` and republishing restores it.
**Tests:** `backend/facade4communitycentrum/notice_write_test.go` — one test per AC
above, including `TestCreateNotice_IgnoresClientSuppliedAuthorAndCreatedAt` and
`TestSetNoticeStatus_ArchiveIsReversibleAndNeverDeletes` (asserts the document still
exists after archiving).

### Task 5: `api4communitycentrum` routes, and `Extension()` registers them

**Id:** task-5
**Verifies:** communitycentrum/notices#ac:anonymous-write-is-refused-before-membership-is-checked
**Depends-On:** 4
**Status:** planning

New `backend/api4communitycentrum` package mirroring
`gametable/backend/gametableext/floor_plan_routes.go`: `POST /v0/communitycentrum/spaces/:spaceId/notices`,
`PATCH …/notices/:noticeId` (content and pin) and `PATCH …/notices/:noticeId/status`,
each behind `verify.Request(verify.AuthenticationRequired(true), verify.MinimumContentLength(…), verify.MaximumContentLength(…))`
with a body cap sized for a 4,000-character Body (the platform default
`verify.DefaultMaxJSONRequestSize` is 7KB — state the chosen constant and why, as
gametable does). `const4communitycentrum.Extension()` gains
`extension.RegisterRoutes(registerRoutes)`. Route errors go in a sibling
`route_errors.go`, per the gametable layout.

**Acceptance:** an unauthenticated request is refused **by the verifier**, before the
handler body runs and before `dal4spaceus` is consulted at all; `Extension()`'s
registered route table contains exactly the three routes and no read route.
**Tests:** `backend/api4communitycentrum/notice_routes_test.go` (anonymous request →
refused with no facade call, asserted via a spy) and
`backend/const4communitycentrum/module_test.go` extended with
`TestExtension_RegistersNoticeRoutesAndNoReadRoute` — the mirror of gametable's own
`TestRegisterRoutes_HasNoVenueSummaryRoute`.

### Task 6: Backend release → HELD pin-bump checkpoint

**Id:** task-6
**Depends-On:** 5
**Status:** planning

No AC: this is release mechanics, and saying so is more honest than attaching one.
Merging Tasks 1–5 to `main` makes `backend-ci.yml` auto-tag `backend/vX.Y.Z`. That tag
then **stops**. Bumping `sneat-go/go.mod`'s `github.com/sneat-co/communitycentrum/backend`
pin off `v0.2.0` and deploying `sneat-go` is a **user-gated batched checkpoint** — a
`sneat-go` merge auto-deploys production, so it is batched with the other pins waiting
at that checkpoint (see `docs/defects/sneat-go-notfound-cors.md`, where sneat-go PR
\#1037 is held for the same reason). No `sneat-go` code change is needed: the extension
is already registered at `sneat_main.go:433` and `extension.RegisterRoutes` is generic.

**Acceptance:** the tag exists and its version is recorded in this plan's board note;
the pin bump is *raised* at the checkpoint and not merged by this stream. The frontend
tasks below must be correct both before and after this lands.

### Task 7: Firestore preflight — no composite index, no rule change, declared == live

**Id:** task-7
**Verifies:** communitycentrum/notices#ac:no-new-firestore-rule-is-needed
**Depends-On:** —
**Status:** planning

The gate Task 8 sits behind, and the direct answer to the review's merge-blocking
finding. Three checks against `sneat-co/sneat-firebase` at implementation time, no code
written until they pass:

1. **No composite index is required**, because Q1/Q2 are single-equality-filter queries
   with no `orderBy` — recorded here so a later "just add an `orderBy`" change has to
   confront the gate rather than slip past it.
2. **No `fieldOverrides` entry disables single-field indexing** for a `status` field on
   a `notices`-shaped collection in `firebase/firestore.indexes.json` (checked at plan
   time: six overrides exist, all on `title`, none applicable). If one ever appears, Q1
   stops working silently in every member's browser and Task 8 must not ship.
3. **Declared rules == live rules.** No rule change is needed, but "the declared rule
   grants this" is only useful if the declared rule is the deployed one. Dispatch the
   read-only `firestore-rules-drift.yml` against `sneat-eur3-1` and require a clean
   result before Task 8 merges. Note its own header: the run needs
   `roles/firebaserules.viewer` on the WIF service account, and a 403 means the grant is
   missing — a config fix, not a passing check.

**Acceptance:** all three checks recorded with evidence (the workflow run id for #3) in
the plan board note. A failed #2 or #3 blocks Task 8; it does not get worked around.
**Tests:** none in code — this is a CI/ops gate. Its output is the evidence link.
**Checkpoint:** #3 is founder-dispatched (`workflow_dispatch`), so it is raised at the
same checkpoint as Task 6 rather than run unilaterally.

### Task 8: Client notices read — a single equality filter and an in-memory sort

**Id:** task-8
**Verifies:** communitycentrum/notices#ac:notice-list-is-fetch-and-sort-not-a-compound-query, communitycentrum/notices#ac:pinned-notice-sorts-first-until-it-elapses
**Depends-On:** 7
**Status:** planning

New `libs/extensions/communitycentrum/runtime/src/lib/services/notices.service.ts`
reading `spaces/{spaceID}/ext/communitycentrum/notices` through the platform's
`SneatFirestoreService`/space-item collection-ref primitives, with **exactly one**
`where('status','==',…)` constraint and **no** `orderBy` passed — the API accepts
`orderBy`; this call site must not use it. A pure, framework-free
`sortNotices(notices, now)` helper does pin-first-then-reverse-chronological ordering in
memory (the `calendar-grouping.ts` precedent: pure so it is unit-testable without
Angular or Firestore).

**Acceptance:** the composed Firestore query carries one filter and zero order-by
constraints, asserted on the constructed query args rather than by inspection; a notice
with `PinnedUntil` one hour ahead sorts first, and the **same input** evaluated with a
`now` past that instant sorts it back into plain reverse-chronological position with no
write.
**Tests:** `notices.service.spec.ts` (query-shape assertion — the regression guard for
the whole merge-blocking finding) and `notice-sort.spec.ts` (pure sort, including the
pin-elapses case and a stable tie-break so two same-second notices order
deterministically).

### Task 9: The notice board on the Activities section, rendered as plain text

**Id:** task-9
**Verifies:** communitycentrum/notices#ac:body-renders-as-text-never-as-markup
**Depends-On:** 8
**Status:** planning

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

### Task 10: Composer, edit/pin/archive, and the honest-unavailable state

**Id:** task-10
**Verifies:** communitycentrum/notices#ac:unmounted-route-shows-honest-state, communitycentrum/notices#ac:existing-notices-still-read-while-write-route-is-unmounted, communitycentrum/notices#ac:oversized-title-or-body-is-refused-before-the-round-trip
**Depends-On:** 9
**Status:** planning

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

### Task 11: Prod-smoke route walk, then frontend merge → auto-deploy

**Id:** task-11
**Depends-On:** 10
**Status:** planning

No AC: this is the release gate for the frontend half. Add the notices surface to
`apps/communitycentrum-app-e2e/src/prod-smoke.spec.ts` — the route in `ROUTES` and an
unconditional string in `CONTENT_ASSERTIONS`, as the calendar and dashboard routes
already do — so `prod-smoke.yml` ("build prod · walk routes") proves the real production
bundle renders it with no `NG0xxx`. This guards the NG0201 duplicate-peer class that
unit tests cannot see, which is precisely the risk of adding a component that newly
injects platform Firestore services.

**Acceptance:** `lint · test · build` and `build prod · walk routes` both green on the
PR; merging auto-deploys noticeboard.cc with the board live and posting honestly
unavailable until Task 6's checkpoint.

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
build). All persistence tests run against a **real dalgo in-memory DB**,
`dalgo2memory.New(dalgo2memory.FirestoreProfile())` — the same store code that runs on
Firestore in production, never a hand-rolled fake. **Hoisted-reads rule:** dalgo2memory
rejects a read issued after a write within one transaction, so every transactional
read-modify-write (Task 2's `UpdateNotice`, Task 4's edit paths) must perform all
`tx.Get` calls before the first `tx.Set`; this is asserted, not assumed.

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

- **The Feature's rules-deploy Ops note is now stale.** REQ:client-read-no-endpoint
  states no CI workflow in the fleet deploys `firestore.rules`; `sneat-firebase` commit
  `8ab8eb3` added a gated `deploy-firestore-rules.yml` and a read-only
  `firestore-rules-drift.yml` after the Feature was written. The requirement is
  unaffected (still zero rule changes) but the paragraph should be amended when the
  Feature is next touched. Blocks nothing; Task 7 already uses the new workflow.
- **Nav placement is settled *for this plan*, not for the product.** Task 9 folds the
  board into the existing Activities section precisely because
  `REQ:seven-item-scaffold` fixes the nav at seven. A dedicated `/notices` route and an
  eighth nav item remain a live option, and would need the umbrella Feature amended
  first — it is not a change to make inside this plan. Would reopen Task 9.
- **Does `firestore-rules-drift.yml` actually have its grant?** Its own header warns the
  WIF service account may lack `roles/firebaserules.viewer`, in which case the run 403s.
  If it does, Task 7's check #3 cannot pass and the grant is a founder action before
  Task 8 ships. Blocks Task 7 check #3 only.
- **`Status` vocabulary** — `published`/`archived` only, per the Feature. If a
  `draft`/`pending-moderation` value is ever wanted, it changes Q1's filter value set
  but not its *shape*, so it would not reopen the index decision. Inherited from the
  Feature's own Open Questions; blocks nothing.
- **Should editing be narrowed to author-only?** v1 ships any-member edit (the Feature's
  explicit policy). A later narrowing is a Task 4 change plus a UI affordance change in
  Task 10, not a schema change. Blocks nothing.

---
*This document follows the https://specscore.md/plan-specification*
