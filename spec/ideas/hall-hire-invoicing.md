---
format: https://specscore.org/idea-specification
status: Draft
---

# Idea: Hall-hire invoicing for community trusts

**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Promotes To:** —
**Supersedes:** —
**Related Ideas:** —

## Problem Statement

How might we let a community trust turn the bookings it already holds into money it has actually collected, without becoming the accounting system that has to be right about VAT?

## Context

**First, a disambiguation, because "invoicing" means two unrelated things here.**

|                                          | Who bills whom                                      | Where it belongs                                |
| ---------------------------------------- | --------------------------------------------------- | ----------------------------------------------- |
| **A. Our billing of subscribers**        | We charge the trust $15/mo or $99/yr                | Stripe Billing, via `paymentus`. Not this Idea. |
| **B. The trust's billing of its hirers** | The hall charges the yoga teacher for four Tuesdays | **This Idea.**                                  |

**(A) is not really invoicing** — it is subscription billing, and it is bought
rather than built. Stripe issues the invoice, applies tax, emails the receipt,
retries the failed card and runs dunning; Stripe is the system of record and we
never hold an invoice at all. `sneat-co/paymentus` already carries
`stripeplumbing` (Stripe REST client, hosted Checkout, verified webhooks) and a
`subscriptions` module, so (A) is wiring. Per the standing rule, read paymentus
and coordinate through `docs/coordination/payment-rails.md` before touching any
payment surface — do not add a second Stripe client.

Everything below is **(B)**.

### Why this Idea exists at all

Every established competitor leads with it. Hallmaster, MIDAS, Bookteq,
MyHallWizard and LemonBooking all pitch invoicing, payments and recurring
hirers on their front pages; LemonBooking goes as far as naming charity
reporting. A trust that hires out a hall to fund its work has to bill for it,
so the category treats invoicing as table stakes rather than an upsell.

NoticeBoard.cc has none of it, and says so out loud in the segment-page FAQ
rather than implying otherwise.

### Prior art in the fleet: less than it looks

There are two Go types called `Invoice` in the fleet and **neither is an
accounting invoice**:

- `bookius/backend/vendorpay.Invoice` — `{CommitmentID, AmountCents, Currency, Description}`
- `paymentus/backend/paymentus.VendorPaymentInvoice` — the same four fields

Both are _payment requests_ — a "pay me this" object handed to a Telegram or
Stripe checkout. No invoice number, no line items, no issue date, no tax
treatment, no credit notes, no billing address. Useful for (A) and for taking a
card; **nothing to reuse for (B)**.

### The hard precondition nobody sees coming

An invoice needs a **price**, and a price needs a **rate card**. Today
NoticeBoard models rooms (Assetus `dwelling` assets) with no notion of what an
hour in them costs. Almost every real hall has several rates for the same room
— resident vs non-resident, charity vs commercial, peak vs off-peak, regular-
hirer discount, deposit, damage bond, kitchen surcharge. **Rates are a larger
and more opinionated modelling job than invoice documents are**, and they are
required before any tier below can compute a total.

## Recommended Direction

**Ship nothing here until Bookings ships, then start at Tier 0 and stop.**

The value chain is _availability → bookings → invoicing_. NoticeBoard is at
step 1: the shared calendar and rooms are live, Bookings is not. An invoicing
feature built now would have nothing to invoice from, because the bookings it
would read do not yet exist in the system. Building step 3 before step 2
produces a feature that cannot be demonstrated, let alone sold.

When it is time, the leverage is almost entirely in **Tier 0**, and Tier 0 is
deliberately not an invoicing system. The booking already knows room, hours,
hirer and rate; turning that into a per-hirer monthly statement, exported as
CSV or PDF for whatever the treasurer already uses, removes the _retyping_ —
which is the actual daily pain — while touching none of the parts that are
expensive because they are legally load-bearing. It makes no claim to be a
financial record, so it inherits none of a financial record's obligations.

The tiers below are a ladder, not a plan. Each is independently useful and
independently shippable, and it is entirely legitimate to stop after Tier 0
permanently. Tier 2 should only be entered if trusts ask for it _after_ using
Tier 1 — at which point it is a product decision about entering the accounting
market, not a feature request.

### Why invoicing is expensive — the seven reasons

1. **It is a financial record, not a document.** The PDF is an hour's work.
   The cost is that an issued invoice cannot be edited — you issue a credit
   note against it — and numbering must be sequential with no gaps. That makes
   the data model append-only and auditable, where ordinary software just lets
   someone fix a typo. This single constraint colours every other decision.

