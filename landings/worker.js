// Edge router for the single product origin.
//
//   /__/*                 -> reverse-proxied to Firebase (Google sign-in handler)
//   reserved public path  -> landing (static asset, or its own 404)
//   /app/*                -> Angular SPA (served from dist/app/, shell dist/app/index.html)
//   legacy root deep link -> 301 to /app/* (back-compat for the old root-mounted app)
//
// The landing owns `/` (dist/index.html); the Angular app is served under `/app/`
// with its own `dist/app/index.html` as the SPA shell, so the two never collide.
// See backstage ADR 0001 and sneat-libs docs/extension-standards/routing-and-deployment.md.
//
// Google sign-in uses signInWithRedirect with authDomain = this same origin
// (noticeboard.cc). Firebase's auth handler lives at /__/auth/* — we reverse-proxy
// that subtree to the Firebase project host so the whole redirect flow stays
// first-party (no cross-origin third-party-storage completion race).
//
// Canonical reserved-path contract: @sneat/core reserved-public-path.ts. Inlined
// here to keep this Worker dependency-free — KEEP IN SYNC with that source.

// Firebase project that serves /__/auth/* (and /__/firebase/*). Reverse-proxied
// so Google sign-in is same-origin from the browser's point of view.
const FIREBASE_AUTH_ORIGIN = 'https://sneat-eur3-1.firebaseapp.com';

// Locale codes whose /{locale}/* subtree is landing content. Explicit list, NOT
// "any two-letter segment": /my (the personal dashboard) is also two letters and
// must stay an application route. Add locales as the landing publishes them.
//
// KEEP IN SYNC with `langs` in src/i18n/languages.ts. A locale that ships there
// but is missing here does NOT 404 — it falls through to /app back-compat and
// 301s to /app/<locale>, so the landing looks "deployed" while being unreachable.
// That is the single easiest way to break this landing, and it hides well.
const RESERVED_LOCALES = ['en', 'pl', 'fr', 'de'];

// The per-segment SEO pages, which live at /en/<slug>/ (src/pages/en/).
//
// Routing for them is already covered by RESERVED_LOCALES, since their paths
// start with a locale. This list exists for the other half: they were briefly
// published at the BARE path, so those URLs may be linked or crawled, and an
// unrecognised bare path falls through to the /app back-compat 301 below —
// bouncing someone who wanted the landing into the Angular app. Redirect them
// to the canonical locale-prefixed URL instead.
//
// Keep in step with src/data/segments.ts by hand; this file is deliberately
// dependency-free and cannot import it.
const RESERVED_PAGES = [
  '/village-hall-booking-system',
  '/community-centre-booking-system',
  '/church-hall-booking-system',
];

