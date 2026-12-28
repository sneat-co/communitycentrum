/**
 * After `astro build`, verify the JSON-LD structured data in every built
 * marketing page in dist/ (excluding the Angular app under app/ and the
 * unlisted standalone public/caherconlish.html demo).
 *
 *   - every page has at least one `application/ld+json` script that parses;
 *   - home pages (index.html, pl/, fr/, de/) include a SoftwareApplication
 *     with Offer entries for 15 USD (monthly) and 99 USD (annual), and no
 *     aggregateRating or review anywhere in the page's JSON-LD;
 *   - segment pages (/en/*-booking-system/) include FAQPage and BreadcrumbList;
 *   - every non-home marketing page includes a BreadcrumbList;
 *   - every BreadcrumbList item URL is an absolute https://noticeboard.cc URL
 *     ending in a trailing slash, and the last item is the page's canonical;
 *   - every URL-valued field in JSON-LD on noticeboard.cc (other than the
 *     site-level Organization/WebSite `url`, which predates this check) ends
 *     in a trailing slash before any #fragment, matching canonical URLs.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const SITE = 'https://noticeboard.cc';
const HOMES = new Set(['index.html', 'pl/index.html', 'fr/index.html', 'de/index.html']);

function walkHtml(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const rel = relative(dist, full).replace(/\\/g, '/');
    if (statSync(full).isDirectory()) {
      if (rel === 'app') continue;
      walkHtml(full, out);
    } else if (entry.endsWith('.html') && rel !== 'caherconlish.html') {
      out.push(rel);
    }
  }
  return out;
}

function nodesOf(data) {
  const roots = Array.isArray(data) ? data : [data];
  const out = [];
  for (const root of roots) {
    if (root && Array.isArray(root['@graph'])) out.push(...root['@graph']);
    else out.push(root);
  }
  return out;
}

function hasType(node, type) {
  const t = node?.['@type'];
  return Array.isArray(t) ? t.includes(type) : t === type;
}

/** Collect BreadcrumbList nodes, including ones nested as a `breadcrumb` property. */
function breadcrumbsOf(nodes) {
  const out = [];
  for (const n of nodes) {
    if (hasType(n, 'BreadcrumbList')) out.push(n);
    else if (n?.breadcrumb && hasType(n.breadcrumb, 'BreadcrumbList')) out.push(n.breadcrumb);
  }
  return out;
}

function containsKey(value, keys) {
  if (Array.isArray(value)) return value.some((v) => containsKey(v, keys));
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (keys.includes(k)) return true;
      if (containsKey(v, keys)) return true;
    }
  }
  return false;
}

const SITE_LEVEL = new Set(['Organization', 'WebSite']);
function collectUrls(value, owner, out) {
  if (Array.isArray(value)) {
    for (const v of value) collectUrls(v, owner, out);
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'string' && (k === 'url' || k === 'item' || k === '@id') && isSiteUrl(v)) {
      if (k === 'url' && SITE_LEVEL.has(owner)) continue;
      if (k === '@id' && v.includes('#')) continue;
      out.push({ key: k, url: v });
    } else if (typeof v === 'object') {
      collectUrls(v, owner, out);
    }
  }
}

/** True only when `value` is an absolute URL whose origin is exactly SITE. */
function isSiteUrl(value) {
  try {
    return new URL(value).origin === SITE;
  } catch {
    return false;
  }
}

function hasTrailingSlash(url) {
  const u = new URL(url);
  return u.pathname.endsWith('/');
}

const failures = [];
const rows = [];
const pages = walkHtml(dist).sort();

