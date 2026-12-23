/**
 * Adapts this landing's copy layer to @sneat/astro's chrome contract: a
 * locale-independent SiteMeta (identity) and a per-locale SiteChrome (the words
 * the shared Header/Footer render). BaseLayout passes both down.
 *
 * Analytics is the shared package's silent, geo-gated GA4: `gaMeasurementId`
 * comes from PUBLIC_GA4_MEASUREMENT_ID and is empty until one is supplied, so
 * SeoHead renders no tag at all. `appRoutes` lists the root paths the Angular
 * SPA owns and that must NOT be localised.
 */
import type { SiteMeta, SiteChrome } from '@sneat/astro/config';
import { getCopy } from './copy';
import type { LangCode } from './languages';
import { techStackCopy } from './tech-stack';

/**
 * The full product name. `brand` deliberately excludes the TLD so the shared
 * Header and Footer can render ".cc" as its own accented span — see the Copy
 * contract — so anywhere the whole name is meant (SEO, JSON-LD, the copyright
 * line) it is composed here rather than re-typed as a literal that could drift.
 */
const fullName = (locale: LangCode): string => {
  const c = getCopy(locale);
  return `${c.site.brand}${c.site.tld}`;
};

export const siteMeta: SiteMeta = {
  name: fullName('en'),
  // Keep in step with astro.config `site:`.
  url: 'https://noticeboard.cc',
  // Fallback only. SiteMeta is locale-independent, so this line can only ever be
  // one language; BaseLayout passes the page locale's own seoDescription as
  // `siteDescription`, and that is what reaches the JSON-LD graph.
  description: getCopy('en').site.seoDescription,
  companyUrl: 'https://sneat.co',
  // The shared SeoHead renders @sneat/astro's GoogleAnalytics from this id:
  // consent denied by default and granted only outside the EEA/UK, no banner.
  // Empty until an id is supplied, and an empty id renders nothing at all, so
  // no tag loads and nothing is recorded. Set PUBLIC_GA4_MEASUREMENT_ID at
  // build time, or commit the id here as the default.
  gaMeasurementId: import.meta.env.PUBLIC_GA4_MEASUREMENT_ID ?? 'G-XNJN9D2PHT',
  favicon: '/favicon.svg',
  // App-route prefixes that must NOT be localised (Angular SPA under /app/).
  // @sneat/astro >=0.2.2 matches appRoutes by prefix on a "/" boundary, so
  // '/app' covers every /app/* href (e.g. /app/login) — no need to list each.
  appRoutes: ['/app'],
};

export function getChrome(locale: LangCode): SiteChrome {
  const c = getCopy(locale);
  return {
    brand: c.site.brand,
    tld: c.site.tld,
    nav: c.nav,
    cta: { href: '/app/login', label: c.site.navCta, labelShort: c.site.navCtaShort },
    footer: {
      tagline: c.footer.tagline,
      groups: [
        { title: c.footer.productTitle, links: c.footer.product },
        {
          title: c.footer.moreTitle,
          links: [...c.footer.more, { label: techStackCopy[locale].footerLabel, href: '/about/tech-stack/' }],
        },
      ],
      owner: fullName(locale),
      ecosystemHref: siteMeta.companyUrl,
      ecosystemLabel: c.footer.legal.link,
    },
    a11y: {
      skipToContent: c.a11y.skipToContent,
      brandHome: c.a11y.brandHome,
      primaryNav: c.a11y.primaryNav,
    },
  };
}
