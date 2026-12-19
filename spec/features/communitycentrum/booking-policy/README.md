---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: Booking policy

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/booking-policy?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/booking-policy?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/booking-policy?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/booking-policy?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

A **booking policy** answers three questions about a bookable thing, and is
configured per asset with a per-happening override:

- **Who may book it** — any registered user, or only contacts of named types or
  groups (residents, member organisations, affiliated clubs).
- **How long a pending booking holds the slot** — an explicit hold duration,
  **48 hours by default and configurable by the centre**, after which an undecided
  request expires and the time returns to the pool.
- **What a booking requires before it is confirmed** — nothing, a manager's
  approval, a deposit, or both.

This replaces the bare `automatic`-or-`request` switch, which could not express
the three things a trust actually cares about.

## Problem

A centre admin will not accept a system that takes the decision away from them,
and will not accept one that makes them decide everything either. The toddler
group and the regular yoga class should book themselves; a wedding, an
eighteenth, anything involving a bar should land as a request a trustee looks at.
A binary switch per room gets that half right and then falls over, because the
real rules are not about the room alone — they are about **who is asking** and
**what they are being asked for up front**.

Trusts routinely price and permit by relationship: parish residents may book the
hall, outside commercial hirers may not without a conversation, affiliated clubs
have standing access. Expressed only as "request approval", every one of those
becomes a manual triage the volunteer has to do again every week.

The hold duration is the quiet one, and it is the question with no safe default.
If a pending request holds the slot, one unanswered request blocks the hall for
whoever asks next — and requests go unanswered, because the person approving them
is a volunteer. If it does not hold, an approved request can find its slot gone,
which is worse: the trust has said yes to something it cannot deliver. The only
sound answer is that it holds, visibly, for a stated time.

Deposits belong here for the same reason approval does — they are a **condition
on confirmation**, not a payment feature. Recording that a deposit is required,
and that a human confirmed it arrived, is useful long before any card is taken.

## Behavior

### A policy per asset, overridable per happening

#### REQ: policy-per-asset-and-happening

A booking policy MUST be declarable on the **venue** and inherited by its rooms,
which MAY override it individually
([Decision 0005](../../../decisions/0005-venue-is-an-asset.md)); each bookable
happening MAY in turn override the asset's for that happening. Absence MUST mean
inherit, never "no policy", and a surface showing an inherited policy MUST say so
and name where it came from. Where a basket spans
several assets ([Decision 0003](../../../decisions/0003-basket-of-assets.md)), the
**strictest** applicable policy MUST govern the whole basket — the most
restrictive eligibility, the shortest hold, and the union of all requirements —
so that no item is committed on easier terms than its own asset allows.

### Who may book

#### REQ: eligibility

A policy MUST express eligibility as either **any registered user** or **named
contact types or groups**. Where a visitor is not eligible, the booking action
MUST NOT be offered, and the reason MUST be stated in terms the visitor can act on
("bookable by parish residents — contact the centre") rather than as a bare
refusal. Eligibility MUST be evaluated at submit as well as at display, so a
policy change between the two cannot let an ineligible booking through.

### How long a pending booking holds

#### REQ: hold-duration

A policy MUST carry an explicit **hold duration** for pending bookings,
configurable by the centre and defaulting to **48 hours**. A pending
booking MUST reserve its slot for that duration, so no one else may take it while
a decision is outstanding. On expiry the pending booking MUST lapse, the slot MUST
return to the pool automatically, and **both** the visitor and the centre MUST be
told it lapsed. The remaining hold time MUST be visible to the visitor and to the
approving admin. A **draft basket MUST NOT hold anything** — holding begins at
submit, not at assembly.

### What a booking requires

#### REQ: requirements

A policy MUST state what a booking requires before it is confirmed: **nothing**
(confirmed on submit), **approval** by a centre admin, **a deposit**, or both.
Where approval is required the booking MUST be created pending and MUST become
confirmed or declined only by an explicit admin decision. Where a deposit is
required the booking MUST NOT confirm until the deposit is recorded as received;
until card payment exists this MUST be satisfiable by an admin marking it
received, so the requirement is usable before the money work lands. Where both are
required, both MUST be satisfied.

### The policy is visible before it bites

#### REQ: policy-is-disclosed

A bookable asset's or happening's public surface MUST state its policy in plain
words before a visitor starts — who may book, what is required, and how long a
request is held — rather than surfacing it as a refusal at submit.

## Acceptance Criteria

### AC: strictest-policy-governs-a-basket (verifies REQ:policy-per-asset-and-happening)

**Scenario:** the kitchen's rules apply to the whole hire
**Given** a basket holding a hall that anyone may book and a kitchen that requires approval
**When** the basket is committed
**Then** the whole booking requires approval, and no part of it is confirmed on submit.

### AC: happening-overrides-asset-policy (verifies REQ:policy-per-asset-and-happening)

**Scenario:** the toddler group books itself in a hall that otherwise needs approval
**Given** a hall whose policy requires approval and a happening on it whose policy requires nothing
**When** a visitor books a place at that happening
**Then** it is confirmed on submit.

