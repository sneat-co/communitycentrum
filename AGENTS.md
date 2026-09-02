# AI agent guidance — NoticeBoard.cc (`communitycentrum`)

This is the **implementation repo** for **NoticeBoard.cc**, a Sneat product for community
centres. It owns the Ionic app (`apps/communitycentrum-app`), a thin Go backend seam
(`backend/`), and the Astro landing site (`landings/` → `noticeboard.cc`). The public
`@sneat/extension-communitycentrum-contract` package is owned and published by
`sneat-ext-contracts`; this repo consumes it.
The `@sneat/extension-communitycentrum` runtime is workspace-private and must
not be published to npm.

Start from [`README.md`](README.md). It is the source of truth for architecture, the
reused-extension inventory, and the known integration gaps.

## First principles for this product

- **Reuse before building.** NoticeBoard is a thin composition layer. Capabilities come
  from Calendarius (calendar), Contactus (contacts), Assetus (rooms as `dwelling` assets),
  Bookius (bookings), ToGethered (weekly activities — extend its `regularActivities`/
  `regularOccurrences` model, do not invent a schema), and Competios (competitions). Do
  not duplicate their functionality. **Notices are the one exception:** ToGethered's
  `regularNotices` (`models4togd.RegularOccurrenceNoticeDbo`) is a per-member
  notification-sent idempotency receipt, not notice content — it has no Title/Body to
  extend. A real notices feature needs its own cc-owned model (see
  `spec/features/communitycentrum/notices/README.md` and PR #33).
- **A centre = a Sneat space** of type `company` — its staff are members and its
  public are customers, which is what `company` means. What makes the space a centre
  is this extension's id in `SpaceDbo.Modules`, not the space type. No parallel tenant
  model, and **no product-specific space type**: see
  [sneat-specs decision 0006](https://github.com/sneat-co/sneat-specs/blob/main/spec/decisions/0006-unified-space-registration.md).
- **Registration goes through the platform**, not this repo: a centre is registered by
  `POST /v0/spaces/register_space` with `extensionID: "communitycentrum"`, which reads
  the profile declared in `const4communitycentrum`. This backend owns no create-space
  facade of its own.
- **Roles are already decided:** centre staff = `member`, public = `customer`
  (Competios decision 0009). Do not invent NoticeBoard roles.
- **Keep it thin.** No payments, CRM, messaging, analytics, or membership subsystems.
  Prefer a documented gap over a half-built subsystem.

## Cross-product coordination (hard boundary)

NoticeBoard.cc and GameTable.space overlap and are coordinated via
[`backstage/NoticeBoard.cc.md`](https://github.com/sneat-co/backstage/blob/main/NoticeBoard.cc.md).
**Do NOT unilaterally edit** `sneat-go/pkg/modules/competios/*` or
`sneat-core-modules/linkage/*` — GameTable is actively changing them. CORS for
`noticeboard.cc`, a public no-account read path, a shared bookings port, and space-type
role registration are shared changes to agree in backstage first.

The `community-center` space type is **retired** (decision 0006) — a centre registers as
`company`. The `communitycentrum-space-type` branches on `sneat-libs` and `sneat-go-core`
should be dropped rather than released.

## Backend

`backend/` (`github.com/sneat-co/communitycentrum/backend`) follows the ports-and-adapters
shape used by `gametable/backend`: narrow ports (`SpaceCreator`, `HappeningCreator`,
`RoomAssetWriter`, `RegularActivityReader`) that the host
composition root (`sneat-go`) wires to concrete adapters. It depends only on
`sneat-core-modules`, `sneat-go-core`, and `calendarius/backend` — never another
extension's DAL. There is no notices reader port: ToGethered's `regularNotices` is a
per-member notification idempotency receipt (no title/body), not notice content — a real
notices feature needs its own cc-owned model. Run `gofmt -l . && go build ./... && go test ./... -cover` before commits.

## Building UI (forms, pages, screens, modals, wizards)

Work through the **screen-flow checklist**:
https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/flows.md

Key rules:
- A screen isn't done until its **entry** (what links here) and **exit** (where it sends
  the user) are wired to real screens.
- After a successful **create**, redirect to the new entity's **details** page (returned
  id, `replaceUrl`) unless told otherwise.
- Don't leave orphan pages, silent failures, or disconnected wizard steps.

## Extension standards

Backend wiring, frontend apps, and UX:
https://github.com/sneat-co/sneat-libs/blob/main/docs/extension-standards/README.md
