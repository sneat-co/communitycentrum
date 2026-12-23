/**
 * After `astro build`, scan every built HTML page in dist/ and verify that all
 * internal landing-page <a href="..."> links carry a trailing slash, matching
 * Astro's directory output and sitemap-index.xml so Cloudflare Workers static
 * assets never serve 307 redirects on internal navigation.
 *
 * Excluded from the trailing-slash requirement:
 *   - Angular SPA routes: /app and /app/*
 *   - Hash-only anchors (#pricing), external URLs (http/https), mailto:, tel:
 *   - Static file extensions (.svg, .png, .xml, .txt, .ico, .webmanifest, .css, .js, etc.)
 *   - public/caherconlish.html (unlisted standalone static demo)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const STATIC_EXT_RE =
  /\.(svg|png|jpe?g|webp|avif|gif|ico|xml|txt|webmanifest|css|js|mjs|json|pdf|html)$/i;

function walkHtml(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkHtml(full, out);
    } else if (entry.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const failures = [];
const htmlFiles = walkHtml(dist);

for (const file of htmlFiles) {
  const rel = relative(dist, file).replace(/\\/g, '/');
  // Unlisted standalone demo in public/, not an Astro landing page.
  if (rel === 'caherconlish.html') continue;

  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)) {
    const href = match[1];
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:')
    ) {
      continue;
    }

    const pathPart = href.split(/[?#]/)[0];
    if (!pathPart || pathPart === '/app' || pathPart.startsWith('/app/')) continue;
    if (STATIC_EXT_RE.test(pathPart)) continue;

    if (!pathPart.endsWith('/')) {
      failures.push(`${rel}: internal link missing trailing slash: href="${href}"`);
    }
  }
}

if (failures.length) {
  console.error(`trailing slash check failed (${failures.length}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`trailing slash check ok (${htmlFiles.length - 1} pages scanned)`);
