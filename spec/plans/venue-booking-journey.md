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

The end-to-end journey that turns NoticeBoard from a calendar into a booking system:
a trustee registers and pays for a centre, records the rooms and what they hold,
puts the programme in the diary against real rooms — and a stranger who has never
logged in finds the hall, sees it is free on the 14th, and books it.

It decomposes six Features —
[centre-subscription](../features/communitycentrum/centre-subscription/README.md),
[room-capacity](../features/communitycentrum/room-capacity/README.md),
[room-bound-happenings](../features/communitycentrum/room-bound-happenings/README.md),
[public-venue-calendar](../features/communitycentrum/public-venue-calendar/README.md),
[public-happening-page](../features/communitycentrum/public-happening-page/README.md)
and [slot-booking](../features/communitycentrum/slot-booking/README.md) — resting on
the two already-specified ones,
[centre-registration](../features/communitycentrum/centre-registration/README.md) and
[rooms](../features/communitycentrum/rooms/README.md), and on
[Decision 0001](../decisions/0001-capacity-on-asset-and-happening.md) and
[Decision 0002](../decisions/0002-bookings-are-happenings.md).

## Journey

The user story in the founder's own words, with each stage's **observable good
result** — the thing you could point at on a screen and say *that happened*.

### 1. I register community center

…and the registration includes taking the subscription: a plan chosen, $15/month or
$99/year per centre, payment set up through the provider's own surface.

**Good result:** the centre exists as a `community-center` space with an **active**
subscription, the trustee lands inside it, and the subscription view shows the plan,
the renewal date and the money-back window they are still inside.

### 2. I add room and configure max capacity

The Main Hall, the Studio, the car park. Capacity is not one number: *200 standing,
120 seated*, *40 vehicles*.

**Good result:** each room appears in the centre's Rooms list, and its details surface
shows its capacity set in words. A second entry for a `(unit, kind)` pair that already
exists is refused rather than silently overwriting the first.

### 3. I create happenings, all tied to a room

Single-occurrence, and recurring with a term defined. Room selection is forced.

**Good result:** the happening appears on the centre's calendar **naming its room**;
save is blocked without a room and blocked for an unbounded recurrence; and a second
happening overlapping the same room is refused, naming the one it clashes with. The
room's own calendar shows the reservation — the state has advanced and the *room* now
reflects it.

### 4. Visitor able to see happenings on venue & room calendars

Nobody logs in. Nobody does anything else at all — this is the stage where the system
must simply *be found*.

**Good result:** a stranger opens the centre's public calendar on a phone and sees the
week; each entry names its room and links to that room's dedicated page, which carries
the photos, "200 standing · 120 seated", the facilities and a calendar filtered to that
room. A private booking shows as **Busy** with a time and nothing else — the hall is
visibly unavailable without disclosing whose party it is.

### 5. Visitor able to see happening page

**Good result:** the visitor opens the happening's own page and can tell whether it is
worth coming to and whether there is room: title, photo, room, the occurrences of the
series, and "12 of 20 places left". They forward the link and it unfurls in the chat
as a card rather than a naked URL.

### 6. Visitor able to choose slot and book event or slot

Either a place at an existing happening, or a free slot on a room — which creates a
booking happening on that room.

**Good result:** the form fills with no account; sign-in is asked for **at submit** and
the draft survives it; and afterwards **both** actors see the same booking in the same
state — the visitor on their booking, the admin in the centre's booking list, filtered
by room.

### Epilogue A — it closes

The happening's mode is `automatic`. The booking confirms on submit, the remaining
count drops by one, the room shows busy on the public calendar, and nobody has to do
anything else.

**Good result:** the visitor has a confirmation, the trust has a filled hour, and the
last place cannot be sold twice — two concurrent submissions for one seat end with
exactly one accepted.

### Epilogue B — it is requested, and then it replays

The mode is `request`. The booking lands **pending** in the admin's queue; a trustee
confirms or declines it; the visitor sees the decision. The organiser then shares the
happening page into the village group, and next week's occurrence of the series is
already reserved on the room, waiting.

**Good result:** the pending booking is visibly pending to both sides, the admin's
decision reaches the visitor, and the recurring series continues to hold its room
without anyone re-entering it — the loop the trust actually lives in.

## Approach

Ordered so that each stage of the journey is walkable as soon as its tasks land, and
so that nothing public ships before the thing it publishes is true.

**First the gate** (Tasks 1–2): registration must take money before the rest is worth
building, and the read-only degradation is specified alongside it so a lapse can never
be implemented as a delete.

**Then the two halves of capacity** (Tasks 3–6): the room's licensed ceiling, then the
organiser's limit and the `min()` rule that relates them. Capacity is a Decision 0001
change in **Assetus and Calendarius**, not in NoticeBoard, and GameTable consumes the
same shape — so it is sequenced early and coordinated via backstage.

**Then the reservation** (Tasks 7–9), the mechanism the whole product rests on.
Calendarius has no conflict detection at all today; that task is the largest single
piece of engineering here and everything downstream assumes it.

