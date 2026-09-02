# Platform defect: calendarius' `happenings` composite indexes are keyed on dead fields

**Status:** live defect, not fixed. **Owner:** sneat-firebase / calendarius.
**Found while:** wiring this repo's Calendar page to
`HappeningService.watchUpcomingSingles`, which needs a Firestore composite
index this collection does not have.

## The query that needs it

`@sneat/extension-calendarius-ui`'s `HappeningService.watchUpcomingSingles`
reads `spaces/{spaceID}/ext/calendarius/happenings` and filters on
`type == 'single'` AND `status == 'active'` (or `in [...]`) AND
`dateMax >= <today>`. Two equalities plus one range on a third field is a
composite query — Firestore requires a matching composite index to serve it at
all; without one the read fails at runtime with a `failed-precondition: the
query requires an index` error.

## What's actually declared

`sneat-firebase/firebase/firestore.indexes.json` declares three composite
indexes on `collectionGroup: "happenings"`:

```json
{ "fields": [{ "fieldPath": "teamIDs", "arrayConfig": "CONTAINS" }, { "fieldPath": "status", "order": "ASCENDING" }, { "fieldPath": "dateMin", "order": "ASCENDING" }] }
{ "fields": [{ "fieldPath": "teamIDs", "arrayConfig": "CONTAINS" }, { "fieldPath": "status", "order": "ASCENDING" }, { "fieldPath": "dateMax", "order": "DESCENDING" }] }
{ "fields": [{ "fieldPath": "teamDates", "arrayConfig": "CONTAINS" }, { "fieldPath": "status", "order": "ASCENDING" }] }
```

`teamIDs`/`teamDates` are pre-rename field names (this codebase's "team" →
"space" rename predates the calendarius module as it exists today) with no
live struct fields backing them in `dbo4calendarius` — space scoping for this
collection is by Firestore *path* (`spaces/{spaceID}/ext/calendarius/...`),
not by an array field, so there is no corrected array-field version of these
indexes to write either. None of the three declared indexes lead with `type`,
so none match `watchUpcomingSingles`' `type== + status== + dateMax>=` shape.

## Correction to an earlier draft of this note

An earlier pass at this write-up assumed the index-deploy workflow itself had
never run. That's wrong and is corrected here: **`.github/workflows/deploy-firestore-indexes.yml`
(project `sneat-eur3-1`) has run successfully three times** (2026-08-20 on PR
#9's merge, 2026-08-25, 2026-08-31 — `gh run list --workflow=deploy-firestore-indexes.yml`),
and its own post-deploy verification step confirms every index declared in the
file is live in the project. The declared (dead-keyed) indexes really are
deployed. The grants/deploy-pipeline gap that PR #9 was written to close is
closed. The remaining, live gap is purely that the declared indexes don't
match the field names the current model and current queries actually use.

## Why this repo doesn't build around it

Per this wave's standing rule, a client should never work around a missing
index by fetching unfiltered and post-filtering, or by adding a compensating
Firestore rule/index change of its own from an unrelated repo — that hides the
gap instead of surfacing it and risks masking a real capacity/cost problem
(an unfiltered collection read). `communitycentrum`'s Calendar page
(`libs/extensions/communitycentrum/runtime/src/lib/pages/calendar/calendar-page.component.ts`)
calls `watchUpcomingSingles` as designed and gives the "upcoming singles" and
"weekly recurring schedule" sections **independent** error states, so an
index-related failure on the singles read shows an honest, section-scoped
error instead of either crashing or silently hiding the (unaffected) recurring
schedule, which reads a single document, not a query, and is unaffected by
this gap.

## Fix sketch (not built here)

A corrected composite index — `type ASC, status ASC, dateMax ASC` (matching
what `watchUpcomingSingles` actually issues) — needs adding to
`sneat-firebase/firebase/firestore.indexes.json`, scoped to the `happenings`
collection group. The existing `teamIDs`/`teamDates` indexes can likely be
retired in the same change once nothing still depends on them (verify against
`GlobalSpaceItemService`'s callers first — it filters top-level `happenings`
queries by `spaceIDs`, a different, still-live field, so if anything queries
that top-level collection group with a `teamIDs`-shaped filter today, retiring
these indexes would break it; this repo has not audited that).
