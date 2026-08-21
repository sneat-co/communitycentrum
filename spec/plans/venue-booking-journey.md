---
format: https://specscore.md/plan-specification
status: Draft
---
# Plan: Venue booking journey

**Status:** Draft
**Source:** none
**Date:** 2026-08-21
**Owner:** alex
**Supersedes:** —

## Summary

The end-to-end journey that turns NoticeBoard from a calendar into a booking
system: a trustee registers and pays for a centre, records the rooms, what they
hold and when they can be had — and a stranger who has never logged in finds the
hall, assembles what they need, and books it.

It decomposes eight Features —
[centre-subscription](../features/communitycentrum/centre-subscription/README.md),
[room-capacity](../features/communitycentrum/room-capacity/README.md),
[room-availability](../features/communitycentrum/room-availability/README.md),
[room-bound-happenings](../features/communitycentrum/room-bound-happenings/README.md),
[public-venue-calendar](../features/communitycentrum/public-venue-calendar/README.md),
[public-happening-page](../features/communitycentrum/public-happening-page/README.md),
[booking-policy](../features/communitycentrum/booking-policy/README.md) and
[slot-booking](../features/communitycentrum/slot-booking/README.md) — resting on
the two already-specified ones,
[centre-registration](../features/communitycentrum/centre-registration/README.md)
and [rooms](../features/communitycentrum/rooms/README.md), and on four Decisions:
[0001 typed capacity on both levels](../decisions/0001-capacity-on-asset-and-happening.md),
[0002 bookings are happenings](../decisions/0002-bookings-are-happenings.md),
[0003 a booking is a basket of assets](../decisions/0003-basket-of-assets.md) and
[0004 a reservation is wider than its published time](../decisions/0004-setup-teardown-buffers.md).

## Journey

The user story in the founder's own words, with each stage's **observable good
result** — the thing you could point at on a screen and say *that happened*.

### 1. I register community center

…and the registration includes taking the subscription: a plan chosen, $15/month
or $99/year per centre, payment set up through the provider's own surface.

**Good result:** the centre exists as a `community-center` space with an
**active** subscription, the trustee lands inside it, and the subscription view
shows the plan, the renewal date and the money-back window they are still inside.

### 2. I add room and configure max capacity

The Main Hall, the Studio, the car park. Capacity is not one number and not a flat
list: twenty seats **fixed**, and a main floor that is *either* ten more seats *or*
fifteen standing places. The room also declares **when it can be had** — *"rooms
define slot availability"* — and on what terms.

**Good result:** each room appears in the centre's Rooms list; its details surface
shows its capacity as the layouts it actually offers — *30 seated, or 20 seated and
15 standing*, never 45 of anything — along with its published availability, its
setup and teardown minutes, and its booking policy. A room that has published no
availability says so, because that is the most likely way to get a centre wrong.

### 3. I create happenings, all tied to a room

Single-occurrence, and recurring with a term defined. Asset selection is forced,
and a happening may name several — the fête takes the hall *and* the car park.

**Good result:** the happening appears on the centre's calendar **naming its
assets**; save is blocked without one and blocked for an unbounded recurrence; a
second happening overlapping any of the same assets is refused, naming which one
it clashes with — including when the overlap falls only inside a teardown buffer,
which the refusal says out loud, because that gap looks free on the calendar. Each
room's own diary shows the reservation: the state has advanced and the *rooms*
reflect it.

### 4. Visitor able to see happenings on venue & room calendars

Nobody logs in. Nobody does anything else at all — this is the stage where the
system must simply *be found*.

**Good result:** a stranger opens the centre's public calendar on a phone and sees
the week; each entry names its room and links to that room's dedicated page, which
carries the photos, the layouts, the facilities, a calendar filtered to that room,
**and when it is actually free to book**. A private booking shows as **Busy** with
a time and nothing else. Every time shown as an event is the published window —
never the buffered reservation behind it.

### 5. Visitor able to see happening page

**Good result:** the visitor opens the happening's own page and can tell whether it
is worth coming to, whether there is room, and what booking it would involve:
title, photo, room, the occurrences of the series, "12 of 20 places left", and the
policy in plain words before any button. They forward the link and it unfurls in
the chat as a card rather than a naked URL.

