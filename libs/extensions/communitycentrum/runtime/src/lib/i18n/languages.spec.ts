import {
  DEFAULT_LOCALE,
  isLangCode,
  isRtlLang,
  langByCode,
  langs,
  type LangCode,
} from './languages';

describe('i18n languages', () => {
  it('ships English, Polish, French and German', () => {
    expect(langs.map((l) => l.code)).toEqual(['en', 'pl', 'fr', 'de']);
  });

  it('labels languages by their native name', () => {
    expect(langs.map((l) => l.label)).toEqual([
      'English',
      'Polski',
      'Français',
      'Deutsch',
    ]);
  });

  it('carries a BCP-47 tag per language', () => {
    expect(langs.map((l) => l.tag)).toEqual(['en', 'pl', 'fr', 'de']);
  });

  it('uses no flag emoji in labels', () => {
    // Regional-indicator symbols (flags) live in U+1F1E6–U+1F1FF.
    const flag = /[\u{1F1E6}-\u{1F1FF}]/u;
    for (const l of langs) {
      expect(flag.test(l.label)).toBe(false);
    }
  });

  it('defaults to English', () => {
    expect(DEFAULT_LOCALE).toBe('en');
  });

  it('narrows valid codes and rejects everything else', () => {
    expect(isLangCode('en')).toBe(true);
    expect(isLangCode('de')).toBe(true);
    expect(isLangCode('es')).toBe(false);
    expect(isLangCode('EN')).toBe(false);
    expect(isLangCode('')).toBe(false);
    expect(isLangCode(null)).toBe(false);
    expect(isLangCode(undefined)).toBe(false);
  });

  it('resolves a code to its Lang entry', () => {
    expect(langByCode('pl').label).toBe('Polski');
    expect(langByCode('fr').tag).toBe('fr');
  });

  it('treats every current language as left-to-right', () => {
    for (const l of langs) {
      expect(isRtlLang(l.code as LangCode)).toBe(false);
    }
  });
});
