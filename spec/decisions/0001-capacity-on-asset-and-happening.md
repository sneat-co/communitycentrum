---
format: https://specscore.org/decision-specification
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

Triples are held in **capacity groups**, and a group is either **fixed** or
**flex**:

- A **fixed** group's entries always apply. They are floor the room cannot lose.
- A **flex** group's entries are **mutually exclusive alternatives over the same
  floor space** — exactly one applies at a time, because they describe different
  ways of using the *same* square metres.

A room's capacity is therefore a set of groups, and a **layout** is a choice of
one alternative per flex group. The founder's own example
(2026-08-21):

| Group | Type | Entries |
|---|---|---|
| Seating core | fixed | `{human, sitting, 20}` |
| Main floor | flex | `{human, sitting, 10}` **or** `{human, standing, 15}` |

which yields exactly two layouts:

| Layout | Resolves to |
|---|---|
| Main floor seated | **30 sitting** (20 fixed + 10 flex) |
| Main floor standing | **20 sitting and 15 standing** |

**The effective limit for a booking is the minimum of the asset's resolved
limit under the chosen layout and the happening's own capacity, for the matching
`(unit, kind)` pair.** A happening that declares no capacity for a pair inherits
the asset's; a happening that declares no layout takes the room's default one.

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

Fixed-versus-flex is what makes the exclusivity question answerable at all. The
naive framings both fail on a real hall: treating every kind as additive lets a
room advertise 200 standing *plus* 120 seated when the seats are standing on the
same floor, and treating them as globally exclusive forbids the ordinary village
hall that has twenty fixed seats round the edge and a clear floor in the middle.
Exclusivity is a property of a *group of alternatives over one resource*, not of
the room and not of the kind — so that is where it is modelled. The room states
what it physically is; the layout picks how it is being used today.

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

### Kinds globally additive, or globally exclusive

The two obvious readings of "can a hall be 200 standing and 120 seated at once?".
Globally **additive** lost because it lets a room advertise capacity it does not
have — the seats and the standing room are the same floor. Globally **exclusive**
lost because it cannot express the very common hall with fixed perimeter seating
*and* a convertible middle: forcing a choice between the twenty fixed seats and
the floor misdescribes the building. Flex groups scope the exclusivity to the
alternatives that genuinely compete for one resource, which is the only level at
which the question has a single answer.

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

**Settled 2026-08-21 (founder), after this decision was first drafted:** kinds
are neither globally exclusive nor globally additive. Exclusivity is scoped to a
**flex group**, and a happening declares a **layout** — one alternative per flex
group — which the capacity check resolves before comparing. A room with no flex
groups needs no layout, so the simple case stays simple.

## Observed Consequences

None observed yet.

## Affected Features

- `communitycentrum/rooms` — rooms gain the typed capacity set.
- `communitycentrum/room-capacity` — the feature this decision creates.
- `communitycentrum/slot-booking` — consumes the `min()` rule.
- `communitycentrum/room-bound-happenings` — a happening declares its layout.

---
*This document follows the https://specscore.org/decision-specification*
