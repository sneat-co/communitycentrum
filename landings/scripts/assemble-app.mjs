// Merge the Angular app build into the landing `dist/` to produce the single
// distribution the Cloudflare Worker serves.
//
// The landing owns `dist/index.html` (the `/` home). The app is served under
// `/app/`, so its whole build — including its own `index.html`, which becomes
// the SPA shell for `/app/*` — is copied wholesale into `dist/app/`. Nothing
// under `dist/app/` collides with the Astro landing at `dist/`.
//
// Run AFTER `astro build` (writes dist/) and the app build (writes browser/).
import { cp, access } from 'node:fs/promises';

// This template is a single Nx workspace: the app builds to
// <repo-root>/dist/apps/communitycentrum-app/browser, and landings/ is one level down.
const BROWSER = '../dist/apps/communitycentrum-app/browser';
const DIST_APP = './dist/app';

try {
  await access(`${BROWSER}/index.html`);
} catch {
  throw new Error(
    `App build not found at ${BROWSER}/index.html — run the app build first ` +
      `(pnpm run build:app).`,
  );
}

// Copy the whole app build under dist/app/. The app's own index.html lands at
// dist/app/index.html — the SPA shell the Worker serves for /app/* deep links.
await cp(BROWSER, DIST_APP, { recursive: true, force: true });

console.log(
  'Assembled Angular app into landing dist/app/ (SPA shell: dist/app/index.html).',
);
