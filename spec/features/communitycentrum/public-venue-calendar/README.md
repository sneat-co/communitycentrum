---
format: https://specscore.md/feature-specification
status: Draft
---

# Feature: Public venue and room calendars

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-venue-calendar?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-venue-calendar?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-venue-calendar?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-venue-calendar?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

A centre has a **public calendar** — readable with no account, no sign-in and no
phone call — showing what is on and, just as importantly, what is free. Every room
also has its **own public page** carrying its photos, its typed capacity, its
facilities and a calendar filtered to that room. Free/busy is *derived* from the room
reservations created by
[room-bound-happenings](../room-bound-happenings/README.md), never maintained as a
second copy, so the public view cannot drift from the truth.

## Problem

This is the feature the product's headline promise names: *the hall is free, but the
person who knows it is free is not*. A centre's availability lives in one volunteer's
head or one shared spreadsheet, so every "is the hall free on the 14th?" routes
through that person — and each hop costs a day, most of a hirer's patience, and
sometimes the booking. An hour nobody could confirm is income the trust never earned,
and for a charitable trust that hire income funds the actual work.

A private calendar behind a login does not solve it, because the person asking is not
a member of anything. The enquirer is a stranger with a birthday party in mind. If
they must create an account to find out whether Saturday is free, they will phone the
next hall on the list instead.

The second half is the room page. "The Studio" means nothing to someone who has never
been in the building; a hirer wants to know it seats forty, has a sprung floor and a
kettle, and that it is free a week on Thursday. Today they must ask. Competitors —
Hallmaster, MIDAS, Bookteq — all publish this, which is why the category term is
*booking system* and why a centre without a public calendar looks shut.

## Behavior

### The centre's public calendar

#### REQ: public-venue-calendar

A centre MUST have a public calendar at a stable URL, readable **without
authentication**, showing the happenings of every room in the centre. Each entry MUST
name its room and link to that room's page. The calendar MUST offer at least a month
and a week view, and MUST render correctly on a phone, which is where a hirer looking
at a poster's QR code will open it.

### Each room has a public page

#### REQ: public-room-page

Each room MUST have its own public page showing the room's name, its photographs where
present, its **capacity rendered as layouts, in words** (see
[room-capacity](../room-capacity/README.md)), its facilities, and a calendar filtered
to that room alone. The page MUST also answer *when can I have it?* — showing the
room's **bookable time**, derived from its published availability minus existing
reservations minus buffers (see
[room-availability](../room-availability/README.md)) — and MUST state its booking
policy in plain words before offering any booking action (see
[booking-policy](../booking-policy/README.md)). A room that has published no
availability MUST say it is not currently bookable rather than appearing endlessly
free. The page MUST be reachable from the centre's public calendar and from any
happening held in that room.

### Published happenings, private detail

#### REQ: published-vs-private

Only happenings the centre has marked **public** MUST show their detail. A happening
that is not public MUST still occupy its slot in the public calendar, shown as
**Busy** with its time and no other detail — no title, no organiser, no description.
Availability MUST remain truthful when detail is withheld: a private booking makes the
room unavailable and the public calendar MUST say so.

### Availability is derived, never stored twice

#### REQ: availability-is-derived

Free/busy on every public surface MUST be computed from the room's published
availability and the reservations held against it in Calendarius, and every time shown
as an event MUST be the happening's **published window**, never its buffered
reservation window
([Decision 0004](../../../decisions/0004-setup-teardown-buffers.md)). NoticeBoard MUST NOT maintain a separate availability record, cache that
can go stale without invalidation, or manually-edited "available" flag. A change to a
happening MUST be reflected in the public calendar without any further admin action.

## Acceptance Criteria

### AC: visitor-sees-venue-calendar (verifies REQ:public-venue-calendar)

**Scenario:** a stranger checks what is on
**Given** a centre with happenings across several rooms and a visitor with no account
**When** the visitor opens the centre's public calendar URL
**Then** the happenings are listed in month and week views, each naming and linking to its room, with no sign-in prompt at any point.

### AC: visitor-sees-room-page (verifies REQ:public-room-page)

**Scenario:** a hirer sizes up a room
**Given** a Studio with photos, a fixed capacity of 40 seated, facilities recorded, published availability and a residents-only policy
**When** an unauthenticated visitor opens the Studio's public page
**Then** the page shows the photos, "40 seated", the facilities, a calendar containing only the Studio's happenings, its bookable time, and its booking policy in plain words.

### AC: unpublished-room-says-not-bookable (verifies REQ:public-room-page)

**Scenario:** an empty diary is not an open door
**Given** a room with no published availability
**When** a visitor opens its page
**Then** it says the room is not currently bookable, rather than showing every hour as free.

