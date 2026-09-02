import { expect, test } from '@playwright/test';

/**
 * Production-bundle smoke: walks every expected route of the built app and
 * fails on ANY Angular runtime error in the console.
 *
 * Exists because a class of failure lives only in the production bundle:
 * duplicated pnpm peer instances gave the app two copies of @sneat/ui — two
 * InjectionToken('className') objects — and opening a space died with NG0201
 * in production while every unit test (dev-mode module resolution collapses
 * the duplicates) stayed green. Unit tests prove logic; only the built
 * artifact proves the bundle.
 *
 * Run against a server serving dist/ with SPA fallback:
 *   pnpm exec nx build communitycentrum-app
 *   node tools/spa-server.mjs dist/apps/communitycentrum-app/browser &
 *   BASE_URL=http://localhost:4299 pnpm exec playwright test src/prod-smoke.spec.ts
 */

// Every route a visitor can land on. Auth-gated pages redirect to /login —
// that is an expected path too, and it must render without errors.
const ROUTES = [
  '/',
  '/login',
  '/register/start',
  '/register/sign-in',
  '/register/plan',
  '/register/welcome',
  '/register/return',
  '/space/company/probe-centre-id',
  // Stream C wired these to real reads (RoomAssetsService / CONTACTUS_SPACE_SERVICE)
  // via `extends SpaceBaseComponent`, which needs `SpaceServiceModule` imported
  // per-component (not root-provided) — a mistake that stays green in unit
  // tests (dev-mode module resolution collapses duplicate peer instances) but
  // dies with NG0201 in the production bundle. These two routes are the real
  // regression guard for that; the probe space/room don't exist, so the reads
  // 404/403 — that network noise is expected and not what ANGULAR_ERROR matches.
  '/space/company/probe-centre-id/rooms',
  '/space/company/probe-centre-id/rooms/probe-room-id',
  '/space/company/probe-centre-id/contacts',
  // W2′ wired these to real reads too (CalendariusSpaceService/HappeningService
  // for calendar; CONTACTUS_SPACE_SERVICE + RoomAssetsService for dashboard),
  // both now `extends SpaceBaseComponent` — same NG0201 regression class as
  // rooms/contacts above, so they need the same guard.
  '/space/company/probe-centre-id/calendar',
  '/space/company/probe-centre-id/dashboard',
  // Notices v1 (spec/plans/notices-v1.md, Task 11): no dedicated notices
  // route exists — the board is folded into the existing Activities section
  // (Task 9's decision) — so THIS is the route the walk needs, and it is new
  // here: Activities previously had nothing behind it worth prod-smoking.
  // NoticesBoardComponent newly injects NoticesService (a Firestore
  // ModuleSpaceItemService) and SneatUserService, exactly the class of
  // platform-service injection that has produced NG0201 duplicate-peer
  // failures in the production bundle before (see rooms/contacts/calendar/
  // dashboard above) while staying green in unit tests.
  '/space/company/probe-centre-id/activities',
  '/my',
];

// Angular runtime errors (NG0201 no-provider, NG04002 no-route, ...). Network
// noise from Firebase against a probe backend is not a bundle defect and is
// deliberately not matched.
const ANGULAR_ERROR = /NG0\d{3,4}/;

// A "no NG0xxx" + "ion-app visible" check alone would still pass a silently
// blank card — e.g. a template that throws inside an @if and renders nothing,
// with no console error. For the two newest routes, also assert one piece of
// content that renders unconditionally (the card title, from the English
// default i18n copy — a fresh browser context has no stored language
// preference) regardless of whether the probe space's Firestore/HTTP reads
// succeed, fail, or are still pending when the page settles.
const CONTENT_ASSERTIONS: Record<string, string> = {
  '/space/company/probe-centre-id/calendar': 'Centre calendar',
  '/space/company/probe-centre-id/dashboard': 'Your community centre',
  // The notice board's OWN static heading ("Notice board",
  // i18n/copy/en.ts's pages.activities.notices.heading), NOT the pre-existing
  // ToGethered placeholder card's subtitle. FIXED (adversarial review round 1
  // on communitycentrum#44, SF-2): the first version asserted
  // 'Planned: ToGethered' — a label that rendered fine before this PR and
  // would still render if NoticesBoardComponent were deleted entirely, so it
  // proved nothing about the board. `notices.heading` is the very first line
  // of notices-board.component.ts's template, outside every `@if`, so it is
  // still just as unconditional (rendered before the probe centre's
  // Firestore read 404s/denies/resolves either way — Task 11's own explicit
  // constraint) while actually covering the new component.
  '/space/company/probe-centre-id/activities': 'Notice board',
};

for (const route of ROUTES) {
  test(`renders ${route} without Angular runtime errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error' && ANGULAR_ERROR.test(m.text())) {
        errors.push(m.text());
      }
    });
    page.on('pageerror', (e) => {
      if (ANGULAR_ERROR.test(String(e))) {
        errors.push(String(e));
      }
    });

    await page.goto(route);
    await expect(page.locator('ion-app')).toBeVisible();
    // Wait until Angular reports the app settled — lazy chunks loaded, route
    // activation finished — so late DI failures have surfaced. Deterministic,
    // unlike a sleep. Testability is exposed in production builds by default.
    await page.waitForFunction(() => {
      const w = window as unknown as {
        getAllAngularTestabilities?: () => { isStable(): boolean }[];
      };
      const all = w.getAllAngularTestabilities?.();
      return !all || all.every((t) => t.isStable());
    });

    const expectedContent = CONTENT_ASSERTIONS[route];
    if (expectedContent) {
      // exact: true — the dashboard's card title ("Your community centre")
      // is itself a substring of its own lead paragraph ("Run your community
      // centre in one place..."), so a loose substring match resolves to two
      // elements and fails Playwright's strict-mode check.
      await expect(page.getByText(expectedContent, { exact: true })).toBeVisible();
    }

    expect(errors, `Angular errors on ${route}:\n${errors.join('\n')}`).toEqual([]);
  });
}
