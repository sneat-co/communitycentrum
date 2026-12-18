/**
 * Single source of truth for the locales this landing supports.
 *
 * Thin wrapper over @sneat/astro's createI18n: the locale plumbing (localeHref,
 * routeFromPath, hreflang, og:locale) is shared across the Sneat landings and
 * lives in the package; this module declares THIS landing's locales and
 * re-exports the bound helpers, so every page and component reads unchanged.
 *
 * The site is served as static assets with no Worker, so there is no edge
 * allow-list of locales to keep in sync: a locale is reachable as soon as its
 * pages are built into dist/<code>/. (A missing page falls through to the SPA
 * fallback, which bounces it to /app/<path>, so check the built output.)
 *
 * Adding a locale, end to end:
 *   1. add it to `langs` below
 *   2. write src/i18n/copy/<code>.ts against the Copy interface
 *   3. register it in src/i18n/copy/index.ts
 *   4. add src/pages/<code>/index.astro and src/pages/<code>/privacy.astro
 * The type-checker will tell you exactly which strings you still owe — that is
 * the main reason Copy is an explicit contract rather than a loose record.
 *
 * Why labels and not flag emoji
 * -----------------------------
 * Flags were considered and rejected across the ecosystem. Don't reintroduce
 * them: flags mark countries not languages (Russian outlives any one flag; no
 * English flag is neutral), Windows renders none of them, and screen readers
 * announce them unpredictably. (Full rationale in @sneat/astro.)
 *
 * A note on fonts: the brand font (Montserrat, see tokens.css) ships Latin and
 * Cyrillic, so this landing needs no per-script font gating. If you swap it for
 * a face that lacks a script you ship — Poppins, for one, has no Cyrillic at
 * all — that locale silently falls back to system-ui and the whole site looks
 * broken in that language only. Check the subsets before you change the font.
 */
import { createI18n, type I18n, type Lang as SharedLang } from '@sneat/astro/i18n';

export type LangCode = 'en' | 'pl' | 'fr' | 'de';
export type Lang = SharedLang;

/** English is the default and owns the bare root. */
export const DEFAULT_LOCALE: LangCode = 'en';

export const i18n = createI18n({
  defaultLocale: DEFAULT_LOCALE,
  langs: [
    { code: 'en', label: 'English', short: 'EN', tag: 'en', ogLocale: 'en_GB' },
    { code: 'pl', label: 'Polski', short: 'PL', tag: 'pl', ogLocale: 'pl_PL' },
    { code: 'fr', label: 'Français', short: 'FR', tag: 'fr', ogLocale: 'fr_FR' },
    { code: 'de', label: 'Deutsch', short: 'DE', tag: 'de', ogLocale: 'de_DE' },
  ],
});

export const langs = i18n.langs;
// Accept a plain `string` (not just LangCode): these are also called while
// mapping over `langs`, whose element codes the package types as `string`.
export const langByCode = (code: string): Lang => i18n.langByCode(code);
export const localeFromPath = (path: string): LangCode => i18n.localeFromPath(path) as LangCode;
export const routeFromPath = (path: string): string => i18n.routeFromPath(path);
export const localeHref = (code: string, route = '/'): string => i18n.localeHref(code, route);

/**
 * The i18n instance a page should hand to the shared layout.
 *
 * `@sneat/astro`'s language switcher keeps the current route and only swaps the
 * locale prefix (`localeHref(code, routeFromPath(pathname))`). That is right
 * for a page that exists in every language. It is wrong for a
 * `localeIndependent` page: the other locales have no sibling, so those links
 * 200 into the empty app shell.
 *
 * On those pages, other locales go to that locale's home. Same-locale hrefs
 * stay on the real route — that is the current switcher item, and it is also
 * how the header and footer resolve nav links (always in the page locale).
 * Translated pages get the original instance, so their switcher, canonical and
 * hreflang cluster are unchanged. `routeFromPath` is left alone: SeoHead builds
 * the canonical from the pathname, and uses the route only for hreflang, which
 * `localeIndependent` already suppresses.
 */
export function i18nForPage(locale: string, localeIndependent: boolean): I18n {
  if (!localeIndependent) return i18n;
  return {
    ...i18n,
    localeHref(code: string, route = '/'): string {
      if (code !== locale) return i18n.localeHref(code, '/');
      return i18n.localeHref(code, route);
    },
  };
}