**Then the public surfaces** (Tasks 10–13), which are derived views — no second copy
of availability, so they cannot drift. Task 10 is the one nobody expects: Firestore
rules are read-only *and* membership-gated, so an anonymous page cannot read a centre's
data from the browser at all. Every public surface here is blocked on a server-side
read endpoint existing first, and that is engineering, not a page.

**Then booking** (Tasks 14–17), reusing Bookius' transactional capacity enforcement,
which is real, and closing the three gaps that are not: the ignored confirmation mode,
the absent list/query, and recurrence.

**Finally the journey itself** (Task 19), walked end to end without crutches. Until
that passes, the stages above are verified in isolation only.

## Tasks

### Task 1: Subscription at registration

**Id:** task-1
**Verifies:** communitycentrum/centre-subscription#ac:registration-completes-with-subscription
**Depends-On:** —
**Status:** planning

Extend the centre-registration flow with a plan step ($15/month, $99/year, per centre)
and payment setup through Stripe Billing via `paymentus`, so the flow ends with an
active subscription. Prices come from the same source as the published landing prices.

### Task 2: Subscription state, guarantee window and read-only lapse

**Id:** task-2
**Verifies:** communitycentrum/centre-subscription#ac:lapsed-centre-is-read-only
**Depends-On:** 1
**Status:** planning

The centre's subscription view (plan, price, state, renewal date, guarantee expiry,
change plan, cancel), the not-operational state for an incomplete registration, and the
read-only degradation on lapse — readable and exportable, never deleted, restored on
reactivation.

### Task 3: Typed capacity on the Assetus asset

**Id:** task-3
**Verifies:** communitycentrum/room-capacity#ac:room-carries-several-capacities
**Depends-On:** —
**Status:** planning

Add the `{unit, kind, value}` capacity set to the Assetus asset model with open
`unit`/`kind` vocabularies and a registered known set, uniqueness per `(unit, kind)`
pair, and a *not stated* empty set distinguishable from zero and from unlimited.
Cross-product change, coordinated via backstage.

### Task 4: Capacity editor on the room details surface

**Id:** task-4
**Verifies:** communitycentrum/room-capacity#ac:capacity-edited-by-admin
**Depends-On:** 3
**Status:** planning

Turn the scaffold-level capacity facet into a real editor: add, edit and remove
entries; known units and kinds offered in the picker; duplicate pairs refused with an
offer to edit the existing entry; negative values refused.

### Task 5: Capacity rendered in words

**Id:** task-5
**Verifies:** communitycentrum/room-capacity#ac:capacity-rendered-in-words
**Depends-On:** 3
**Status:** planning

A shared renderer turning the triple set into "200 standing · 120 seated" / "40
vehicles", used by every surface that shows capacity, omitting the line entirely for an
empty set. No raw tokens or bare integers anywhere in the UI.

### Task 6: Happening capacity and the effective-limit rule

**Id:** task-6
**Verifies:** communitycentrum/room-bound-happenings#ac:happening-capacity-capped-by-room
**Depends-On:** 3
**Status:** planning

Add the same capacity set to the Calendarius happening as the organiser's limit,
refuse a value above the room's for a matching pair, and implement the effective limit
as `min()` over matching `(unit, kind)` pairs with fall-through to the room's entry —
the one function every downstream check calls.

### Task 7: Force room selection on centre happenings

**Id:** task-7
**Verifies:** communitycentrum/room-bound-happenings#ac:happening-requires-room
**Depends-On:** —
**Status:** planning

Require exactly one room on every happening created or edited in a `community-center`
space, for single and recurring alike, with the picker scoped to that centre's own
`dwelling` assets and save blocked while empty.

### Task 8: Bound recurrences

**Id:** task-8
**Verifies:** communitycentrum/room-bound-happenings#ac:recurring-requires-term
**Depends-On:** 7
**Status:** planning

Require an end date or occurrence count on any recurring happening in a centre, and
surface any pre-existing unbounded recurrence for an admin to bound rather than
truncating it silently.

### Task 9: Room reservation and conflict detection

**Id:** task-9
**Verifies:** communitycentrum/room-bound-happenings#ac:overlapping-occurrence-refused
**Depends-On:** 7
**Status:** planning

The core mechanism, new in Calendarius: each occurrence reserves its room, and any
create, move, extend or unbound that overlaps an existing reservation of the same room
is refused, naming the conflicting happening and time. A partially conflicting series
lists the offending occurrences by date and writes nothing.

### Task 10: Server-side public read endpoint

**Id:** task-10
**Verifies:** communitycentrum/public-venue-calendar#ac:public-calendar-follows-edits
**Depends-On:** 9
**Status:** planning

The blocker every public surface sits behind: Firestore rules are read-only *and*
membership-gated, so a no-account page cannot read a centre's happenings from the
browser at all. A server-side read endpoint must expose a centre's rooms, published
happenings and derived free/busy to an unauthenticated caller, honouring the
published-vs-private split at the source rather than filtering in the client.

