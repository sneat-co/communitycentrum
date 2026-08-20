import { TestBed } from '@angular/core/testing';
import { CommunitycentrumLanguageService } from './communitycentrum-language.service';
import { LocaleFormatService } from './locale-format.service';

describe('LocaleFormatService', () => {
  let format: LocaleFormatService;
  let language: CommunitycentrumLanguageService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    format = TestBed.inject(LocaleFormatService);
    language = TestBed.inject(CommunitycentrumLanguageService);
  });

  const sampleDate = new Date(2026, 0, 5, 9, 7); // 5 Jan 2026, 09:07 local

  it('formats numbers differently across locales', () => {
    const en = format.formatNumber(1234567.89);
    language.setLang('de');
    const de = format.formatNumber(1234567.89);
    language.setLang('pl');
    const pl = format.formatNumber(1234567.89);

    expect(en).toContain(',');
    expect(de).not.toBe(en);
    expect(pl).not.toBe(en);
    // German swaps the roles: '.' groups thousands, ',' is the decimal mark.
    expect(de).toContain('.');
    expect(de).toContain(',');
  });

  it('formats dates in the active language', () => {
    const en = format.formatDate(sampleDate);
    expect(en).toContain('January');

    language.setLang('de');
    const de = format.formatDate(sampleDate);
    expect(de).toContain('Januar');
    expect(de).not.toBe(en);

    language.setLang('fr');
    expect(format.formatDate(sampleDate)).toContain('janvier');

    language.setLang('pl');
    expect(format.formatDate(sampleDate)).toContain('stycznia');
  });

  it('uses a 12-hour clock for English and 24-hour for German', () => {
    const en = format.formatTime(sampleDate);
    expect(en).toMatch(/AM|PM/i);

    language.setLang('de');
    const de = format.formatTime(sampleDate);
    expect(de).not.toMatch(/AM|PM/i);
    expect(de).toContain('09:07');
  });

  it('formats a combined date and time', () => {
    const value = format.formatDateTime(sampleDate);
    expect(value).toContain('2026');
    expect(value.length).toBeGreaterThan(0);
  });

  it('formats currency for the active locale', () => {
    const en = format.formatCurrency(12, 'EUR');
    expect(en).toContain('12');
    language.setLang('de');
    const de = format.formatCurrency(12, 'EUR');
    expect(de).toContain('12');
    expect(de).not.toBe(en);
  });

  it('re-formats immediately after a language switch', () => {
    expect(format.formatNumber(1000)).toBe('1,000');
    language.setLang('de');
    expect(format.formatNumber(1000)).toBe('1.000');
  });
});
