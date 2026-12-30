import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { createSitemapConfig } from "@sneat/astro/scripts/sitemap.mjs";

// Apex domain for NoticeBoard.cc — used for canonical URLs, Open Graph URLs,
// and the generated sitemap. Keep it and the `locales` below in step with
// src/i18n/languages.ts (and src/i18n/site.ts `url`).
//
// PUBLIC_SITE_URL overrides it at build time if a deploy ever needs a different
// host (e.g. a preview environment); otherwise the committed default is used.
const SITE_URL = process.env.PUBLIC_SITE_URL || "https://noticeboard.cc";


// https://astro.build/config
export default defineConfig({
  site: SITE_URL,
  output: "static",
  outDir: "./dist",
  integrations: [
    // Every entry carries the whole hreflang cluster (en, ru, x-default), with
    // the default locale's home as the bare `/`. A plain sitemap() omits the
    // alternates entirely, which for a multilingual site is a silent SEO bug.
    sitemap(
      createSitemapConfig({
        site: SITE_URL,
        locales: ["en", "pl", "fr", "de"],
        defaultLocale: "en",
        // The per-segment SEO pages and the Hallmaster comparison exist in
        // English only — "village hall" and "church hall" are English
        // institutions, and the comparison is written for that UK product — so
        // there are no siblings to advertise. Must stay in step with
        // `localeIndependent` on the page itself; a page whose head and sitemap
        // disagree is its own error.
        localeIndependent: [/-booking-system\/?$/, /noticeboard-vs-hallmaster\/?$/],
      }),
    ),
  ],
});
