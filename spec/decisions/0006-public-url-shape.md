---
format: https://specscore.md/decision-specification
status: Draft
---

# Decision: Public pages live at /venue/<slug>

**Status:** Draft
**Date:** 2026-08-21
**Owner:** alex
**Tags:** routing,seo,cloudflare
**Source Idea:** —
**Supersedes:** —
**Superseded By:** —

## Context

A centre's public pages need an address a trustee can print on a poster, and the
choice is expensive to reverse once they have.

Five candidates were costed. `noticeboard.cc/space/community-center/7Hk2Qm9xLp/public`
works today and needs no routing work, but nobody can type or remember it. A bare
root slug — `noticeboard.cc/st-marys-village-hall` — is the shortest and is
genuinely blocked: `landings/worker.js` routes any unreserved bare path to the
Angular app, and every future marketing page would permanently claim a name some
centre might want. A subdomain, `st-marys-village-hall.noticeboard.cc`, reads as
the trust's own front door but needs wildcard DNS and TLS and makes every centre
start its search authority from zero.

Founder ruling 2026-08-21:

> `noticeboard.cc/venue/st-marys-village-hall` — we'll support custom domains later.

## Decision

**A centre's public pages live under `/venue/<slug>` on the main domain, and
custom domains are a later addition rather than a replacement.**

- The venue's public page is `noticeboard.cc/venue/<venue-slug>`.
- Rooms hang below it: `noticeboard.cc/venue/<venue-slug>/rooms/<room-slug>`, and
  happenings likewise, so the URL mirrors the asset tree from
  [Decision 0005](0005-venue-is-an-asset.md).
- `<venue-slug>` is claimed uniquely and is stable: it is what gets printed.
- `/venue` is added to the landing worker's reserved public paths, so it is served
  rather than falling through to the `/app` back-compat redirect.
- **Custom domains** — a trust's own `stmarysvillagehall.org.uk` pointing at us —
  are roadmap, and resolve to the same pages.

## Rationale

One domain keeps the search authority together. A centre's page inherits whatever
`noticeboard.cc` has earned, which matters most for exactly the centres least able
to do their own marketing — and it is the opposite of what a subdomain does, where
each new centre starts from nothing.

`/venue/` also names the thing correctly. It mirrors the venue asset, so the URL
and the model agree, and a reader can tell what a URL refers to without knowing the
product. A single-letter namespace would have been shorter and would have told
nobody anything.

Reserving a whole path segment is what makes the namespace safe. Slugs live under
`/venue/` and marketing pages live everywhere else, so neither can ever take a name
the other wanted — the failure that rules out the bare root slug.

Custom domains stay open because nothing here forecloses them: they are an
alias onto the same routes, added when a trust with its own website wants its own
front door, and priced accordingly.

## Declined Alternatives

### The existing space route

`noticeboard.cc/space/community-center/7Hk2Qm9xLp/public`. Zero routing work, and
available immediately. Lost because the opaque space ID is unprintable,
unmemorable and un-typeable, which defeats the purpose of a public address.

### A bare root slug

`noticeboard.cc/st-marys-village-hall`. The shortest possible. Lost twice over:
the landing worker routes unreserved bare paths to the Angular app, and sharing one
namespace between centres and marketing pages means every new page permanently
claims a name a centre might have wanted.

### A per-centre subdomain

`st-marys-village-hall.noticeboard.cc`. Reads as the trust's own. Lost on cost and
on SEO: wildcard DNS and TLS to operate, and search authority split per subdomain
so every centre starts from zero. A custom domain serves the same emotional need
better, and is now roadmap.

### A single-letter namespace

`noticeboard.cc/c/<slug>`. Shorter than `/venue/` and equally safe. Lost only on
legibility: `/venue/` says what the thing is, and the extra four characters cost a
poster nothing.

## Consequences at Decision Time

**Expected to follow:**

- `landings/worker.js` gains `/venue` in its reserved public paths, alongside the
  locale prefixes and `RESERVED_PAGES`.
- Venue slugs need unique claiming, a reserved-word list, and a rule for what
  happens when two St Mary's halls register.
- The URL hierarchy mirrors the asset tree, so a room's canonical URL is derivable
  rather than stored separately.

**Costs accepted:**

- Every centre's SEO is tied to the platform domain, so a reputational problem at
  `noticeboard.cc` reaches all of them.
- A slug is effectively permanent once printed; renaming needs a redirect that
  lives forever.

**Deliberately left open:** whether venue slugs are globally unique or scoped
somehow, and what a second "St Mary's Village Hall" gets offered.

## Observed Consequences

None observed yet.

## Affected Features

- `communitycentrum/public-venue-calendar` — the public URL shape.
- `communitycentrum/public-happening-page` — happening URLs hang below the venue.

---
*This document follows the https://specscore.md/decision-specification*