for (const rel of pages) {
  const html = readFileSync(join(dist, rel), 'utf8');
  const fail = (msg) => failures.push(`${rel}: ${msg}`);
  const scripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  if (!scripts.length) {
    fail('no application/ld+json script');
    continue;
  }
  const nodes = [];
  let parsed = true;
  for (const m of scripts) {
    try {
      nodes.push(...nodesOf(JSON.parse(m[1])));
    } catch (err) {
      parsed = false;
      fail(`invalid JSON-LD: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  if (!parsed) continue;

  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical) fail('no canonical');

  const apps = nodes.filter((n) => hasType(n, 'SoftwareApplication'));
  const crumbs = breadcrumbsOf(nodes);
  const faqs = nodes.filter((n) => hasType(n, 'FAQPage'));
  const isHome = HOMES.has(rel);
  const isSegment = /^en\/[a-z-]+-booking-system\/index\.html$/.test(rel);
  const isComparison = rel === 'en/noticeboard-vs-hallmaster/index.html';

  if (containsKey(nodes, ['aggregateRating', 'review', 'reviews'])) {
    fail('unexpected aggregateRating/review in JSON-LD');
  }

  if (isHome) {
    if (!apps.length) fail('home page missing SoftwareApplication');
    for (const app of apps) {
      const offers = Array.isArray(app.offers) ? app.offers : app.offers ? [app.offers] : [];
      const usd = (price) =>
        offers.some(
          (o) =>
            hasType(o, 'Offer') &&
            String(o.price) === price &&
            o.priceCurrency === 'USD',
        );
      if (!usd('15')) fail('SoftwareApplication missing Offer 15 USD');
      if (!usd('99')) fail('SoftwareApplication missing Offer 99 USD');
      if (app.publisher?.['@id'] !== `${SITE}/#org`) fail('SoftwareApplication publisher is not #org');
    }
  } else {
    if (!crumbs.length) fail('non-home page missing BreadcrumbList');
  }

  if (isSegment) {
    if (!faqs.length) fail('segment page missing FAQPage');
    if (!crumbs.length) fail('segment page missing BreadcrumbList');
  }

  if (isComparison) {
    if (!faqs.length) fail('comparison page missing FAQPage');
    if (!crumbs.length) fail('comparison page missing BreadcrumbList');
    if (!apps.length) fail('comparison page missing SoftwareApplication');
  }

  for (const crumb of crumbs) {
    const items = crumb.itemListElement ?? [];
    if (!Array.isArray(items) || items.length < 2) fail('BreadcrumbList needs at least 2 items');
    items.forEach((li, i) => {
      const item = typeof li.item === 'string' ? li.item : li.item?.['@id'];
      if (!item) fail(`BreadcrumbList item ${i + 1} has no URL`);
      else if (!isSiteUrl(item) || !hasTrailingSlash(item)) {
        fail(`BreadcrumbList item ${i + 1} URL lacks trailing slash: ${item}`);
      }
      if (li.position !== i + 1) fail(`BreadcrumbList position ${li.position} at index ${i}`);
      if (!li.name) fail(`BreadcrumbList item ${i + 1} has no name`);
    });
    const last = items[items.length - 1];
    const lastUrl = typeof last?.item === 'string' ? last.item : last?.item?.['@id'];
    if (canonical && lastUrl && lastUrl !== canonical) {
      fail(`BreadcrumbList last item ${lastUrl} != canonical ${canonical}`);
    }
  }

  for (const n of nodes) {
    const urls = [];
    collectUrls(n, n?.['@type'], urls);
    for (const { key, url } of urls) {
      if (!hasTrailingSlash(url)) fail(`JSON-LD ${key} lacks trailing slash: ${url}`);
    }
  }

  rows.push(
    `${rel.padEnd(44)} nodes=${nodes.length} ` +
      [apps.length && `SoftwareApplication=${apps.length}`, crumbs.length && `BreadcrumbList=${crumbs.length}`, faqs.length && `FAQPage=${faqs.length}`]
        .filter(Boolean)
        .join(' '),
  );
}

for (const home of HOMES) if (!pages.includes(home)) failures.push(`missing built home page ${home}`);

if (failures.length) {
  console.error(`jsonld check failed (${failures.length}):`);
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}

for (const r of rows) console.log(`  ${r}`);
console.log(`jsonld check ok (${pages.length} pages scanned)`);
