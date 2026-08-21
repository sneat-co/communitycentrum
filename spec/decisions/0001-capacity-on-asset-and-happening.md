---
format: https://specscore.md/decision-specification
status: Draft
---

# Decision: Capacity lives on both the asset and the happening, and is typed

**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Tags:** capacity,calendarius,assetus
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

A community centre refuses a booking for two different reasons, and they are
not the same reason.

The **hall physically cannot hold** more than 200 people standing — that is a
fire-safety and licensing fact about the building, true no matter who is using
it, and nobody in the organisation can override it.

The **yoga teacher only wants 20** — that is the organiser's own limit for
their session, and it changes per happening on the same room.

Neither number belongs to the other. Putting the limit only on the asset means
every happening in the hall inherits 200. Putting it only on the happening
means nothing stops an organiser from admitting 400 people into a hall licensed
for 200.

Separately, "capacity: 200" turned out to be underspecified on inspection. A
hall that holds 200 standing holds roughly 120 seated at tables, and a village
hall with a car park also has a limit expressed in vehicles rather than people.
Dog-friendly and dog-show venues count dogs. One integer cannot carry that.

Calendarius happenings today have **no capacity field at all**, and no conflict
detection. Bookius has a single integer `Capacity` with proper transactional
enforcement, but only one number, and only on its own booking type.

## Decision

**Capacity lives on both the asset and the happening, and is typed rather than
a single integer.**

- **Asset capacity** (an Assetus room, a table, a car park) is the *physical /
  licensed* limit. It is a property of the building and is never exceeded.
- **Happening capacity** is the *organiser's* limit for that session. It may be
  lower than the asset's; it may never raise it.

A capacity is a triple — **`{unit, kind, value}`** — and a thing carries a
*set* of them, not one number:

| Field | Values (initial) | Meaning |
|---|---|---|
| `unit` | `human`, `dog`, `vehicle` | what is being counted |
| `kind` | `standing`, `sitting`, `entry` | how it is being counted |
| `value` | non-negative integer | the limit |

So a Main Hall might carry `{human, standing, 200}`, `{human, sitting, 120}`
and, for its car park asset, `{vehicle, entry, 40}`.

**The effective limit for a booking is the minimum of the asset's and the
happening's capacity for the matching `(unit, kind)` pair.** A happening that
declares no capacity for a pair inherits the asset's.

Both `unit` and `kind` are **open vocabularies with a registered known set**,
following the precedent of `HappeningKind` and Bookius' `BookingTargetKind` —
a new unit must not require a Calendarius release.

## Rationale

The two limits answer to different authorities and change on different clocks.
A licensing limit changes when the building or its certificate changes, perhaps
once a decade, and a trustee should need a good reason to touch it. An
organiser limit changes per session and should be editable by whoever runs that
session. Modelling them as one field forces one permission model, one audit
story and one edit surface onto two things that deserve three of each.

The typed triple is not gold-plating: it is the difference between a capacity
check that can be trusted and one that cannot. "Is there room for 150?" has no
answer without knowing whether they are seated, and a venue that answers
"yes, 200" to a seated dinner for 150 has given a wrong answer that ends in
either a fire-safety breach or a refunded booking. Sitting and standing are the
first two kinds because that distinction is on the face of nearly every real
hall-hire page.

`entry` is included as a third kind because it counts something genuinely
different: total admissions rather than concurrent occupancy. A car park admits
40 vehicles at once; a fête may admit 500 people over an afternoon while never
holding 200 at one time. Conflating throughput with occupancy would make the
`vehicle` unit meaningless.

## Declined Alternatives

### A single integer on the asset only

The simplest thing. Lost because every happening in a room would inherit the
room's licensed maximum, so a committee meeting for six and a barn dance for
two hundred would be indistinguishable to the booking check — which is to say
the check would be useless for the common case.

### A single integer on the happening only

Also simple, and it is roughly what Bookius does today. Lost because nothing
would then stop an organiser setting 400 on a hall licensed for 200. The
building's limit is not the organiser's to set, and a system that lets them set
it has moved a safety constraint into user-editable content.

### One integer per level, untyped

The obvious middle. Lost on the seated-vs-standing problem above: one number
per level still cannot answer "room for 150?" correctly, and the failure is
silent — it returns a confident wrong answer rather than an error.

### A general attributes bag on the asset (`capacity.*` keys)

Maximally flexible, no schema change ever. Lost because an untyped bag cannot
be validated, cannot be compared between asset and happening, and pushes the
min() logic into every consumer that happens to remember to write it. The whole
value of this decision is that the comparison is well-defined.

## Consequences at Decision Time

**Expected to follow:**

- Assetus rooms gain a typed capacity set; Calendarius happenings gain one too,
  where today they have no capacity field at all.
- The booking capacity check becomes a `min()` over matching `(unit, kind)`
  pairs, which is testable in isolation and is the natural home for the
  transactional enforcement Bookius already proved out.
- The room page can state its real numbers — "200 standing, 120 seated" — which
  is exactly what a hirer looks for, and today the landing cannot say it.

**Costs accepted:**

- More surface than one integer: a set to edit, validate and display, and a UI
  that must not become a spreadsheet.
- Capacity belongs in Calendarius and Assetus, not in NoticeBoard, so both are
  cross-product changes that GameTable also consumes — coordination via
  backstage, not a local fix.
- Two vocabularies to govern. Open sets keep them from becoming release
  blockers, but an unregistered typo would silently create a capacity nothing
  compares against.

**Deliberately left open:** whether kinds are mutually exclusive at the asset
level — a hall is 200 standing *or* 120 seated, not both at once — and
therefore whether a happening must declare which layout it uses. See the
journey plan's Open Questions.

## Observed Consequences

None observed yet.

## Affected Features

- `communitycentrum/rooms` — rooms gain the typed capacity set.
- `communitycentrum/room-capacity` — the feature this decision creates.
- `communitycentrum/slot-booking` — consumes the `min()` rule.

---
*This document follows the https://specscore.md/decision-specification*