### Task 11: Public venue calendar

**Id:** task-11
**Verifies:** communitycentrum/public-venue-calendar#ac:visitor-sees-venue-calendar
**Depends-On:** 10
**Status:** planning

The centre's unauthenticated calendar at a stable URL, month and week views, phone
first, each entry naming and linking to its room — derived from reservations with no
second availability record.

### Task 12: Public room page

**Id:** task-12
**Verifies:** communitycentrum/public-venue-calendar#ac:visitor-sees-room-page
**Depends-On:** 5, 11
**Status:** planning

A dedicated public page per room: photos, capacity in words, facilities, and a calendar
filtered to that room alone.

### Task 13: Published-vs-private and the Busy view

**Id:** task-13
**Verifies:** communitycentrum/public-venue-calendar#ac:private-happening-shows-as-busy
**Depends-On:** 11
**Status:** planning

Publish flag on happenings; a non-public happening occupies its slot as **Busy** with
its time and no other detail, in the page and in the response behind it, so
availability stays truthful without disclosure.

### Task 14: Public happening page

**Id:** task-14
**Verifies:** communitycentrum/public-happening-page#ac:visitor-sees-happening-page
**Depends-On:** 13
**Status:** planning

The shareable page: title, description, photos, linked room, the occurrences of a
series and its term; no reachable page for a non-public happening.

### Task 15: Places remaining and share metadata

**Id:** task-15
**Verifies:** communitycentrum/public-happening-page#ac:remaining-places-shown
**Depends-On:** 6, 14
**Status:** planning

"12 of 20 places left" per `(unit, kind)` pair from the effective limit, **Full** at
zero with the booking action withdrawn, plus Open Graph/Twitter cards and `Event`
JSON-LD so a pasted link unfurls with the photograph.

### Task 16: Book a place at a happening

**Id:** task-16
**Verifies:** communitycentrum/slot-booking#ac:visitor-books-place-at-happening
**Depends-On:** 6, 15
**Status:** planning

Taking a place at an existing bookable happening, with the effective-limit check and
the write in one transaction — reusing Bookius' proven transactional enforcement — and
an unstated capacity pair failing safe rather than being read as unlimited.

### Task 17: Book a free slot on a room

**Id:** task-17
**Verifies:** communitycentrum/slot-booking#ac:visitor-books-free-slot
**Depends-On:** 9, 12
**Status:** planning

Hiring the hall itself: a free slot on a room creates a happening of kind `booking` on
that room, through the same conflict check, refusing a slot taken while the form was
open.

### Task 18: Confirmation mode, the admin queue, and sign-in at submit

**Id:** task-18
**Verifies:** communitycentrum/slot-booking#ac:request-mode-creates-pending
**Depends-On:** 16, 17
**Status:** planning

Honour the stored confirmation mode instead of persisting and ignoring it (happening
overrides room); add the centre's booking list with room and state filters that an
approval workflow needs; keep the form anonymous until submit with the draft surviving
the sign-in round trip; and show both parties the same state after every change.

### Task 19: Walk the journey end to end

**Id:** task-19
**Verifies:** communitycentrum/slot-booking#ac:both-parties-see-state
**Depends-On:** 2, 4, 8, 18
**Status:** planning

An e2e that walks all six stages and both epilogues without crutches — register and
subscribe, add a room with two capacities, create a single and a recurring happening,
view them as an anonymous visitor on the venue and room calendars, open the happening
page, book automatically and by request — asserting the mechanism at each step (the
room reservation exists, the mode was honoured, the effective limit was the lower one),
not merely that a screen rendered.

## Open Questions

Each of these blocks a specific task, not the plan as a whole.

- **Are capacity kinds mutually exclusive at the room level?** A hall is 200 standing
  *or* 120 seated, not both at once — so a happening may need to declare its layout
  before its capacity can be checked. Blocks the shape of Task 6. Carried from
  [Decision 0001](../decisions/0001-capacity-on-asset-and-happening.md).
- **Does a `pending` request hold the place while it waits?** If it does, an unanswered
  request blocks the room; if it does not, an approved request can find its slot gone.
  Most likely it holds, with an expiry — but the expiry length is a product decision.
  Blocks Task 17.
- **Does a lapsed centre's public calendar stay up?** Taking it down is leverage on a
  late-paying trust; leaving it up avoids punishing a community for an expired card.
  Blocks Task 2.
- **Multi-room happenings** — a fête across the hall and the car park. One happening
  with several rooms, or several linked happenings, changes the conflict check
  materially and is best settled before Task 9 is written.
- **Setup and teardown buffers.** If a buffer is part of the reservation it changes what
  counts as an overlap; if not, back-to-back bookings collide in reality while looking
  fine on screen. Also Task 9.
- **Public URL shape** — a path under the space, a per-centre slug, or a subdomain.
  Hard to reverse once a trustee prints it on a poster. Blocks Task 10.

---
*This document follows the https://specscore.md/plan-specification*
