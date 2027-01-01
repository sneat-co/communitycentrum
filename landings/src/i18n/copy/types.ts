/**
 * The contract every locale must satisfy to render this landing.
 *
 * Why a copy layer at all, rather than per-locale page variants (IndexRu.astro,
 * IndexEs.astro…)? Because the homepage is a single page whose prose is
 * threaded through its markup — forking it per locale means maintaining N
 * copies of the layout to change N copies of the words, and every structural
 * fix has to land N times. So: one template, N copy modules.
 *
 * Keep the SHAPE stable across locales. Adding a field here is what forces every
 * locale to supply it; the type-checker is the only thing standing between you
 * and a half-translated page.
 *
 * Deleting a section you don't need is fine — remove it from this interface and
 * every locale module at the same time, and `astro check` will confirm you got
 * them all.
 */

/** A nav/footer link. `href` is locale-independent; pass it through localeHref. */
export interface LinkCopy {
  label: string;
  /** Either a page route ('/privacy') or a same-page anchor ('#features'). */
  href: string;
}

/** Icon keys rendered by components/Icon.astro. Adding one means adding a path there. */
export type IconName =
  | 'calendar'
  | 'rooms'
  | 'people'
  | 'bookings'
  | 'activities'
  | 'trophy'
  | 'stack'
  | 'community'
  | 'lock';

/**
 * A how-it-works step. No icon field: the steps are numbered in the markup, so
 * a locale cannot desynchronise the order from the artwork by picking a
 * different emoji. (This used to carry one, back when the page was emoji-led.)
 */
export interface StepCopy {
  title: string;
  text: string;
}

/** One row of the "this week at the centre" card. Illustrative, never real data. */
export interface WeekRowCopy {
  /** Short day label, e.g. "Mon". Translated — "Mon" is not a universal string. */
  day: string;
  time: string;
  what: string;
  room: string;
  /** At most one row per week should set this. */
  highlight?: boolean;
}

/**
 * A room type in the gallery. `photo` keys into src/data/photos.ts and is
 * locale-independent — the photograph does not change per language, only the
 * words describing it do.
 */
export interface RoomCopy {
  photo: 'mainHall' | 'sportsHall' | 'meetingRoom' | 'classroom' | 'kitchen' | 'studio';
  name: string;
  /** Capacity or facilities — one short line, not a paragraph. */
  detail: string;
}

export interface FeatureCopy {
  icon: IconName;
  title: string;
  /** The sentence under the title. */
  examples: string;
  /** 'live' renders the CTA; 'soon' renders a "coming soon" pill instead. */
  status: 'live' | 'soon';
  /** Only read when status is 'live'. */
  href?: string;
  /** Only read when status is 'live'. */
  cta?: string;
}

/**
 * A plain legal page: /{locale}/privacy/ and /{locale}/terms/ share this shape
 * and render through the same component (Legal.astro).
 *
 * CLAIMS DISCIPLINE — every string here must be true and checkable, IN EVERY
 * LANGUAGE. A translation is a fresh chance to promise something you don't do.
 * Tighten a claim in one locale, tighten it in all of them, same commit.
 */
export interface LegalPageCopy {
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  title: string;
  lede: string;
  /** Optional dated line. Terms want one; privacy generally doesn't. */
  updated?: string;
  sections: { title: string; body: string }[];
  /** The closing honesty note — and the honest admission it's a stub. */
  early: { title: string; body: string; linkLabel: string };
  back: string;
}

/**
 * One pricing card. Maps onto @sneat/astro's `PricingTier` in Home.astro —
 * the `id` and `href` are structural and live there; every WORD lives here.
 *
 * CLAIMS DISCIPLINE applies with full force. A price and a refund window are
 * the two most consequential promises on this site, and a translation is a
 * fresh chance to promise something we do not do. If a number changes, change
 * it in all four locales in the same commit.
 */
export interface PricingTierCopy {
  id: 'monthly' | 'yearly';
  name: string;
  /** Already-formatted display price, e.g. "$15/mo". */
  price: string;
  priceNote: string;
  features: string[];
  /** Optional ribbon, e.g. "Save $81 a year". */
  badge?: string;
  featured?: boolean;
  ctaLabel: string;
}

