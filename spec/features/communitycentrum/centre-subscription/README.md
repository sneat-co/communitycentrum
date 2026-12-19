---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: Centre subscription

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-subscription?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-subscription?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-subscription?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/communitycentrum/spec/features/communitycentrum/centre-subscription?op=request-change) |
**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

## Summary

Registering a community centre **includes taking the subscription**. The flow that
creates the `community-center` space ends by choosing a plan — **$15/month** or
**$99/year, both per centre, never per seat** — and completing payment setup through
Stripe Billing via `paymentus`. Until the subscription is active the centre is not
operational. There is no free trial: the risk reversal is the published money-back
guarantee, 30 days on monthly and 90 days on yearly. A lapsed subscription degrades
the centre's admin side to read-only while its **public pages stay up**; it never
deletes a trust's data. After a grace period a lapsed centre becomes **claimable** by
another member, so an abandoned centre does not hold its name for ever.

## Problem

Founder ruling: *centre registration should include payment subscription.* Registration
that stops at space creation manufactures a population of free tenants who must later
be chased into paying — a conversion problem invented at the moment of sign-up, and one
that lands on whoever is doing support rather than on the flow that created it.

Charging at registration is also the honest shape of this product. NoticeBoard is not
a consumer app that grows by free accounts; the buyer is a trust with a budget line and
a treasurer, and $15/month is a decision a trustee makes once, not a habit that forms
over a trial. Asking for it up front respects that and filters for real centres.

What must be right is the risk reversal. A trust cannot be asked to pay before it knows
whether its volunteers will use the thing. That is exactly what the money-back
guarantee is for — 30 days monthly, 90 days yearly — and it is only credible if
someone in support can actually issue the refund without engineering being involved.
An unhonourable guarantee is worse than none.

## Behavior

### Registration ends in a subscription

#### REQ: subscription-at-registration

Registering a centre MUST be a single flow whose final step is choosing a plan and
completing payment setup. The `community-center` space MAY be created before payment
completes, but the centre MUST NOT be operational until the subscription is active: a
centre without an active subscription MUST NOT accept happenings, rooms or bookings.
An abandoned registration MUST leave a resumable state, not a half-made centre the
user cannot find or finish.

### Two plans, both per centre

#### REQ: two-plans-per-centre

Exactly the two published plans MUST be offered — **$15 per month** and **$99 per
year** — priced **per centre**, with no per-seat, per-room or per-user component. A
centre with eight staff and twenty hiring groups MUST pay the same as one with two.
The prices shown in the registration flow MUST be the prices published on the landing
site; they MUST NOT diverge.

### The guarantee is operable

#### REQ: money-back-guarantee

A refund requested within **30 days** of the first payment on a monthly plan, or
**90 days** on a yearly plan, MUST be honoured in full. Issuing that refund MUST be
performable by support through the billing provider's own tooling, with no code change
and no engineering involvement. The applicable window and its expiry date MUST be
visible to the centre's admins.

### Billing is bought, not built

#### REQ: billing-via-paymentus

Subscription billing MUST go through Stripe Billing via `paymentus`. NoticeBoard MUST
NOT store card details, MUST NOT implement its own billing, dunning or proration
logic, and MUST NOT hold any PCI-scoped data. Payment details MUST be entered in the
provider's own surface.

### A lapsed centre degrades, never disappears

#### REQ: lapsed-centre-is-read-only

When a subscription lapses — failed payment past its retries, or cancellation — the
centre MUST become **read-only** on its admin side: existing happenings, rooms and
bookings remain readable and exportable, and new writes are refused with a message
naming the subscription as the cause. A lapse MUST NOT delete or hide the centre's
data, and reactivating the subscription MUST restore write access to the same centre.

The centre's **public surfaces MUST stay up** — the public venue calendar, the room
pages and the happening pages continue to serve, since the community did not lapse and
should not lose its noticeboard over an expired card. New bookings MUST be refused
while the centre is lapsed, with the refusal saying the centre is not currently taking
bookings rather than exposing the billing state to a visitor.

### Grace, then a takeover path

#### REQ: grace-then-claimable

A lapse MUST open a **grace period of two months** during which the existing owner
can restore the centre simply by paying, with no re-registration and no data
migration. When the grace period expires the centre MUST become **claimable**: another party may take
ownership of it by starting a new subscription, keeping the centre's rooms,
happenings, bookings and public URL intact, and the previous owner MUST lose owner
rights at that point. A claim MUST be restricted to **existing members of that centre**
by default; a claim by anyone else MUST require manual verification, because an
unverified open claim would let a stranger take over a named village hall. The centre's
admins and the claimant MUST each be told, in advance, the date the centre becomes
claimable.

### Admins can see and change the subscription

#### REQ: subscription-state-visible

A centre's admins MUST be able to see the current plan, price, state and next renewal
date, and MUST be able to change plan or cancel from within the centre. A pending
cancellation MUST show the date on which it takes effect.

## Acceptance Criteria

### AC: registration-completes-with-subscription (verifies REQ:subscription-at-registration)

**Scenario:** a trustee registers and pays in one sitting
**Given** a signed-in user registering a new community centre
**When** they supply the centre title, choose a plan and complete payment setup
**Then** the `community-center` space exists with an active subscription and the user lands inside an operational centre.