### AC: ineligible-visitor-is-told-why (verifies REQ:eligibility)

**Scenario:** a non-resident meets a residents-only hall
**Given** an asset bookable only by contacts of type "parish resident"
**When** a visitor who is not one views it
**Then** no booking action is offered and the reason is stated with a way to act on it, not as a bare refusal.

### AC: eligibility-checked-at-submit (verifies REQ:eligibility)

**Scenario:** the rules changed while the form was open
**Given** a visitor who was eligible when the page loaded and is not at submit
**When** they submit
**Then** the booking is refused and no reservation is written.

### AC: pending-booking-holds-the-slot (verifies REQ:hold-duration)

**Scenario:** a request under consideration is not double-sold
**Given** a pending booking on a slot holding for the centre's configured duration
**When** a second visitor tries to take the same slot
**Then** it is unavailable to them, and the first visitor and the approving admin can both see the remaining hold time.

### AC: hold-defaults-to-48-hours (verifies REQ:hold-duration)

**Scenario:** a sensible default the centre can change
**Given** a centre that has configured no hold duration
**When** a pending booking is created
**Then** it holds for 48 hours; and setting the venue's hold to 24 hours changes it for every room that has not overridden it.

### AC: hold-expires-and-releases (verifies REQ:hold-duration)

**Scenario:** the volunteer never got to it
**Given** a pending booking whose hold has elapsed with no decision
**When** the hold expires
**Then** the booking lapses, the slot is available again with no admin action, and both the visitor and the centre are told it lapsed.

### AC: draft-basket-holds-nothing (verifies REQ:hold-duration)

**Scenario:** browsing does not block the hall
**Given** a visitor assembling a basket containing a Saturday slot
**When** they leave without submitting
**Then** the slot was never reserved and remains available throughout.

### AC: deposit-required-blocks-confirmation (verifies REQ:requirements)

**Scenario:** no deposit, no confirmation
**Given** an asset whose policy requires a deposit
**When** a visitor submits a booking and an admin later marks the deposit received
**Then** the booking is not confirmed on submit, and becomes confirmed only once the deposit is recorded.

### AC: approval-and-deposit-both-required (verifies REQ:requirements)

**Scenario:** both conditions hold
**Given** an asset requiring both approval and a deposit
**When** only one is satisfied
**Then** the booking stays pending until both are.

### AC: policy-stated-before-booking (verifies REQ:policy-is-disclosed)

**Scenario:** no surprises at submit
**Given** an asset bookable by residents only, requiring approval, held for 48 hours
**When** a visitor opens its public page
**Then** all three are stated in plain words before any booking action.

## Architecture & Dependencies

- **This Feature is now a platform capability, and NoticeBoard is its first
  consumer** —
  [Decision 0007](../../../decisions/0007-booking-model-is-a-platform-capability.md)
  and, upstream,
  [`backstage/RESERVATION-MODEL.md`](https://github.com/sneat-co/backstage/blob/main/RESERVATION-MODEL.md)
  (ADR 0023). `REQ:requirements` is the shared confirmation primitive that four
  existing `ConfirmationMode` types converge on; `REQ:eligibility` becomes the
  `contact-type` and `contact-group` entries of an extensible constraint list
  that also carries `age-min`, `age-max` and `gender` for schools, clubs and
  gaming venues. Nothing below changes; ownership does. Enforcement is
  server-side in Calendarius, inside the transaction that writes the booking.
- **Decision** —
  [0003 A booking is a basket of assets](../../../decisions/0003-basket-of-assets.md);
  the strictest-wins rule exists because a basket commits whole or not at all.
- **Prior art** — Bookius' `BookingConfirmationMode`
  (`automatic`/`manual`/`request`) is persisted today and then ignored; this
  Feature is the superset that has to be honoured. See
  [slot-booking](../slot-booking/README.md).
- **Contacts** — eligibility by contact type or group reads the Contactus
  extension through its contract service; roles are group-scoped per the platform
  model.
- **Deposits** — deliberately modelled as a *condition*, satisfiable manually, so
  it does not block on the rates and payments work described in
  [the invoicing idea](../../../ideas/hall-hire-invoicing.md).

## Not Doing

- **Taking the deposit by card** — recording that one is required and received is
  in; charging for it is the money work.
- **Deposit amounts and refund rules** — these need rates first.
- **Per-hirer negotiated terms** or contracts.
- **Cancellation windows** — related, but a separate question from what it takes
  to confirm.
- **Approval routing or escalation** — one queue, any centre admin, in this slice.

## Open Questions

- **Who may approve** — any centre admin, or a nominated role? Nominating one
  concentrates the delay on one person; not nominating means nobody owns the queue.
- **Does a lapsed hold notify anyone earlier** — a nudge before expiry, or only the
  obituary afterwards?
- **What must a hirer supply** beyond identity — expected numbers, purpose of hire,
  whether alcohol is served? A trust's insurance often turns on the answers, which
  makes these fields part of eligibility rather than decoration.

---
*This document follows the https://specscore.org/feature-specification*
