import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import {
  DEFAULT_LOCALE,
  isLangCode,
  isRtlLang,
  langByCode,
  langs,
  type LangCode,
} from '../i18n/languages';
import { getCopy, type Copy } from '../i18n/copy';
import type { Section, RoomId } from '../i18n/copy/types';

/** localStorage key holding the user's chosen language across sessions. */
export const PREFERRED_LANGUAGE_KEY = 'preferredLanguage';

/**
 * Decide the initial language, in priority order:
 *   1. a valid persisted choice (localStorage `preferredLanguage`)
 *   2. the browser UI language (`navigator.language`), if we ship it
 *   3. English
 * Pure so the rule is unit-testable without a DOM.
 */
export const resolveInitialLang = (
  stored: string | null | undefined,
  navigatorLanguage: string | null | undefined,
): LangCode => {
  if (isLangCode(stored)) {
    return stored;
  }
  const short = navigatorLanguage?.slice(0, 2).toLowerCase();
  if (isLangCode(short)) {
    return short;
  }
  return DEFAULT_LOCALE;
};

const readStored = (): string | null => {
  try {
    return globalThis.localStorage?.getItem(PREFERRED_LANGUAGE_KEY) ?? null;
  } catch {
    return null;
  }
};

const readNavigatorLanguage = (): string | undefined =>
  typeof navigator !== 'undefined' ? navigator.language : undefined;

/**
 * The BCP-47 tag to seed Angular's LOCALE_ID with at bootstrap. LOCALE_ID cannot
 * change at runtime, so the app resolves it once from the same rule as the
 * language service; runtime switching is handled by the Intl-based
 * {@link LocaleFormatService} instead.
 */
export const initialLocaleTag = (): string =>
  langByCode(resolveInitialLang(readStored(), readNavigatorLanguage())).tag;

/**
 * Owns the app's current language for NoticeBoard.cc's OWN strings.
 *
 * This activates the (previously dormant) per-app "current language" concept at
 * the NoticeBoard.cc level: a single source of truth other components read via
 * {@link $copy}. Persistence is localStorage for now — no backend/profile write,
 * and no edit to sneat-libs.
 */
@Injectable({ providedIn: 'root' })
export class CommunitycentrumLanguageService {
  private readonly document = inject(DOCUMENT);

  /** The currently selected language. */
  readonly $lang = signal<LangCode>(
    resolveInitialLang(readStored(), readNavigatorLanguage()),
  );

  /** The NoticeBoard.cc copy for the current language. */
  readonly $copy = computed<Copy>(() => getCopy(this.$lang()));

  /** The switcher's option list (native labels, no flags). */
  readonly langs = langs;

  constructor() {
    // Reflect the initial language onto <html lang>/<dir> immediately.
    this.applyDocumentLang(this.$lang());
  }

  /** Switch language: update the signal, persist it, and update <html>. */
  setLang(lang: LangCode): void {
    this.$lang.set(lang);
    try {
      globalThis.localStorage?.setItem(PREFERRED_LANGUAGE_KEY, lang);
    } catch {
      // Private mode / storage disabled — a non-persisted switch still works.
    }
    this.applyDocumentLang(lang);
  }

  /** Convenience handler for an `ion-select` `(ionChange)` event. */
  onLangSelected(event: Event): void {
    const value = (event as CustomEvent<{ value: string }>).detail.value;
    if (isLangCode(value)) {
      this.setLang(value);
    }
  }

  /** Localised label for a nav section, falling back to the raw segment. */
  navLabel(segment: string): string {
    return this.$copy().nav[segment as Section] ?? segment;
  }

  /**
   * A room's display name. `RoomId` is an open string (real rooms are
   * Assetus assets with Firestore-generated ids), so the lookup only ever
   * hits for the six well-known seed ids the runtime translates; any other
   * id falls back to `fallbackName` — the asset's own stored `Name` — and
   * finally to the raw id if no fallback was supplied.
   */
  roomName(id: string, fallbackName?: string): string {
    return this.$copy().rooms[id as RoomId] ?? fallbackName ?? id;
  }

  private applyDocumentLang(lang: LangCode): void {
    const root = this.document?.documentElement;
    if (!root) {
      return;
    }
    root.lang = langByCode(lang).tag;
    root.dir = isRtlLang(lang) ? 'rtl' : 'ltr';
  }
}