### AC: private-happening-shows-as-busy (verifies REQ:published-vs-private)

**Scenario:** availability without disclosure
**Given** a private booking of the Main Hall on Saturday afternoon
**When** an unauthenticated visitor views the public calendar for that Saturday
**Then** the Main Hall shows as Busy for that span with its time, and the title, organiser and description are absent from the page and from its underlying response.

### AC: buffers-never-shown-as-the-event (verifies REQ:availability-is-derived)

**Scenario:** the event does not start at 13:45
**Given** a happening published 14:00–17:00 in a room with 15 minutes of setup and teardown
**When** a visitor views the public calendar and the room page
**Then** both show 14:00–17:00, and the buffered reservation window appears nowhere as part of the event.

### AC: public-calendar-follows-edits (verifies REQ:availability-is-derived)

**Scenario:** the public view cannot drift
**Given** a happening shown on the public calendar
**When** an admin moves it to a different room and time
**Then** the public calendar reflects the move on next load with no separate publish or refresh step, and the vacated slot shows as free.

### AC: room-calendar-is-filtered (verifies REQ:public-room-page)

**Scenario:** a room page shows only its own bookings
**Given** a centre whose Main Hall and Studio are both busy on Tuesday evening
**When** a visitor opens the Studio's page
**Then** only the Studio's Tuesday happening appears.

## Architecture & Dependencies

- **Source of truth** — Calendarius room reservations from
  [room-bound-happenings](../room-bound-happenings/README.md); see
  [Decision 0002](../../../decisions/0002-bookings-are-happenings.md).
- **Rooms** — Assetus `dwelling` assets via `AssetService`
  ([rooms](../rooms/README.md)); capacity rendering from
  [room-capacity](../room-capacity/README.md).
- **Anonymous read needs a server-side endpoint.** Firestore rules are read-only
  *and* membership-gated, so an unauthenticated browser cannot read a centre's
  happenings directly — every requirement here is blocked on a server-side public read
  endpoint that exposes rooms, published happenings and derived free/busy, applying the
  published-vs-private split at the source rather than filtering client-side.
- **Anonymous read** — public surfaces are read without a session. This does not
  conflict with the signup-at-submit principle, which governs *writes*: filling in a
  form is anonymous, submitting one is not. Anonymous **auth** is still not used.
- **Entry points** — the happening page
  ([public-happening-page](../public-happening-page/README.md)) links back to the room
  page, and the booking flow ([slot-booking](../slot-booking/README.md)) starts here.

## Not Doing

- **iCal / Google Calendar subscription feeds** — roadmap, not this slice.
- **An embeddable widget** for the trust's own WordPress site.
- **Cross-centre search** ("halls near me for 150 on the 14th").
- **A public list of who booked what** beyond the published happening detail.
- **Editing anything from the public surface** — it is read-only; writes go through
  [slot-booking](../slot-booking/README.md).

## Open Questions

- **URL shape** — hard to reverse once a trustee prints it on a poster, and it decides
  whether room pages can be indexed sensibly. Five candidates, with what each costs:

  | | Example | Verdict |
  |---|---|---|
  | **A** | `noticeboard.cc/space/community-center/7Hk2Qm9xLp/public` | Zero new routing, works today. Opaque ID — unprintable, unmemorable, un-typeable. |
  | **B** | `noticeboard.cc/c/st-marys-village-hall`<br>`…/c/st-marys-village-hall/rooms/main-hall` | Printable; one domain so SEO authority stays together; `/c/` cannot collide with the locale prefixes or `RESERVED_PAGES` in `landings/worker.js`. Needs one worker rule. **Recommended.** |
  | **C** | `noticeboard.cc/st-marys-village-hall` | Shortest, and genuinely blocked: the worker routes any unreserved bare path to the Angular app, and every future marketing page would permanently steal a name a centre might want. |
  | **D** | `st-marys-village-hall.noticeboard.cc` | Feels like the trust's own. Needs wildcard DNS and TLS, and splits SEO authority — every centre starts from zero instead of inheriting the domain's. |
  | **E** | `stmarysvillagehall.org.uk` → us | What a trust with an existing website eventually wants. A later paid add-on, and **compatible with B** rather than an alternative to it. |

  The real decision is B versus D, and it turns on whether a centre's page should
  inherit `noticeboard.cc`'s search authority (B) or read as the trust's own front
  door (D). B keeps the option of E open at no cost.
- **Should room pages be search-indexed?** A `/village-hall-booking-system`-style
  landing page ranks for the category; an indexed room page ranks for the building's
  own name, which is what a local actually searches. Different intents, both real.
- **Timezone and DST display** for a centre whose visitors are all local but whose
  Sneat account may not be.
- **How far ahead** does the public calendar show, given a twelve-month recurring
  series is normal for a village hall?
