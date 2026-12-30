/**
 * After `astro build`, check the header language switcher in dist/.
 *
 * The three English segment pages are locale-independent: pl/fr/de have no
 * sibling, so those switcher links must be the locale homes. Translated pages
 * must still point at the same route in every locale. Canonical URLs and the
 * localeIndependent hreflang suppression are checked on the segment pages too.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

function readPage(rel) {
  try {
    return readFileSync(join(dist, rel), 'utf8');
  } catch {
    throw new Error(`missing built page ${rel}`);
  }
}

/** Compare paths with or without a trailing slash. Root stays "/". */
function norm(href) {
  const hash = href.indexOf('#');
  const path = hash === -1 ? href : href.slice(0, hash);
  if (path === '' || path === '/') return '/';
  return path.replace(/\/+$/, '');
}

function switcherHrefs(html, page) {
  const menu = html.match(/<ul class="lang-menu"[\s\S]*?<\/ul>/);
  if (!menu) throw new Error(`${page}: no language menu`);
  const hrefs = [...menu[0].matchAll(/href="([^"]*)"/g)].map((m) => norm(m[1]));
  if (hrefs.length !== 4) {
    throw new Error(`${page}: expected 4 language links, got ${hrefs.join(', ') || '(none)'}`);
  }
  return hrefs;
}

function assertSameSet(page, actual, expected) {
  const a = [...actual].sort().join(' | ');
  const e = [...expected].sort().join(' | ');
  if (a !== e) {
    throw new Error(`${page}: language switcher\n  got:      ${a}\n  expected: ${e}`);
  }
}

function assertIncludes(page, html, needle) {
  if (!html.includes(needle)) throw new Error(`${page}: missing ${needle}`);
}

function assertExcludes(page, html, needle) {
  if (html.includes(needle)) throw new Error(`${page}: unexpectedly contains ${needle}`);
}

function canonicalPath(html, page) {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
  if (!canonical) throw new Error(`${page}: no canonical`);
  const url = new URL(canonical[1]);
  if (url.origin !== 'https://noticeboard.cc') {
    throw new Error(`${page}: canonical host ${canonical[1]}`);
  }
  return norm(url.pathname);
}

const failures = [];
function check(fn) {
  try {
    fn();
  } catch (err) {
    failures.push(err instanceof Error ? err.message : String(err));
  }
}

const slugs = [
  'village-hall-booking-system',
  'community-centre-booking-system',
  'church-hall-booking-system',
];

for (const slug of slugs) {
  const rel = `en/${slug}/index.html`;
  check(() => {
    const html = readPage(rel);
    assertSameSet(rel, switcherHrefs(html, rel), [`/en/${slug}`, '/pl', '/fr', '/de']);
    for (const locale of ['pl', 'fr', 'de']) {
      assertExcludes(rel, html, `/${locale}/${slug}`);
    }
    const canon = canonicalPath(html, rel);
    if (canon !== `/en/${slug}`) throw new Error(`${rel}: canonical path ${canon}`);
    assertExcludes(rel, html, 'rel="alternate"');
    assertExcludes(rel, html, 'og:locale:alternate');
    // Same-locale chrome is untouched: anchors stay on the English home, and
    // the footer still points at the English segment, legal, and app routes.
    assertIncludes(rel, html, 'href="/#how-it-works"');
    assertIncludes(rel, html, `href="/en/${slug}/"`);
    assertIncludes(rel, html, 'href="/en/privacy/"');
    assertIncludes(rel, html, 'href="/en/terms/"');
    assertIncludes(rel, html, 'href="/en/about/tech-stack/"');
    assertIncludes(rel, html, 'href="/app/login"');
  });
}

check(() => {
  const rel = 'index.html';
  const html = readPage(rel);
  assertSameSet(rel, switcherHrefs(html, rel), ['/', '/pl', '/fr', '/de']);
  assertIncludes(rel, html, 'rel="alternate"');
  assertIncludes(rel, html, 'hreflang="x-default"');
  if (canonicalPath(html, rel) !== '/') throw new Error(`${rel}: canonical is not /`);
  assertIncludes(rel, html, 'href="/en/privacy/"');
  assertIncludes(rel, html, 'href="/en/village-hall-booking-system/"');
  assertIncludes(rel, html, 'href="/en/community-centre-booking-system/"');
});

for (const slug of slugs) {
  check(() => {
    const rel = `en/${slug}/index.html`;
    const html = readPage(rel);
    for (const other of slugs) {
      if (other === slug) continue;
      assertIncludes(rel, html, `href="/en/${other}/"`);
    }
  });
}

check(() => {
  const rel = 'pl/index.html';
  const html = readPage(rel);
  assertSameSet(rel, switcherHrefs(html, rel), ['/', '/pl', '/fr', '/de']);
  assertIncludes(rel, html, 'rel="alternate"');
  // Footer and nav on a translated page stay in that locale. Polish has no
  // segment links (those are English-only copy); the legal and anchor links
  // are the ones that would move if same-locale hrefs were rewritten.
  assertIncludes(rel, html, 'href="/pl/#how-it-works"');
  assertIncludes(rel, html, 'href="/pl/privacy/"');
  assertIncludes(rel, html, 'href="/pl/terms/"');
  assertIncludes(rel, html, 'href="/pl/about/tech-stack/"');
  assertIncludes(rel, html, 'href="/app/login"');
});

check(() => {
  const rel = 'en/about/tech-stack/index.html';
  const html = readPage(rel);
  assertSameSet(rel, switcherHrefs(html, rel), [
    '/en/about/tech-stack',
    '/pl/about/tech-stack',
    '/fr/about/tech-stack',
    '/de/about/tech-stack',
  ]);
  assertIncludes(rel, html, 'rel="alternate"');
  assertIncludes(rel, html, 'hreflang="pl"');
  assertIncludes(rel, html, 'hreflang="x-default"');
  if (canonicalPath(html, rel) !== '/en/about/tech-stack') {
    throw new Error(`${rel}: canonical path changed`);
  }
});

for (const [rel, route] of [
  ['en/privacy/index.html', '/privacy'],
  ['pl/privacy/index.html', '/privacy'],
  ['fr/terms/index.html', '/terms'],
  ['de/terms/index.html', '/terms'],
]) {
  check(() => {
    const html = readPage(rel);
    assertSameSet(
      rel,
      switcherHrefs(html, rel),
      ['en', 'pl', 'fr', 'de'].map((code) => `/${code}${route}`),
    );
  });
}

if (failures.length) {
  console.error(`locale switcher check failed (${failures.length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('locale switcher check ok');