function isReservedPublicPath(pathname) {
  let p = pathname || '/';
  if (p.length > 1 && p.endsWith('/')) p = p.replace(/\/+$/, '') || '/';
  if (p === '/') return true;
  if (RESERVED_LOCALES.includes(p.split('/')[1])) return true;
  if (p === '/static' || p.startsWith('/static/')) return true;
  if (p === '/.well-known' || p.startsWith('/.well-known/')) return true;
  if (p === '/robots.txt') return true;
  if (/^\/sitemap[-\w]*\.xml$/.test(p)) return true;
  if (p === '/favicon.ico' || p === '/favicon.svg') return true;
  if (p === '/manifest.webmanifest') return true;
  return false;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    // 1. Reverse-proxy Firebase's auth handler FIRST. `/__/auth/*` (Google sign-in
    // handler) and `/__/firebase/*` live on the Firebase project host; serving them
    // from this same origin keeps signInWithRedirect first-party. Pass the response
    // back VERBATIM, including the 302 the handler issues to Google — redirect:
    // 'manual' so we forward that redirect rather than following it here.
    if (p.startsWith('/__/')) {
      const target = FIREBASE_AUTH_ORIGIN + url.pathname + url.search;
      const proxied = await fetch(target, {
        method: request.method,
        headers: request.headers,
        body:
          request.method === 'GET' || request.method === 'HEAD'
            ? undefined
            : request.body,
        redirect: 'manual',
      });
      return new Response(proxied.body, {
        status: proxied.status,
        statusText: proxied.statusText,
        headers: proxied.headers,
      });
    }

    // 2. Legacy /pwa/* backward compatibility -> /app/* (permanent).
    // Remove once no old /pwa/* links remain.
    if (p === '/pwa' || p.startsWith('/pwa/')) {
      url.pathname = '/app' + (p.slice('/pwa'.length) || '/');
      return Response.redirect(url.toString(), 301);
    }

    // English is the default locale and its home is the bare root, so `/en/` is
    // a duplicate front door rather than a page: 301 it to `/`. Only the locale
    // INDEX folds away — `/en/privacy` stays the canonical English URL and keeps
    // its prefix, because that prefix is what separates landing space from /app.
    if (p === '/en' || p === '/en/') {
      url.pathname = '/';
      return Response.redirect(url.toString(), 301);
    }

    // Unprefixed legal pages are what people type and what other sites link to.
    // Without this they'd miss every asset and fall through to the /app back-compat
    // 301 — bouncing a human who wanted a policy into the Angular app. Send them to
    // the default locale's copy instead.
    const LEGAL = ['/privacy', '/terms'];
    const bare = p.length > 1 ? p.replace(/\/+$/, '') : p;
    if (LEGAL.includes(bare)) {
      url.pathname = `/en${bare}`;
      return Response.redirect(url.toString(), 301);
    }

    // 2b. The per-segment SEO pages moved from the bare path to /en/<slug>/.
    // Anything already linking or crawling the old URL gets a 301 to the
    // canonical one rather than the /app back-compat redirect further down.
    if (RESERVED_PAGES.includes(bare)) {
      url.pathname = `/en${bare}/`;
      return Response.redirect(url.toString(), 301);
    }

    // 3. Bare /app -> /app/ so the SPA's <base href="/app/"> resolves its assets.
    if (p === '/app') {
      url.pathname = '/app/';
      return Response.redirect(url.toString(), 301);
    }

    // 4. Serve a matching static asset: landing pages (dist/) + the app (dist/app/).
    // A request for /app/main-x.js resolves to dist/app/main-x.js and /pl/ to the
    // landing — the app lives under dist/app/, so no path rewriting is needed.
    const res = await env.ASSETS.fetch(request);
    if (res.status !== 404) return res;

    // 5. Asset miss under /app/ -> serve the SPA shell (dist/app/index.html) as 200
    // at the REQUESTED url, following any html_handling redirect (Cloudflare Assets
    // may rewrite `/app/index.html`) so a deep link / refresh of /app/space/... keeps
    // its URL instead of bouncing the browser to the shell path.
    if (p === '/app/' || p.startsWith('/app/')) {
      const shellUrl = new URL('/app/index.html', url.origin);
      let shell = await env.ASSETS.fetch(new Request(shellUrl, request));
      if (shell.status >= 301 && shell.status <= 308) {
        const loc = shell.headers.get('location');
        if (loc) {
          shell = await env.ASSETS.fetch(
            new Request(new URL(loc, url.origin), request),
          );
        }
      }
      return new Response(shell.body, { status: 200, headers: shell.headers });
    }

    // 6. Reserved public space never falls back to the app shell — a missing
    // landing page or static file 404s as itself.
    if (isReservedPublicPath(p)) return res;

    // 7. Anything else is an OLD root-mounted app deep link (/login, /space/...,
    // /my, /signed-out): 301 it to the same path under /app for back-compat.
    // Reserved/landing paths never reach here, so they are never rewritten.
    url.pathname = '/app' + p;
    return Response.redirect(url.toString(), 301);
  },
};