### 6. Visitor able to choose slot and book event or slot

*"Customer creates a basket — a dynamic happening that includes multiple assets."*
Either a place at an existing happening, or an assembled basket of rooms and times
drawn from what each has published as free.

**Good result:** the basket assembles with no account and **reserves nothing**
while it is a draft, so an abandoned browse never blocks a hall; sign-in is asked
for **at submit** and the draft survives it; the commit takes every item or none of
them, naming the one that failed; and afterwards **both** actors see the same
booking in the same state — the visitor on their booking, the admin in the centre's
list, filtered by asset.

### Epilogue A — it closes

Every asset in the basket has a policy requiring nothing. The booking confirms on
commit, the remaining count drops, the rooms show busy on the public calendar, and
nobody has to do anything else.

**Good result:** the visitor has a confirmation, the trust has a filled hour, and
the last place cannot be sold twice — two concurrent commits for one seat end with
exactly one accepted.

### Epilogue B — it is held, decided, and then it replays

One asset needs a trustee's approval, or a deposit. The booking lands **pending**
and **holds its slots for the policy's stated time**, visible to both sides; a
trustee confirms or declines; the visitor sees the decision. If nobody answers, the
hold lapses on its own, the slot returns to the pool and both parties are told. The
organiser then shares the happening page into the village group, and next week's
occurrence of the series is already reserved, waiting.

**Good result:** the pending booking is visibly pending, with its remaining hold
shown; the decision — or the lapse — reaches the visitor without anyone chasing;
and the recurring series continues to hold its rooms without being re-entered.

## Approach

Ordered so that each stage of the journey is walkable as soon as its tasks land,
and so that nothing public ships before the thing it publishes is true.

**First the gate** (Tasks 1–3): registration must take money before the rest is
worth building. The read-only lapse is specified alongside it so a lapse can never
be implemented as a delete — and, per the founder's ruling, a lapsed centre keeps
its **public** pages, gets a grace period, and only then becomes claimable.

**Then the two halves of capacity, and the shape of time** (Tasks 4–8): the room's
licensed ceiling as fixed and flex groups, the layout that resolves them, the
organiser's limit and the `min()` rule that relates the two — plus the setup and
teardown buffers that decide what "overlap" even means. Capacity and buffers are
Decision 0001 and 0004 changes in **Assetus and Calendarius**, not in NoticeBoard,
and GameTable consumes the same shapes, so they are sequenced early and coordinated
via backstage.

**Then reservation and availability** (Tasks 9–12), the mechanism the whole product
rests on. Calendarius has no conflict detection at all today; Task 11 is the largest
single piece of engineering here. Task 12 is its mirror image and is easy to
overlook: a room must *publish* when it can be had, because *nothing is booked* and
*it is bookable* are different statements and only the centre can tell them apart.

**Then the public surfaces** (Tasks 13–18), which are derived views — no second copy
of availability, so they cannot drift. Task 13 is the one nobody expects: Firestore
rules are read-only *and* membership-gated, so an anonymous page cannot read a
centre's data from the browser at all. Every public surface is blocked on a
server-side read endpoint existing first, and that is engineering, not a page.

**Then policy and booking** (Tasks 19–23). The policy comes first because it decides
what committing a basket even does. The commit reuses Bookius' transactional
capacity enforcement — which is real — generalised from one target to N, and closes
the three gaps that are not: the ignored confirmation mode, the absent list/query,
and recurrence.

**Finally the journey itself** (Task 24), walked end to end without crutches. Until
that passes, the stages above are verified in isolation only.

## Tasks

### Task 1: Subscription at registration

**Id:** task-1
**Verifies:** communitycentrum/centre-subscription#ac:registration-completes-with-subscription
**Depends-On:** —
**Status:** planning

Extend the centre-registration flow with a plan step ($15/month, $99/year, per
centre) and payment setup through Stripe Billing via `paymentus`, so the flow ends
with an active subscription. Prices come from the same source as the published
landing prices.

