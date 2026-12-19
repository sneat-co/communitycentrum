---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: Public happening page

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-happening-page?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-happening-page?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-happening-page?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/public-happening-page?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

Every published happening has its **own public page** at a stable, shareable URL: what
it is, when it runs (every occurrence of a series), which room it is in, who runs it,
how many places are left, and one clear call to action. The page carries Open Graph
and `Event` structured data so a link pasted into a village Facebook group or a
WhatsApp thread renders as a card rather than a naked URL.

## Problem

*An event for twenty people with two people in it is a sad thing to watch.* It is a
disappointment for the organiser who set out eighteen empty chairs, and a missed
evening for the neighbours who would have come if they had known. The room was
booked, the hall was warm, the money was spent — and the only thing missing was that
nobody could find out it was on.

Turnout fails at the sharing step. An organiser has nothing to post. A poster on the
noticeboard reaches whoever walks past it; a line in a calendar cannot be forwarded;
a URL that unfurls as a grey rectangle gets scrolled past. What the organiser needs is
one link that shows the photo, the date and the room, and that answers "is there still
room for us?" without a message to anyone.

This page is also where availability turns into attendance. Everything upstream —
calendar, rooms, capacity — tells a visitor the hall is free. This is the page that
tells them there is something worth coming to, and gives them the button.

## Behavior

### A shareable page per happening

#### REQ: happening-public-page

Every happening marked public MUST have its own page at a stable URL, readable without
authentication, showing at least: title, description, the room (linked to the room
page), the organiser or contact as the centre has chosen to publish it, and any
photographs. A recurring happening MUST show its upcoming occurrences and its term,
not merely the next one. A happening that is not public MUST NOT have a reachable
page.

### Places remaining

#### REQ: remaining-capacity

Where a happening is bookable, the page MUST show the places remaining for each
`(unit, kind)` pair that has an **effective limit** — the lower of the room's capacity
resolved under the happening's layout and the happening's own value, per
[Decision 0001](../../../decisions/0001-capacity-on-asset-and-happening.md) — phrased
in words ("12 of 20 places left"). When the remaining count for a pair is zero the
page MUST say **Full** for that pair and MUST NOT offer a booking action for it. A
pair with no stated limit MUST show no count rather than an invented one.

### The link unfurls

#### REQ: share-metadata

The page MUST carry Open Graph and Twitter card metadata (title, description, image,
URL) and `Event` JSON-LD structured data including start/end, location naming the room
and the centre, and offer availability where the happening is bookable. A link pasted
into a social or messaging app MUST render as a card with the happening's photograph.

### One call to action

#### REQ: cta-to-booking

A bookable happening's page MUST carry exactly one primary call to action, leading
into [slot-booking](../slot-booking/README.md) for that happening, and MUST state the
applicable booking policy — who may book, what is required, how long a request is held
— in plain words before that action
([booking-policy](../booking-policy/README.md)). A happening that is
not bookable MUST instead state plainly how to enquire — the centre's published
contact route — rather than showing a disabled button or nothing at all.

## Acceptance Criteria

### AC: visitor-sees-happening-page (verifies REQ:happening-public-page)

**Scenario:** a neighbour follows a link from a poster
**Given** a published happening in the Studio with a description and a photo
**When** an unauthenticated visitor opens its URL
**Then** the title, description, date and time, photo and the linked room name are shown, with no sign-in prompt.

### AC: recurring-shows-occurrences (verifies REQ:happening-public-page)

**Scenario:** a weekly class shows its run
**Given** a happening recurring weekly for twelve weeks
**When** a visitor opens its page
**Then** the upcoming occurrences and the end of the series are shown, not just the next date.

### AC: private-happening-has-no-page (verifies REQ:happening-public-page)

**Scenario:** a private booking is not published
**Given** a happening not marked public
**When** its URL is requested by an unauthenticated visitor
**Then** no happening detail is returned.

### AC: remaining-places-shown (verifies REQ:remaining-capacity)

**Scenario:** the effective limit is the lower of the two
**Given** a hall resolving to 120 sitting under the happening's layout, a happening declaring `{human, sitting, 20}`, and 8 places taken
**When** a visitor opens the happening page
**Then** it reads "12 of 20 places left", using the happening's lower limit and not the hall's 120.

### AC: full-happening-shows-full (verifies REQ:remaining-capacity)

**Scenario:** no places left
**Given** a happening whose effective `{human, sitting}` limit is fully taken
**When** a visitor opens the page
**Then** it says Full for that pair and offers no booking action for it.

### AC: pasted-link-renders-card (verifies REQ:share-metadata)

**Scenario:** the organiser shares it in a group chat
**Given** a published happening with a photograph
**When** its URL is fetched by a link-preview crawler
**Then** Open Graph tags and `Event` JSON-LD are present, naming the room and centre as location and carrying the photograph as the preview image.

### AC: non-bookable-says-how-to-enquire (verifies REQ:cta-to-booking)

**Scenario:** not everything is bookable online
**Given** a published happening that is not bookable
**When** a visitor opens its page
**Then** the centre's published enquiry route is stated in words, and no disabled booking button is shown.

## Architecture & Dependencies

- **Happening** — Calendarius, room-bound per
  [room-bound-happenings](../room-bound-happenings/README.md).
- **Effective limit** — `min()` over matching `(unit, kind)` pairs from
  [room-capacity](../room-capacity/README.md); *taken* counts come from confirmed
  bookings ([slot-booking](../slot-booking/README.md)).
- **Public read** — same anonymous-read posture as
  [public-venue-calendar](../public-venue-calendar/README.md).
- **Structured data** — `Event` JSON-LD, matching the `FAQPage` JSON-LD already
  shipped on the landing's segment pages.

## Not Doing

- **Ticketing or payment on the page** — see
  [the invoicing idea](../../../ideas/hall-hire-invoicing.md); money is roadmap.
- **A public attendee list**, or showing who has booked.
- **RSVP without booking** — a second, weaker commitment path to maintain.
- **Comments, reviews or discussion** on the happening.
- **Automatic cross-posting** to Facebook or WhatsApp. The page is shareable; sharing
  it stays a human act.

## Open Questions

- **Is the organiser's contact public by default?** Village-hall organisers are often
  private individuals; publishing a name and mobile by default is a privacy decision,
  not a layout one.
- **How many occurrences** of a long series to list before collapsing, and whether
  each occurrence deserves its own URL (better for sharing "this Thursday", worse for
  duplicate content).
- **Does "places left" leak anything** a centre would rather not publish — a class
  that is visibly empty may become emptier.

---
*This document follows the https://specscore.org/feature-specification*
