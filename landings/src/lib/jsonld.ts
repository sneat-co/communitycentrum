/**
 * JSON-LD nodes passed to BaseLayout's `jsonld` prop, which @sneat/astro's
 * SeoHead appends to the site-wide @graph (Organization `#org`, WebSite `#site`).
 *
 * Structured data only — nothing here is rendered visibly. Every claim must be
 * live on the site: the offers below are the two plans on the pricing section
 * (US$15/month and US$99/year per centre, see i18n/copy/*.ts `pricing.tiers`).
 * Never add aggregateRating, review, or features that are not shipped.
 *
 * Every page URL carries a trailing slash, matching canonical URLs, the sitemap
 * and scripts/check-trailing-slashes.mjs (fragment-only suffixes like #pricing
 * are fine after the slash).
 */
import { localeHref, type LangCode } from '../i18n/languages';
import { siteMeta } from '../i18n/site';
import { techStackCopy } from '../i18n/tech-stack';

const SITE = siteMeta.url;

export type JsonLdNode = Record<string, unknown>;

/** Absolute canonical URL for a locale-independent route in a locale. */
export function absoluteLocaleUrl(locale: LangCode, route = '/'): string {
  const path = localeHref(locale, route);
  return SITE + (path.endsWith('/') ? path : `${path}/`);
}

/** Localized "Home" label, shared with the visible tech-stack breadcrumb. */
export function homeLabel(locale: LangCode): string {
  return techStackCopy[locale].home;
}

function offer(
  name: string,
  price: string,
  billingDuration: 'P1M' | 'P1Y',
  url: string,
): JsonLdNode {
  return {
    '@type': 'Offer',
    name,
    price,
    priceCurrency: 'USD',
    url,
    availability: 'https://schema.org/InStock',
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price,
      priceCurrency: 'USD',
      billingDuration,
    },
  };
}

export function softwareApplicationJsonLd(locale: LangCode, description: string): JsonLdNode {
  const pricingUrl = `${absoluteLocaleUrl(locale)}#pricing`;
  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE}/#app`,
    name: siteMeta.name,
    url: `${SITE}/`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: locale,
    description,
    publisher: { '@id': `${SITE}/#org` },
    offers: [
      offer('Monthly', '15', 'P1M', pricingUrl),
      offer('Annual', '99', 'P1Y', pricingUrl),
    ],
  };
}

export interface BreadcrumbItem {
  name: string;
  /** Absolute URL, with a trailing slash. */
  url: string;
}

export function breadcrumbListJsonLd(items: BreadcrumbItem[]): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Two-level breadcrumb: localized Home -> this page. */
export function pageBreadcrumbJsonLd(locale: LangCode, name: string, url: string): JsonLdNode {
  return breadcrumbListJsonLd([
    { name: homeLabel(locale), url: absoluteLocaleUrl(locale) },
    { name, url },
  ]);
}