### Task 2: Subscription state, guarantee window and read-only lapse

**Id:** task-2
**Verifies:** communitycentrum/centre-subscription#ac:public-surfaces-survive-a-lapse
**Depends-On:** 1
**Status:** planning

The centre's subscription view (plan, price, state, renewal date, guarantee expiry,
change plan, cancel), the not-operational state for an incomplete registration, and
the read-only degradation on lapse — admin side frozen, **public pages still
served**, data readable and exportable, never deleted, restored on reactivation.

### Task 3: Grace period and the takeover path

**Id:** task-3
**Verifies:** communitycentrum/centre-subscription#ac:claim-is-restricted-to-members
**Depends-On:** 2
**Status:** planning

A grace period in which paying restores the centre with no re-registration, then a
claimable state in which another **member** of that centre may take ownership by
subscribing, keeping rooms, happenings, bookings and the public URL intact. Claims
by non-members require manual verification, since an open claim would let a
stranger take over a named village hall.

### Task 4: Fixed and flex capacity groups on the Assetus asset

**Id:** task-4
**Verifies:** communitycentrum/room-capacity#ac:room-carries-fixed-and-flex-groups
**Depends-On:** —
**Status:** planning

Add capacity **groups** to the Assetus asset: entries of `{unit, kind, value}` with
open vocabularies, held in fixed groups (always apply) or flex groups (two or more
mutually exclusive alternatives over the same floor, one nominated default), with
uniqueness per `(unit, kind)` within a group and a *not stated* empty set.
Cross-product change, coordinated via backstage.

### Task 5: Capacity editor on the room details surface

**Id:** task-5
**Verifies:** communitycentrum/room-capacity#ac:capacity-edited-by-admin
**Depends-On:** 4
**Status:** planning

Turn the scaffold-level capacity facet into a real editor: create fixed and flex
groups, add/edit/remove entries, nominate a flex default; known units and kinds in
the picker; duplicate pairs within a group refused; negative values refused; a flex
group with fewer than two entries refused.

### Task 6: Capacity rendered as layouts, in words

**Id:** task-6
**Verifies:** communitycentrum/room-capacity#ac:capacity-rendered-as-layouts
**Depends-On:** 4
**Status:** planning

A shared renderer turning groups into the layouts a room actually offers — "30
seated, or 20 seated and 15 standing" — used by every surface that shows capacity,
never summing across mutually exclusive alternatives, omitting the line entirely
for a room with no groups.

### Task 7: Layout resolution and the effective-limit rule

**Id:** task-7
**Verifies:** communitycentrum/room-bound-happenings#ac:layout-resolves-the-ceiling
**Depends-On:** 4
**Status:** planning

