---
format: https://specscore.org/feature-specification
status: Approved
---

# Feature: Notices

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/notices?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/notices?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/notices?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/notices?op=request-change) |
**Status:** Approved
**Date:** 2026-09-02
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

NoticeBoard.cc's own community notice board: a centre's staff (space members) post
short announcements — a closure, a new class starting, an urgent notice — as
**cc-owned content**: `NoticeDbo{Title, Body, AuthorID, CreatedAt, PinnedUntil?,
Status}` stored at `/spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}`, the
standard Sneat space-module key convention (`spaces/{spaceID} -> ext/{moduleID} ->
{collection}/{itemID}`, the same shape `eventius` uses for its own `events`).

This is deliberately **not** an extension of ToGethered's `regularNotices`. That
collection (`models4togd.RegularOccurrenceNoticeDbo{HappeningID,Date,UserID,
IntentID,CreatedAt}`) is a per-(happening, date, member) occurrence-notification
**idempotency receipt** — it has no `Title`/`Body`, is spot-scoped, and exists to make
notice *delivery* idempotent, not to store notices. An adversarial review proved this
in the last stream (`communitycentrum` PR #33, `fix: regularNotices is a receipt
table, not notice content`, and `backstage` commit `68d575c`), which deleted a
phantom `NoticeView`/`RegularNoticeReader` that had projected `Title`/`Body` fields
with no upstream source. This Feature is the real thing that gap left undone: a
notice board needs its own model, and this is it.

## Problem

Today NoticeBoard.cc's Community/Activities surface reads only ToGethered's
`regularActivities`/`regularOccurrences` — a **timetable** (what runs, when). A
centre also needs to say things that are not a recurring activity at all: "the hall
is closed Friday for re-flooring", "new pottery class starts Tuesday", "AGM
rescheduled" — one-off, staff-authored, time-bound announcements. Nothing in the
composed extensions this product reuses (Calendarius, Contactus, Assetus, Bookius,
ToGethered, Competios) models that, and building it by stretching `regularNotices`
was tried, found false, and reverted (see Summary) — so it needs a small model of
its own, which is the one thing this product otherwise never does.

The risk in building it now is repeating two mistakes this repo has already made and
fixed once: (1) claiming a capability exists before its backend is reachable — this
extension is not yet mounted onto any HTTP route in `sneat-go` at all (see
Architecture), so a naive implementation would either silently no-op or, worse, get
mocked; and (2) treating a genuinely new, cc-owned schema like a routine composition
of an existing extension, which is exactly the class of decision this repo's other
Features never have to make and this one does. Both are addressed directly below
(REQ:honest-unavailable-until-mounted, and the Open Questions ratification flag).

## Behavior

### The model is cc-owned, not borrowed

#### REQ: cc-owned-notice-model

A notice MUST be persisted as `NoticeDbo{Title string, Body string, AuthorID string,
CreatedAt time.Time, PinnedUntil *time.Time, Status NoticeStatus}` at
`/spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}`. This schema MUST NOT
reuse, extend, or write to ToGethered's `regularNotices` collection or
`models4togd.RegularOccurrenceNoticeDbo` — that type remains ToGethered's own
delivery-idempotency receipt, untouched by this Feature. `models4communitycentrum`
MUST own this type directly (unlike `ActivityView`, which is a read-only view of
another extension's data, `NoticeDbo` is this extension's own record).

### Only a member may write, and their identity is never client-supplied

#### REQ: member-gated-write

Creating a notice and changing its `Status` MUST require the caller to be a
signed-in member of the centre's Space — the same membership check GameTable's
floor-plan and venue-bot routes use
(`dal4spaceus.RunModuleSpaceWorkerWithUserCtx`, comparing the signed-in user against
`Space.Data.UserIDs` before any transaction opens), reusing the platform's existing
`member`/`customer` role split (Competios decision 0009) rather than a
NoticeBoard-specific role. `AuthenticationRequired(true)` MUST be enforced at the
HTTP layer independently of the membership check, because `dal4spaceus` only rejects
a **non-empty**, mismatched user id — an empty one is not itself refused by the
space worker. `AuthorID` and `CreatedAt` MUST always be set by the server from the
authenticated request context; a client-supplied value for either MUST be ignored.
There is no public/customer write path for notices in v1.

### The write route ships honest, never mocked, until it is mounted

#### REQ: honest-unavailable-until-mounted

`communitycentrum/backend` is already an importable Go dependency of `sneat-go`
(`go.mod`, currently pinned to `v0.2.0`) and `const4communitycentrum.Extension()` is
already registered there — but only for space registration (`RegisterSpaceProfile`)
and CORS (`RegisterKnownHosts`). No HTTP route for this extension is mounted in
production today: `Extension()` does not yet compose an `extension.RegisterRoutes(...)`
option, the mechanism `gametableext.Extension()` already uses for its floor-plan and
venue-bot routes. Landing the notices write route therefore needs, in order: (1) an
`api4communitycentrum` package in this repo implementing the route and adding
`extension.RegisterRoutes(...)` to `Extension()`; (2) a `communitycentrum/backend`
release that includes it; (3) the `sneat-go/go.mod` consumer pin bumped past that
release; (4) `sneat-go`'s own deploy. Per this fleet's standing practice — the
gametable 404/CORS fix explicitly "held open for the batched propagation checkpoint,
not merged", and the floor-plan editor plan's Task 4 — steps 2–4 are a deliberate,
**batched human checkpoint**, not something that happens automatically when step 1
merges. Until all four have happened, the client UI MUST render the same
**honest-unavailable** state the floor-plan editor ships
(`gametable/web/src/views/floor-plan-editor.ts`'s `unavailable()`): state the
consequence ("posting a notice isn't available for this centre yet"), and MUST NOT
assert a specific cause — a missing route, a stale CORS allow-list, and a dead
network are indistinguishable to a browser. The UI MUST NOT fabricate, mock, or
locally-persist-and-pretend notices while the route is unmounted.

### Reads are the client, directly, with zero new endpoints

#### REQ: client-read-no-endpoint

Listing and displaying a centre's notices MUST read `/spaces/{spaceID}/ext/
communitycentrum/notices` directly from the member's Firestore client SDK. No read
endpoint MUST be added for this Feature. `sneat-firebase/firebase/firestore.rules`
already grants this: `match /spaces/{space}/{document=**} { allow list, read: if
isSpaceItemGrantedToUser(...) }` covers any document under a space the caller is a
member of, `/ext/communitycentrum/notices/{id}` included, with **zero rule changes**.
This one asymmetry — writes go through an authed backend route, reads go straight to
Firestore — is not a shortcut; it is the same pattern every other space-scoped
Firestore collection on this platform already uses, and it is independent of
REQ:honest-unavailable-until-mounted (a centre's existing notices remain readable
even while the write route is unmounted; only posting a new one is blocked).

**Ops note (platform-level, not resolved by this Feature):** no CI workflow found
anywhere in the fleet deploys `firestore.rules` —
`deploy-firestore-indexes.yml`'s own header comment scopes itself explicitly to
`--only firestore:indexes` and states rules are out of scope. "Zero rule changes
needed" above is accurate about the rule **as declared in git**; this Feature does
not independently confirm that declared rule is the one actually serving
`sneat-eur3-1` production traffic today, and it is not this Feature's job to
close that gap. It is the same shape of risk as REQ:list-query-strategy's
declared-vs-deployed concern, being raised to the founder separately at the
platform level rather than fixed per-feature.

### The notice list is a fetch-and-sort, never a compound Firestore query

#### REQ: list-query-strategy

Listing a centre's notices (REQ:client-read-no-endpoint) MUST fetch the space's
`.../ext/communitycentrum/notices` collection using **at most a single equality
filter** (`where Status == "published"`, which needs no composite index because a
lone equality clause is served by Firestore's automatic single-field index) and
MUST perform **all** ordering — pinned-first, then reverse-chronological by
`CreatedAt` — **in memory** on the client, exactly mirroring `eventius`'s own
`ListBySpace`/`ListUpcoming` (`eventius/backend/eventius/store_dalgo.go:157-197`),
which deliberately avoids any Firestore inequality/`orderBy` combination by
fetching and calling `sort.Slice` in Go. This Feature's client read path MUST NOT
issue a Firestore query that combines an inequality/array filter with an `orderBy`
on a different field (e.g. `where Status == "published" orderBy PinnedUntil desc,
CreatedAt desc`) unless and until a named composite index for that exact query is
(a) specified in this Feature by field list and sort direction, (b) declared in
`sneat-firebase/firebase/firestore.indexes.json`, and (c) confirmed deployed via
the fleet's `deploy-firestore-indexes.yml` CI — never assumed to exist because it
is declared in git.

This is not a hypothetical risk for this codebase specifically: the fleet has
already shipped the declared-but-undeployed-index failure twice — the
`qualificationStates` composite index was declared and believed deployed but was
silently absent from production until `deploy-firestore-indexes.yml` was built,
and the `happenings` `watchUpcomingSingles` query still has no matching index
today and fails with `FailedPrecondition`. A compound query built for notices the
"obvious" way would hit the identical wall — and because this is a **client**
Firestore read with no backend intermediary, it fails silently in every member's
browser console, not in a CI job anyone is watching. Fetch-all-and-sort-in-memory
is chosen specifically to make that failure class structurally impossible for v1,
not merely unlikely.

**Accepted limitation:** this REQ bounds the *query shape*, not the *result size*.
Fetch-all-published is unbounded as a centre's notice history grows; v1 accepts
this at small-centre scale (a centre posts, at most, a handful of notices a
month), and archived notices are excluded from the default fetch by the `Status`
filter, which keeps the common case small even though nothing is hard-deleted.
Pagination is deliberately deferred — see Not Doing.

### A notice can be pinned, and is never hard-deleted

#### REQ: pin-and-lifecycle

`PinnedUntil`, when set to a future time, MUST sort that notice above the normal
reverse-chronological list; once it elapses the notice MUST fall back to its normal
position without further action. `Status` MUST distinguish `published` (the default,
shown on the board) from `archived` (excluded from the default board render, kept —
never hard-deleted — for audit). Archiving MUST be reversible by a member.

### An existing notice can be edited and its pin adjusted

#### REQ: edit-and-pin-existing-notice

A member MUST be able to (a) edit `Title`/`Body` of an existing notice, and (b)
set, extend, or cancel `PinnedUntil` on an existing notice, through the same
authed, member-gated write route `REQ:member-gated-write` establishes for
creation — archive-and-repost MUST NOT be the only way to correct a typo or
adjust a pin. Editing MUST be subject to the same caps as creation
(REQ:content-caps) and MUST NOT alter `AuthorID` or `CreatedAt`; only
`Title`/`Body`/`PinnedUntil`/`Status` are ever mutable after creation.

**Policy (founder decision, 2026-09-02, narrowing v1's original
any-member-edits proposal):** editing, pinning, and archiving an EXISTING
notice MUST be permitted only for that notice's own author or for a caller
holding centre-staff authority in the Space — "staff" MUST be resolved from
the fleet's existing authority-conferring Space member roles (the same table
`sneat-core-modules/invitus/facade4invitus` already uses wherever a caller
must hold authority over a Space), never from a NoticeBoard-local role list.
A caller who is a centre member but neither the notice's author nor staff
MUST be refused with a 403-shaped error distinct from the plain
not-a-member refusal `REQ:member-gated-write` already defines, and the
refusal MUST occur only AFTER membership itself is confirmed and only once
the notice's `AuthorID` has been read, so a non-member never learns whether
a given notice exists (guard order: membership, then existence, then
author-or-staff). Creating a notice remains member-only, unaffected by this
narrowing — see REQ:member-gated-write.

### Content is capped so the board stays scannable and small

#### REQ: content-caps

`Title` MUST be capped at 140 characters and `Body` at 4,000 characters, enforced
identically in the client and on the server — the same shape as the floor-plan
editor's stored-plan caps — so an author is told before the round trip rather than
after it, and so a single space-module document cannot grow past what a Firestore
write and a board render can comfortably handle.

### Body is always plain text — never interpreted as markup

#### REQ: plain-text-rendering

`Body` MUST be rendered as plain text by every client. Rendering MUST NOT
interpret it as HTML or Markdown, and MUST NOT pass it through an
`innerHTML`-shaped or otherwise markup-interpreting render path; a line break MAY
be preserved visually (e.g. CSS `white-space: pre-wrap`) but no other formatting
is ever derived from the stored string. This is a hard requirement, not a
description of the storage type: `Body` is member-authored free text, up to 4,000
characters, and is read by every other member of the space
(REQ:member-gated-write permits any member to write it; REQ:client-read-no-endpoint
permits any member to read it) — an unescaped render is a stored-XSS path from one
member's session to another's, including a fellow staff member's.

## Acceptance Criteria

### AC: notice-has-no-togethered-dependency (verifies REQ:cc-owned-notice-model)

**Scenario:** the model compiles and stores without touching ToGethered
**Given** `models4communitycentrum.NoticeDbo` and its store
**When** a notice is created
**Then** no code path reads or writes `models4togd.RegularOccurrenceNoticeDbo` or
the `regularNotices` collection, and the notice is stored at
`/spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}`.

### AC: only-a-member-can-post (verifies REQ:member-gated-write)

**Scenario:** a non-member is refused
**Given** a centre Space and a signed-in user who is not in `Space.Data.UserIDs`
**When** that user calls the create-notice route for that Space
**Then** the request is refused (403-shaped, mirroring `facade.ErrUnauthorized`), and
no `NoticeDbo` is written.

### AC: anonymous-write-is-refused-before-membership-is-checked (verifies REQ:member-gated-write)

**Scenario:** an empty user id does not sail past the membership check
**Given** an unauthenticated request to the create-notice route
**When** the route runs `verify.AuthenticationRequired(true)`
**Then** the request is refused at the HTTP layer, before `dal4spaceus`'s membership
comparison is reached at all.

### AC: author-and-created-at-are-server-set (verifies REQ:member-gated-write)

**Scenario:** a client cannot forge authorship
**Given** a signed-in member posting a notice with a spoofed `AuthorID` in the
request body
**When** the notice is stored
**Then** `AuthorID` is the caller's own authenticated user id and `CreatedAt` is the
server's own clock, regardless of what the request body contained.

### AC: unmounted-route-shows-honest-state (verifies REQ:honest-unavailable-until-mounted)

**Scenario:** the UI does not pretend the route exists
**Given** a centre whose `sneat-go` pin predates the notices route
**When** a member opens the notice-posting UI
**Then** it shows the honest-unavailable message stating the consequence only, offers
no local/mock persistence, and does not claim a specific cause.

### AC: existing-notices-still-read-while-write-route-is-unmounted (verifies REQ:client-read-no-endpoint)

**Scenario:** reads and writes fail independently
**Given** a centre with previously posted notices and an unmounted write route
**When** any member opens the notice board
**Then** the existing notices render normally from Firestore, and only the
post-a-notice action shows the honest-unavailable state.

### AC: no-new-firestore-rule-is-needed (verifies REQ:client-read-no-endpoint)

**Scenario:** the platform rule already covers this path
**Given** the deployed `sneat-firebase/firebase/firestore.rules`
**When** a space member's client reads `/spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}`
**Then** `isSpaceItemGrantedToUser` already grants it, with no rule change shipped by
this Feature.

### AC: notice-list-is-fetch-and-sort-not-a-compound-query (verifies REQ:list-query-strategy)

**Scenario:** no compound Firestore query ships for the notice list
**Given** a centre with published, archived, and pinned notices
**When** a member's client lists notices for the board
**Then** the client issues at most a single-equality-filter Firestore query (`Status
== "published"`) with no `orderBy`, and computes pin-first / reverse-chronological
order in memory — no query combines an inequality/array filter with an `orderBy` on
a different field, and no composite index is required.

### AC: pinned-notice-sorts-first-until-it-elapses (verifies REQ:pin-and-lifecycle)

**Scenario:** a pin expires on its own
**Given** a notice with `PinnedUntil` set one hour in the future, among older
unpinned notices
**When** the board renders now, and again after that hour passes
**Then** it sorts first now, and falls back to normal reverse-chronological order
once `PinnedUntil` has elapsed — with no further write required to un-pin it.

### AC: archiving-hides-but-does-not-delete (verifies REQ:pin-and-lifecycle)

**Scenario:** archived is reversible, not gone
**Given** a published notice
**When** a member archives it
**Then** it disappears from the default board render, the `NoticeDbo` document still
exists with `Status: archived`, and a member can restore it to `published`.

### AC: existing-notice-title-and-body-can-be-corrected (verifies REQ:edit-and-pin-existing-notice)

**Scenario:** a typo does not require archive-and-repost
**Given** a published notice with a typo in `Body`, and a member who is either
its author or holds centre-staff authority
**When** that member edits and saves it through the write route
**Then** the stored `Title`/`Body` change, `AuthorID` and `CreatedAt` are unchanged,
and the same content caps (REQ:content-caps) are enforced on the edit exactly as on
creation.

### AC: pin-can-be-set-extended-or-cancelled-after-creation (verifies REQ:edit-and-pin-existing-notice)

**Scenario:** pinning is not create-only
**Given** an already-published, unpinned notice, and a member who is either its
author or holds centre-staff authority
**When** that member sets its `PinnedUntil` to a future time, later extends it, and
later cancels it (clears it back to unset)
**Then** each write succeeds through the same member-gated route, and the board's
sort order reflects each change without requiring the notice to be re-created.

### AC: only-author-or-staff-can-edit (verifies REQ:edit-and-pin-existing-notice)

**Scenario:** a plain member cannot alter someone else's notice, but staff can
**Given** a notice authored by member A, and member B who is a centre member
but neither its author nor a holder of any centre-staff role
**When** B calls the edit, pin, or archive write route for that notice
**Then** the request is refused with a 403-shaped error distinct from the
not-a-member refusal, the stored notice is byte-identical afterwards, and the
SAME request from A (the author) or from a member C who holds a centre-staff
role succeeds — with the guard order such that a non-member (never a centre
member at all) is refused before the notice is ever read, so a non-member
cannot learn whether a given notice id exists.

### AC: oversized-title-or-body-is-refused-before-the-round-trip (verifies REQ:content-caps)

**Scenario:** the cap is enforced on both sides
**Given** a notice editor client-side and the write route server-side
**When** `Title` exceeds 140 characters or `Body` exceeds 4,000 characters
**Then** the client blocks save with a message naming the limit, and the server
independently refuses the same oversized payload rather than trusting the client.

### AC: body-renders-as-text-never-as-markup (verifies REQ:plain-text-rendering)

**Scenario:** a script tag in a notice cannot execute in another member's browser
**Given** a notice whose `Body` contains `<script>...</script>` and Markdown-shaped
syntax (e.g. `**bold**`, a bare link)
**When** any member's client renders the board
**Then** the characters appear literally as text — via a text-node-equivalent
render, never `innerHTML` or a Markdown parser — no script executes, and no
formatting is applied.

## Architecture & Dependencies

- **New backend packages** (all in `communitycentrum/backend`, none crossing into
  another extension's DAL): `models4communitycentrum` gains `NoticeDbo` and
  `NoticeStatus` alongside the existing `RoomAssetSpec`/`ActivityView`; a new
  `dal4communitycentrum` package owns the Firestore-backed store (`noticeKey`,
  `noticesCollectionRef`, mirroring `eventius`'s `store_dalgo.go` key-builder shape
  at `spaces/{spaceID} -> ext/communitycentrum -> notices/{noticeID}`);
  `facade4communitycentrum` gains `CreateNotice`, `UpdateNoticeContent`
  (Title/Body, REQ:edit-and-pin-existing-notice), `SetNoticePinnedUntil`
  (set/extend/clear the pin, REQ:edit-and-pin-existing-notice), and
  `SetNoticeStatus` (publish/archive, REQ:pin-and-lifecycle) methods that call
  the DAL directly. This is **not** a violation of "never import another extension's
  DAL" (`AGENTS.md`, `backend/README.md`) — `notices` is this extension's own data
  under its own `ext/communitycentrum` node, the same relationship `eventius` has to
  its own `events`, not a read of someone else's collection the way
  `RegularActivityReader` reads ToGethered's.
- **New `api4communitycentrum` package** holds the HTTP handler(s), mirroring
  `gametable/backend/gametableext/floor_plan_routes.go`:
  `verify.Request(verify.AuthenticationRequired(true), ...)`, decode via
  `apicore.VerifyAuthenticatedRequestAndDecodeBody`, then authorize through a
  `RequireCentreMember`-shaped guard in `facade4communitycentrum` that calls
  `dal4spaceus.RunModuleSpaceWorkerWithUserCtx` — the exact mechanism
  `facade4gametable.RequireVenueMember` already uses for GameTable's venue-scoped
  writes. `const4communitycentrum.Extension()` gains an
  `extension.RegisterRoutes(registerRoutes)` option wiring these routes — see
  REQ:honest-unavailable-until-mounted for what else that needs before it reaches
  production.
- **No read endpoint, no new Firestore rule** — see REQ:client-read-no-endpoint.
- **Frontend**: a notices list/composer surfaced from the existing Community/
  Activities nav item (see Open Questions on nav placement), built to the
  honest-unavailable pattern from `gametable`'s floor-plan editor.

### The membership check and the notice write are two separate transactions

`dal4spaceus.RunModuleSpaceWorkerWithUserCtx` operates on exactly **one** document
per `(space, moduleID)` — the `SpaceModuleEntry` at
`spaces/{spaceID}/ext/{moduleID}` (`SpaceModulesCollection` is literally `"ext"`).
It cannot itself be the transaction that writes a per-item `NoticeDbo` under
`.../ext/communitycentrum/notices/{noticeID}` — that is a different document
entirely. The pattern this Feature reuses, verified in
`facade4gametable.RequireVenueMember` (used by `ValidateAndConnectBot` for
GameTable's bot-token write), is **two-phase**: (1) call
`RunModuleSpaceWorkerWithUserCtx` purely to *authorize* — it opens a
transaction, reads the space's `ext/communitycentrum` module document only to
trigger the membership compare, marks nothing as changed, and that transaction
commits with no writes at all; (2) only once that call returns without error
does the **real** write happen, **separately**, via `dal4communitycentrum`
against `.../notices/{noticeID}`. `RequireCentreMember` above is exactly this
step 1, not a wrapper that also performs step 2.

The consequence: membership is checked in a transaction distinct from the one
that persists the notice, which is a narrow, accepted TOCTOU window (a member
could theoretically be removed from the space in the gap between steps 1 and 2)
— not a flaw introduced here, but the same structure this codebase already
tolerates for GameTable's venue-bot writes. An implementer following this spec
MUST NOT attempt to shoehorn `NoticeDbo` into the `SpaceModuleEntry`'s single
per-module document slot; the two writes are independent by design.

### Reusability — what is shared, what stays cc-local, and why

The **shape** (title/body/author/timestamp/optional-pin/status, keyed under a
space's `ext/{moduleID}` node) is a genuinely reusable primitive: `eventius`
already proves the same space-module key convention works for a different
content-bearing record (`events`), and schoolus's landing page already **markets**
"Send announcements" (`school-landing/README.md`) with no backing model at all —
this Feature's shape is exactly what could make that claim true, and a future
clubs surface would want the identical thing. What should stay **cc-local** for v1
is the concrete Go package (`models4communitycentrum.NoticeDbo`,
`dal4communitycentrum`) and the route — promoting either to a shared contract
before a second consumer exists would be speculative generality this repo's own
"compose, don't invent" principle argues against (there is no
`sneat-ext-contracts` "notices" contract today, and inventing one for a single
consumer repeats the mistake `regularNotices` made in the other direction:
guessing a shared shape from a use of one). The convention — the key path shape,
the field set, the pin/status lifecycle — is what should travel if/when schoolus
or clubs need the same thing; the concrete package should not, until there is a
second real implementation to generalize from. This mirrors the bookings-port
question already open for GameTable↔NoticeBoard (C3 in `NoticeBoard.cc.md`):
promote once two consumers are real, not on spec.

### Funnel awareness — notices as a bridge surface

Per the ecosystem funnel doctrine (ADR 0021: every mini-app is standalone-first
and bridges into `sneat.app`), a centre's notice board is a plausible bridge
surface: a resident who reads "AGM rescheduled" on a public happening page (see
`public-happening-page`) without an account is exactly the audience the funnel
doctrine targets, and a future public-facing notice ("read this centre's notices
without signing in") would be a natural value-first bridge, the same shape
`public-venue-calendar` already is for the timetable. **This Feature does not
build that** — v1 notices are member-read via authenticated Firestore, not public
— but the model is deliberately shaped so a future public projection (a
server-side public read endpoint, following the same pattern Competios' public
API and this product's own public-venue-calendar already use) would be an
additive read path over the same `NoticeDbo` records, not a schema change. Where
that public surface lands, it becomes a second, genuine invitation into
`sneat.app` alongside the calendar and room pages the parent Feature already
scaffolds.

## Not Doing

- **Public/customer-authored notices, comments, reactions, or read receipts** — v1
  is staff-authored and member-read only.
- **Push/notification delivery of a posted notice** — no wiring into ToGethered's
  notification/receipt machinery; posting and reading are the whole v1 surface.
- **Rich text or attachments** — `Title`/`Body` are plain strings in v1.
- **A moderation or approval queue** — any member may post; see Open Questions on
  who may edit/archive.
- **Reusing or extending ToGethered's `regularNotices`** — ruled out; see Summary.
- **A public (no-account) read surface** — flagged as a plausible future bridge in
  Funnel awareness above, not built here.
- **Landing the `sneat-go` route mount itself** — that is the batched propagation
  checkpoint described in REQ:honest-unavailable-until-mounted, coordinated
  separately from this Feature's UI, which must work correctly whether or not the
  mount has happened yet.
- **Pagination or a query limit on the notice list** — REQ:list-query-strategy
  deliberately bounds the *query shape* (fetch-all-published, sort in memory), not
  the result size. Accepted at small-centre scale for v1; a page size / cursor
  would be the natural fix if a centre's live notice count ever grows past what a
  single fetch comfortably renders.

## Open Questions

- **Model shape is ratifiable, not founder-blocking.** `NoticeDbo{Title, Body,
  AuthorID, CreatedAt, PinnedUntil?, Status}` was approved at stream level for v1
  and implementation is not blocked on founder sign-off — but unlike almost every
  other Feature in this repo, which composes an existing extension's already-fixed
  schema, this one is a genuinely new, cc-owned model. It is flagged here as
  **ratifiable**: a founder or adversarial reviewer may still amend the field set
  (e.g. add `UpdatedAt`, a `Category`, per-locale bodies, or a moderation `Status`
  value) before this Feature leaves Draft, without blocking either the write route
  or the client read path, both of which are additive to the field set as proposed.
- **`Status` value set** — `published`/`archived` is proposed; confirm no
  draft/pending-moderation state is wanted for v1.
- **RESOLVED 2026-09-02 — editing is narrower than "any member".**
  REQ:edit-and-pin-existing-notice originally shipped v1 with any-member-edits
  (parity with the platform's "any member manages centre content" role model,
  Competios decision 0009). The founder has since ruled: creating a notice
  stays member-only, but editing, pinning, and archiving an EXISTING notice is
  restricted to that notice's own author or a caller holding centre-staff
  authority (`ac:only-author-or-staff-can-edit`). This is not the narrower
  "Title/Body only" tightening this question originally floated — pin and
  archive are covered by the SAME rule as content edits, not left at
  any-member as the note below had contemplated.
- **Nav placement** — folded into the existing Community/Activities item, or its
  own nav entry? The parent umbrella Feature's `REQ:seven-item-scaffold` names
  exactly seven items; an eighth would need that Feature amended, not assumed here.
- **Reusability follow-through** — if/when schoolus's announcements bridge or a
  clubs surface actually adopts this shape, does the convention get promoted to a
  shared `sneat-ext-contracts` module then, or does each product keep its own
  `ext/<id>/notices` collection under a shared-only *convention*? Left open by
  design; see Reusability above.

---
*This document follows the https://specscore.org/feature-specification*