export interface Copy {
  /** Hero + shared CTA furniture. */
  site: {
    /**
     * Wordmark, WITHOUT the TLD. Usually NOT translated — a brand name is not
     * prose. Anywhere the full name is needed (SEO, JSON-LD, the footer's
     * copyright line) it is composed as `brand + tld` in i18n/site.ts.
     */
    brand: string;
    /**
     * The TLD span, rendered in the accent colour by the shared Header and
     * Footer. Required here, not optional: ".cc" carries the product's meaning
     * — community centre — and the landing leans on it.
     */
    tld: string;
    /**
     * The hero headline, in three parts so the highlight can sit in the MIDDLE
     * of the sentence rather than at its end.
     *
     * `headlineAccent` must be the words meaning "community centre" in this
     * language, and nothing else. It renders in the same colour as the ".cc" in
     * the wordmark, and that shared colour is the whole point: it is what shows
     * a reader that .cc stands for Community Centre. Highlighting a different
     * phrase here silently breaks the brand idea — the page will still look
     * fine, which is exactly why this comment exists.
     *
     * Either surrounding part may be empty if a language wants to open or close
     * on the highlighted words; the renderer trims the gaps.
     */
    headlineBefore: string;
    headlineAccent: string;
    headlineAfter: string;
    lede: string;
    /** Header button. */
    navCta: string;
    /**
     * Header button on narrow screens. Required, not optional: English verbs
     * are unusually short and every other locale will be longer, so the header
     * can't be tuned per language — it asks each locale for a short form.
     * Keep the verb, drop the object: "Sign in" / «Войти».
     */
    navCtaShort: string;
    ctaPrimary: string;
    ctaSecondary: string;
    /** The trust line under the hero CTAs. */
    microcopy: string;
    /** Default <title> and meta description for the home page. */
    seoTitle: string;
    seoDescription: string;
  };

  nav: LinkCopy[];

  howItWorks: { eyebrow: string; title: string; steps: StepCopy[] };

  /**
   * The problem, in the sentences people actually say.
   *
   * HONESTY — `notes` are archetypes of everyday friction, not testimonials.
   * They carry no speaker, no name and no centre. Adding one would turn this
   * section into a fabricated review, which is a different thing entirely from
   * an illustration. Keep them generic in every language.
   */
  pain: { eyebrow: string; title: string; notes: string[]; conclusion: string };

  /**
   * The card straddling the hero seam. HONESTY: `note` must keep saying, in
   * every language, that the rows are an example rather than a real centre's
   * week. Do not translate that disclaimer away.
   */
  week: {
    eyebrow: string;
    title: string;
    rows: WeekRowCopy[];
    /** Screen-reader prefix for the room column, e.g. "Room". */
    roomLabel: string;
    note: string;
  };

  rooms: { eyebrow: string; title: string; lede: string; items: RoomCopy[]; note: string };

  /**
   * Optional homepage section. Only locales that set it render the block, so a
   * French SEO section can land without rewriting the other languages.
   * Claims here must match what the signed-in app actually shows today.
   */
  planning?: {
    eyebrow: string;
    title: string;
    lede: string;
    items: { title: string; text: string }[];
    links: LinkCopy[];
  };

  /**
   * The full-bleed photographic bands. One line each — if a band needs a
   * paragraph it wants to be a section instead.
   */
  bands: { one: string; two: string };

  /**
   * `liveLabel` / `soonLabel` / `roadmapLabel` are the status-pill words. They
   * are here rather than in ServiceCard.astro because they were hardcoded
   * English there, which quietly published "Live now" onto every /pl/, /fr/ and
   * /de/ page.
   */
  features: {
    eyebrow: string;
    title: string;
    items: FeatureCopy[];
    liveLabel: string;
    soonLabel: string;
    roadmapLabel: string;
  };

  why: { eyebrow: string; title: string; tiles: { icon: IconName; title: string }[] };

  pricing: { eyebrow: string; title: string; note: string; tiers: PricingTierCopy[] };

  ctaBand: { title: string; text: string; cta: string };

  footer: {
    /** One line under the wordmark. */
    tagline: string;
    productTitle: string;
    product: LinkCopy[];
    moreTitle: string;
    more: LinkCopy[];
    /** Split so "Sneat platform" can be a link without HTML in the copy. */
    legal: { before: string; link: string; after: string };
  };

/**
 * A plain legal page: /{locale}/privacy/ and /{locale}/terms/ share this shape
 * and render through the same component.
 */
  /** /{locale}/privacy/ */
  privacyPage: LegalPageCopy;

  /** /{locale}/terms/ */
  termsPage: LegalPageCopy;

  /** Language switcher a11y label. */
  langLabel: string;

  /**
   * Strings only assistive tech ever reads. They translate too: a Russian
   * screen-reader user hitting "Skip to content" is being served an English
   * page they can't see.
   */
  a11y: {
    skipToContent: string;
    primaryNav: string;
    /** aria-label on the wordmark. */
    brandHome: string;
    productNav: string;
    moreNav: string;
  };
}