Resolve a room under a layout (one alternative per flex group, defaulting to each
group's default), add the organiser's own capacity entries to the Calendarius
happening, refuse a value above the resolved room value for a matching pair, and
implement the effective limit as `min()` with fall-through — the one function every
downstream check calls.

### Task 8: Setup and teardown buffers, and the reservation window

**Id:** task-8
**Verifies:** communitycentrum/room-bound-happenings#ac:buffer-only-overlap-is-refused-and-explained
**Depends-On:** —
**Status:** planning

Per-asset setup and teardown minutes defaulting to zero, overridable per happening;
the derived reservation window (published start minus setup, end plus teardown) that
the conflict check uses; and the standing rule that only the published window is ever
shown as the event. Refusals caused by a buffer must say so.

### Task 9: A happening holds one or more assets

**Id:** task-9
**Verifies:** communitycentrum/room-bound-happenings#ac:happening-may-hold-several-assets
**Depends-On:** —
**Status:** planning

Generalise the happening↔asset relation from one to many, require at least one asset
on every happening in a `community-center` space, scope the picker to that centre's
own assets, and block save while empty — for single and recurring alike.

### Task 10: Bound recurrences

**Id:** task-10
**Verifies:** communitycentrum/room-bound-happenings#ac:recurring-requires-term
**Depends-On:** 9
**Status:** planning

Require an end date or occurrence count on any recurring happening in a centre, and
surface any pre-existing unbounded recurrence for an admin to bound rather than
truncating it silently.

### Task 11: Asset reservation and conflict detection

**Id:** task-11
**Verifies:** communitycentrum/room-bound-happenings#ac:conflict-on-any-asset-refuses-the-whole
**Depends-On:** 8, 9
**Status:** planning

The core mechanism, new in Calendarius: each occurrence reserves **every** asset the
happening names, for its buffered reservation window, and any create, move, extend or
unbound that overlaps an existing reservation of **any** of them is refused whole —
naming the asset, the happening and the time. A partially conflicting series lists the
offending occurrences by date and writes nothing.

### Task 12: Publishing room availability

**Id:** task-12
**Verifies:** communitycentrum/room-availability#ac:closed-day-is-expressible
**Depends-On:** 8
**Status:** planning

Availability windows on an asset (`kind=availability`), recurring with a term and with
per-date exceptions, which do not reserve and do not conflict with each other; the
admin surface to maintain them; the derivation of offered slots as availability minus
reservations minus buffers; and the rule that an asset with no published availability
is **not bookable** rather than endlessly free.

### Task 13: Server-side public read endpoint

**Id:** task-13
**Verifies:** communitycentrum/public-venue-calendar#ac:public-calendar-follows-edits
**Depends-On:** 11, 12
**Status:** planning

The blocker every public surface sits behind: Firestore rules are read-only *and*
membership-gated, so a no-account page cannot read a centre's happenings from the
browser at all. A server-side read endpoint must expose a centre's rooms, published
happenings, availability and derived free/busy to an unauthenticated caller,
honouring the published-vs-private split at the source rather than filtering in the
client.

### Task 14: Public venue calendar

**Id:** task-14
**Verifies:** communitycentrum/public-venue-calendar#ac:visitor-sees-venue-calendar
**Depends-On:** 13
**Status:** planning

The centre's unauthenticated calendar at a stable URL, month and week views, phone
first, each entry naming and linking to its room and showing only published windows —
derived from reservations with no second availability record.

### Task 15: Public room page

**Id:** task-15
**Verifies:** communitycentrum/public-venue-calendar#ac:visitor-sees-room-page
**Depends-On:** 6, 14, 19
**Status:** planning

A dedicated public page per room: photos, capacity as layouts, facilities, a calendar
filtered to that room, **its bookable time**, and its booking policy in plain words —
with an explicit "not currently bookable" for a room that has published no
availability.

### Task 16: Published-vs-private and the Busy view

**Id:** task-16
**Verifies:** communitycentrum/public-venue-calendar#ac:private-happening-shows-as-busy
**Depends-On:** 14
**Status:** planning

Publish flag on happenings; a non-public happening occupies its slot as **Busy** with
its time and no other detail, in the page and in the response behind it, so
availability stays truthful without disclosure.

### Task 17: Public happening page

**Id:** task-17
**Verifies:** communitycentrum/public-happening-page#ac:visitor-sees-happening-page
**Depends-On:** 16
**Status:** planning

The shareable page: title, description, photos, linked rooms, the occurrences of a
series and its term; no reachable page for a non-public happening.

### Task 18: Places remaining and share metadata

**Id:** task-18
**Verifies:** communitycentrum/public-happening-page#ac:remaining-places-shown
**Depends-On:** 7, 17
**Status:** planning

"12 of 20 places left" per `(unit, kind)` pair from the effective limit under the
happening's layout, **Full** at zero with the booking action withdrawn, plus Open
Graph/Twitter cards and `Event` JSON-LD so a pasted link unfurls with the photograph.

### Task 19: Booking policy

**Id:** task-19
**Verifies:** communitycentrum/booking-policy#ac:strictest-policy-governs-a-basket
**Depends-On:** —
**Status:** planning

The policy model and its admin surface: eligibility (any registered user, or named
contact types/groups), hold duration, and requirements (nothing / approval / deposit /
both), configured per asset with a per-happening override, and the strictest-wins rule
for a basket spanning several assets. Deposit is modelled as a **condition** an admin
can mark satisfied, so it works before any card payment exists.

### Task 20: Basket assembly

**Id:** task-20
**Verifies:** communitycentrum/slot-booking#ac:visitor-assembles-a-basket
**Depends-On:** 12
**Status:** planning

The draft basket: add and remove items drawn from each asset's offered slots, survive
being left and returned to, expire on its own — and **reserve nothing**, so an
abandoned browse never blocks a hall.

### Task 21: Basket commit

**Id:** task-21
**Verifies:** communitycentrum/slot-booking#ac:one-unavailable-item-refuses-the-whole
**Depends-On:** 7, 11, 20
**Status:** planning

One transaction that checks availability, conflicts and effective capacity for every
item and then writes a single `kind=booking` happening reserving all of them — or
refuses whole, naming the item that failed. Generalises Bookius' proven single-target
transactional enforcement to N items; an unstated capacity pair fails safe rather than
being read as unlimited.

### Task 22: Holds, expiry, the approval queue and deposits

**Id:** task-22
**Verifies:** communitycentrum/booking-policy#ac:hold-expires-and-releases
**Depends-On:** 19, 21
**Status:** planning

Pending bookings hold their slots for the policy's duration with the remaining time
visible to both sides; unanswered holds lapse automatically, release the slot and
notify both parties; the centre's booking list with asset and state filters that an
approval workflow needs; and deposit-required bookings that confirm only once an admin
records the deposit.

### Task 23: Sign-in at submit, and both parties see state

**Id:** task-23
**Verifies:** communitycentrum/slot-booking#ac:draft-survives-signin
**Depends-On:** 21
**Status:** planning

Keep basket and form anonymous until submit, with the draft surviving the sign-in round
trip and committing without re-entry; and show the visitor and the centre the same
booking state after every change.

### Task 24: Walk the journey end to end

**Id:** task-24
**Verifies:** communitycentrum/slot-booking#ac:both-parties-see-state
**Depends-On:** 3, 5, 10, 15, 18, 22, 23
**Status:** planning

An e2e that walks all six stages and both epilogues without crutches — register and
subscribe, add a room with fixed and flex capacity, publish its availability and
policy, create a single and a recurring happening across two assets, view them as an
anonymous visitor on the venue and room calendars, open the happening page, assemble
and commit a basket that confirms, and another that lands pending and lapses —
asserting the mechanism at each step (every asset reserved, the buffer respected, the
policy honoured, the effective limit the lower one), not merely that a screen
rendered.

## Open Questions

Each of these blocks a specific task, not the plan as a whole. Four earlier
questions were answered by the founder on 2026-08-21 and have moved into Decisions
0001, 0003 and 0004 and into
[centre-subscription](../features/communitycentrum/centre-subscription/README.md).

- **How long is the grace period, and how long until a lapsed centre is
  claimable?** The shape is settled — grace, then member takeover — and only the
  two durations are open; the founder's steer was "maybe after a couple of months"
  for the takeover. Blocks Task 3.
- **What is the default hold duration for a pending booking?** Too short and a
  volunteer cannot answer in time; too long and one unanswered request costs a
  Saturday. Blocks Task 19.
- **Public URL shape** — a path under the space, a per-centre slug, or a subdomain.
  Hard to reverse once a trustee prints it on a poster. Blocks Task 14; candidate
  options are listed on the Feature.
- **Slot granularity and minimum booking length** — hours, half-hours, or a free
  span within the window? Decides what the visitor's picker looks like. Blocks
  Task 12.
- **Is availability per asset, or a centre-wide opening pattern rooms inherit?**
  Most halls have one caretaker and one set of hours, so per-asset entry may be
  busywork that stops centres publishing at all. Blocks Task 12.
- **Can a basket span several time spans** — the hall on Saturday and the kitchen on
  Sunday? Ruled out for this slice, but it is an ordinary request. Blocks nothing
  yet; would reopen Tasks 20–21.
- **Should flex alternatives be named and reusable** ("Theatre", "Cabaret") and be
  able to carry several entries at once? Blocks nothing yet; would widen Task 4.

---
*This document follows the https://specscore.md/plan-specification*
