/**
 * The locales NoticeBoard.cc's own UI ships in.
 *
 * This mirrors the Sneat `@sneat/astro` i18n idiom already used by this repo's
 * landing site (see `landings/src/i18n/languages.ts`): a small, typed locale
 * registry with native labels and BCP-47 tags, and NO flag emoji. Flags mark
 * countries, not languages; Windows renders many of them as blank boxes and
 * screen readers announce them unpredictably — so we label languages by their
 * own name instead.
 *
 * Adding a locale, end to end:
 *   1. add it to `LangCode` and `langs` below
 *   2. write src/lib/i18n/copy/<code>.ts against the Copy interface
 *   3. register it in src/lib/i18n/copy/index.ts
 *   4. add `registerLocaleData(...)` for it in the app's main.ts
 * The type-checker then reports every string the new locale still owes, which is
 * why Copy is an explicit contract rather than a loose record.
 */

/** The language codes NoticeBoard.cc's own UI is translated into. */
export type LangCode = 'en' | 'pl' | 'fr' | 'de';

/** English is the default and the base locale (the current wording). */
export const DEFAULT_LOCALE: LangCode = 'en';

/** A selectable language: its code, its own native label, and a BCP-47 tag. */
export interface Lang {
  readonly code: LangCode;
  /** Native label shown in the switcher — never a flag. */
  readonly label: string;
  /** BCP-47 tag for `<html lang>`, Intl, and Angular LOCALE_ID. */
  readonly tag: string;
}

/** The switcher's option list, in display order. English leads as the default. */
export const langs: readonly Lang[] = [
  { code: 'en', label: 'English', tag: 'en' },
  { code: 'pl', label: 'Polski', tag: 'pl' },
  { code: 'fr', label: 'Français', tag: 'fr' },
  { code: 'de', label: 'Deutsch', tag: 'de' },
];

/** Narrow an untrusted string (localStorage, navigator.language) to a LangCode. */
export const isLangCode = (value: string | null | undefined): value is LangCode =>
  !!value && langs.some((l) => l.code === value);

/** Resolve a LangCode to its {@link Lang} entry, falling back to the default. */
export const langByCode = (code: LangCode): Lang =>
  langs.find((l) => l.code === code) ?? langs[0];

/**
 * The right-to-left languages. Empty today; adding Hebrew/Arabic later is a
 * one-line change (add the code here and to `LangCode`), and the language
 * service already flips `document.documentElement.dir` from {@link isRtlLang},
 * so RTL becomes real without touching any component.
 */
const RTL_LANGS: readonly LangCode[] = [];

/** Whether a locale is written right-to-left. */
export const isRtlLang = (code: LangCode): boolean => RTL_LANGS.includes(code);