2. **VAT on hall hire is genuinely nasty, and worse for charities.** Room hire
   is normally _exempt_ as a licence to occupy land. It becomes standard-rated
   if the trust has opted to tax the building, if the hire includes catering,
   or if a sports let misses the series-of-lettings conditions. So _"is this
   booking VATable?"_ is not a checkbox: it depends on what is hired, to whom,
   how often, and a decision the trustees may have taken years ago. Get it
   wrong and a charity has a tax problem, and it will be blamed on the
   software. **This is the single biggest reason to stay out.** (Shape only —
   the rules need the trust's accountant, not us.)

3. **Recurring hirers and part-periods.** Yoga every Tuesday, invoiced monthly,
   less the week the hall was shut, term-time only, around bank holidays. This
   is scheduling and proration, not document generation, and it is where the
   engineering actually goes.

4. **Rate cards.** See the precondition above. Multiple rates per room, per
   hirer type, per time of day, plus deposits and bonds.

5. **Money movement is separately regulated.** Cards mean a provider, PCI
   scope, refunds and chargebacks. But most trusts are paid by BACS and cheque,
   so manual "mark as paid" and bank reconciliation matter more than checkout.

6. **Chasing.** Aged debtors, reminders, "who owes us money" — the report
   trustees actually ask for, and the one with the clearest financial return.

7. **It has to agree with their accounts.** Charities file annual accounts and
   the treasurer works in Xero, QuickBooks or a spreadsheet. Numbers that do
   not export cleanly _create_ double-entry work, and the treasurer then vetoes
   the tool. Being un-exportable is worse than being absent.

**The general principle:** invoicing is where software touches money and law.
If the calendar is wrong, someone is annoyed. If an invoice is wrong, there is
a tax liability, an unpaid debt, or a treasurer doing the work twice. The blast
radius is different in kind, which is why buyers weight it so heavily.

### The tiers

| Tier                      | What it is                                                                                                                                               | Rough size             | Obligations taken on                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------- |
| **0 — "What to invoice"** | Per-hirer monthly statement from bookings: room, hours, rate, total. CSV/PDF export. Explicitly _not_ an invoice — no number, no VAT line, no payment.   | Days, once rates exist | None. It is a report.                                                   |
| **1 — Real invoices**     | Sequential numbering, issue/void via credit note, invoice PDF, mark-as-paid, aged-debtor list. VAT rate set _manually_ per room or hirer, never derived. | Weeks                  | Immutability, numbering, retention. Still not a tax adviser.            |
| **2 — The full thing**    | VAT determination, online card payment, refunds, accounting-package integration, per-hirer price bands.                                                  | Months, then ongoing   | Tax correctness, PCI scope, reconciliation. A product in its own right. |

Tier 1's deliberate cheat is worth stating plainly: **the trust chooses the VAT
treatment, we only record it.** That keeps reason 2 on their side of the line,
where their accountant already is, and is the difference between weeks and
months.

## Alternatives Considered

**Build Tier 2 properly and compete head-on.** Rejected for now. It is the only
option that reaches feature parity with Hallmaster and LemonBooking, and it is
months of work whose hardest part (VAT for charity lettings) carries liability
we would be taking on behalf of customers who are less able to absorb it than
we are. It also inverts the sequencing: we would be building the third link of
a chain whose second link does not exist.

**Integrate an existing accounting API — push bookings straight into Xero or
QuickBooks as draft invoices.** Genuinely attractive, and a plausible Tier 1.5.
It sidesteps reasons 1, 5, 6 and 7 outright by letting the accounting package
be the accounting package. Rejected as the _first_ move only because it demands
per-provider OAuth, per-provider entity mapping and a support burden
proportional to the number of packages, before we know whether trusts want it.
Revisit immediately after Tier 0 — if Tier 0 users' first request is "can this
go into Xero", this becomes the answer rather than Tier 1.

**Do nothing, ever, and be explicit that we are a diary.** A real option, and
close to the current position. It keeps the product small and honest, and there
is a coherent version of NoticeBoard that competes on _not_ being an accounting
system. Rejected as a permanent stance only because reason 6 — knowing who owes
money — has obvious value to a trust and does not require being an accounting
system to deliver.

## MVP Scope

**Not in the MVP at all. This Idea is roadmap, not backlog** (founder,
2026-08-21).

When it is picked up, the first slice is **Tier 0 and nothing else**, and the
single job it nails is: _a booking secretary can see, without retyping
anything, what each hirer owes for last month._

Timebox: if Tier 0 cannot be demonstrated within a week of rates existing, the
rate model is wrong and that is the thing to fix, not the export.

Two hard entry conditions, both external to this Idea:

1. **Bookings ship first.** Nothing to invoice from until they do.
2. **Rooms carry rates.** See the precondition in Context — this is its own
   design job and probably its own Feature.

## Not Doing (and Why)

- Being the trust's system of record for accounts — their treasurer already has Xero, QuickBooks or a spreadsheet, and filed charity accounts must reconcile to it
- Automated VAT determination — hall hire is normally exempt but turns standard-rated on an option to tax, on catering, and on sports-let conditions; getting it wrong hands a charity a tax liability
- Card payments at Tier 0 or 1 — most trusts are paid by BACS and cheque, so 'mark as paid' matters more than a checkout

## Key Assumptions to Validate

| Tier           | Assumption                                                                                                                                                         | How to validate                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Must-be-true   | Retyping booking details into an invoice is a real, recurring chore for trusts — not something they already solved with a spreadsheet template they are happy with | Ask five booking secretaries what happens between "the yoga class ran" and "the money arrived". Listen for whether the retyping is the complaint or an afterthought.                       |
| Must-be-true   | Trusts will accept a statement that is explicitly _not_ an invoice, and issue the actual invoice themselves                                                        | Show a Tier 0 CSV/PDF mock to three treasurers and ask what they would do with it. If the answer is "nothing, I need a real invoice", Tier 0 has no value and the ladder starts at Tier 1. |
| Must-be-true   | We can stay out of VAT determination without being disqualified in evaluations                                                                                     | Check whether competitors' VAT handling is a bullet point or a decision driver. If prospects ask "does it handle our option to tax" in the first call, neutrality is not viable.           |
| Should-be-true | A rate card can be modelled simply enough to be worth it — a handful of named rates per room, not an arbitrary rules engine                                        | Collect the published hire rates of ten real halls and see how many fit "rate per room per hirer-type per peak/off-peak".                                                                  |
| Should-be-true | Aged debtors is the report trustees actually want, more than the invoice document itself                                                                           | Ask what the treasurer reports to the committee each month.                                                                                                                                |
| Might-be-true  | Trusts would rather push drafts into Xero/QuickBooks than have invoicing here at all                                                                               | Offer the Xero option alongside Tier 1 in a fake-door and see which is chosen.                                                                                                             |
| Might-be-true  | Online card payment would raise collection rates enough to matter                                                                                                  | Ask whether late payment is a chasing problem or a payment-method problem. Most trusts will say chasing.                                                                                   |

## SpecScore Integration

- **New Features this would create:**
  - `room-rates` — what an hour in a room costs, per hirer type and time band.
    A hard prerequisite for every tier, and probably the larger design job.
  - `hire-statements` — Tier 0. Per-hirer period statement derived from
    bookings; a report, explicitly not a financial record.
  - `hall-hire-invoices` — Tier 1, only if the assumptions above hold.
- **Existing Features affected:**
  - `spec/features/communitycentrum/rooms` — rooms gain rates.
  - Bookings (not yet specified) — statements read from it; it is the hard
    dependency.
- **Dependencies:**
  - **Bookings must ship first.** See the Roadmap.
  - `sneat-co/paymentus` for anything touching money movement — read it and use
    the coordination mailbox before writing a line of payment code.
  - `bookius` for the booking records themselves.

## Open Questions

1. **Which market's tax rules would Tier 2 have to be right about?** The
   landing publishes en, pl, fr and de. UK VAT on charity lettings is one
   problem; four jurisdictions is a different one entirely, and would likely
   push Tier 2 from "expensive" to "not worth it".
2. **Does a trust want one invoice per hirer per month, or one per booking?**
   Different data model, and the answer probably differs between a weekly
   regular and a one-off wedding hire.
3. **Deposits and damage bonds — in scope or out?** They are money that moves
   and comes back, which is closer to an escrow than an invoice line, and they
   appear on almost every real hall's rate card.
4. **Would the Xero/QuickBooks push (Tier 1.5) be better as a shared platform
   capability** than a NoticeBoard feature? Other Sneat products bill
   customers too; this may belong beside `paymentus` rather than here.

---
*This document follows the https://specscore.org/idea-specification*