### AC: centre-not-operational-without-subscription (verifies REQ:subscription-at-registration)

**Scenario:** an abandoned registration
**Given** a registration where payment setup was not completed
**When** the user returns
**Then** the registration is resumable at the payment step, and until it is active the centre accepts no rooms, happenings or bookings.

### AC: prices-match-the-published-ones (verifies REQ:two-plans-per-centre)

**Scenario:** one price everywhere
**Given** the plans published on the landing site at $15/month and $99/year per centre
**When** a user reaches the plan step of registration
**Then** exactly those two plans and prices are offered, per centre, with no per-seat component.

### AC: refund-within-window (verifies REQ:money-back-guarantee)

**Scenario:** it did not suit the volunteers
**Given** a centre 20 days into a monthly subscription
**When** support issues a refund through the billing provider's tooling
**Then** the payment is refunded in full with no code change; and the same holds at day 80 of a yearly plan.

### AC: guarantee-window-visible (verifies REQ:money-back-guarantee)

**Scenario:** the trust can see its own safety net
**Given** an active subscription
**When** a centre admin opens the subscription view
**Then** the applicable guarantee window and its expiry date are shown.

### AC: no-card-data-in-noticeboard (verifies REQ:billing-via-paymentus)

**Scenario:** payment details never touch us
**Given** the payment step of registration
**When** a user enters card details
**Then** they are entered in the provider's surface and no card data is transmitted to or stored by NoticeBoard.

### AC: lapsed-centre-is-read-only (verifies REQ:lapsed-centre-is-read-only)

**Scenario:** a failed card does not cost a trust its calendar
**Given** a centre whose subscription has lapsed after failed payment retries
**When** an admin opens the centre
**Then** its rooms, happenings and bookings are readable and exportable, new writes are refused with the subscription named as the cause, and reactivating restores write access to the same data.

### AC: public-surfaces-survive-a-lapse (verifies REQ:lapsed-centre-is-read-only)

**Scenario:** the village keeps its noticeboard
**Given** a centre whose subscription has lapsed
**When** an unauthenticated visitor opens its public calendar, a room page and a happening page
**Then** all three serve as before; and attempting to book is refused with a message that the centre is not currently taking bookings, disclosing nothing about its billing.

### AC: grace-period-restores-by-paying (verifies REQ:grace-then-claimable)

**Scenario:** the treasurer's new card arrives
**Given** a lapsed centre still inside its grace period
**When** the owner pays
**Then** write access is restored to the same centre with no re-registration and no data migration, and the admins were shown the date the centre would become claimable.

### AC: claim-is-restricted-to-members (verifies REQ:grace-then-claimable)

**Scenario:** a stranger cannot take St Mary's Village Hall
**Given** a lapsed centre past its grace period
**When** an existing member of that centre starts a new subscription, and separately a non-member attempts to claim it
**Then** the member takes ownership with the rooms, happenings, bookings and public URL intact and the previous owner loses owner rights; and the non-member's claim requires manual verification rather than completing on its own.

### AC: admin-changes-plan (verifies REQ:subscription-state-visible)

**Scenario:** switching to yearly
**Given** a centre on the monthly plan
**When** an admin views the subscription and switches to yearly
**Then** the plan, price, state and next renewal date are shown throughout and reflect the change; a cancellation instead shows its effective date.

## Architecture & Dependencies

- **Billing** — Stripe Billing through `paymentus`; see
  [the invoicing idea](../../../ideas/hall-hire-invoicing.md), which distinguishes
  *our* invoicing of subscribers (this Feature, bought) from *their* invoicing of
  hirers (roadmap, hard, and not this).
- **Registration** — extends
  [centre-registration](../centre-registration/README.md); the space is still a Sneat
  space of type `community-center` and no parallel tenant model appears here either.
- **Gate** — "operational" is the condition every write-side Feature checks; the
  read-only degradation is deliberately compatible with
  [public-venue-calendar](../public-venue-calendar/README.md) remaining readable.

## Not Doing

- **A free trial.** The money-back guarantee is the risk reversal instead.
- **Charity, multi-centre or negotiated pricing** — see Open Questions.
- **Invoicing hirers**, rates, or taking booking payments — a different problem,
  documented separately.
- **Usage metering** of any kind. The price is flat per centre.
- **In-house dunning, proration or tax handling** — the provider's job.

## Open Questions

- **Are grace and claimable one boundary or two?** Founder answered "2 months"
  2026-08-21, which this Feature reads as a single two-month grace period after
  which the centre becomes claimable immediately. A separate, longer quiet period
  before takeover would need saying.
- **What happens to a claimable centre with no other members?** The member-only default
  has no one to claim it, so it stays lapsed indefinitely and holds its public URL. A
  manual verification route exists but has no trigger.
- **Multi-centre trusts.** A trust running three halls pays three subscriptions under
  the per-centre rule — correct, but a discount or a trust-level account may be worth
  offering before a competitor does.
- **Who in the trust holds the payment method**, and what happens when that trustee
  leaves — a genuinely common failure in volunteer organisations.
- **Charity pricing and VAT/tax treatment** across the locales the landing already
  serves (en/pl/fr/de).
- **Is the guarantee per centre or per customer** — a trust that registers, refunds
  and re-registers the same hall.

---
*This document follows the https://specscore.org/feature-specification*
