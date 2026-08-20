import { getCopy } from './index';
import type { Copy } from './types';
import { langs, type LangCode } from '../languages';

/** Collect every leaf path in an object, so two locales can be compared by shape. */
const leafPaths = (value: unknown, prefix = ''): string[] => {
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
      leafPaths(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  return [prefix];
};

/** Every leaf value, paired with its path, for non-empty-string assertions. */
const leafEntries = (value: unknown, prefix = ''): [string, unknown][] => {
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
      leafEntries(v, prefix ? `${prefix}.${k}` : k),
    );
  }
  return [[prefix, value]];
};

const codes = langs.map((l) => l.code) as LangCode[];

describe('copy registry', () => {
  it('returns a Copy for every language', () => {
    for (const code of codes) {
      expect(getCopy(code)).toBeTruthy();
    }
  });

  it('covers all seven nav sections and six rooms in every language', () => {
    for (const code of codes) {
      const copy = getCopy(code);
      expect(Object.keys(copy.nav).sort()).toEqual(
        [
          'activities',
          'bookings',
          'calendar',
          'competitions',
          'contacts',
          'dashboard',
          'rooms',
        ].sort(),
      );
      expect(Object.keys(copy.rooms).sort()).toEqual(
        [
          'classroom',
          'kitchen',
          'main-hall',
          'meeting-room',
          'sports-hall',
          'studio',
        ].sort(),
      );
    }
  });

  it('every locale implements the exact same Copy shape as English', () => {
    const enPaths = leafPaths(getCopy('en')).sort();
    for (const code of codes) {
      expect(leafPaths(getCopy(code)).sort()).toEqual(enPaths);
    }
  });

  it('has no empty strings in any locale', () => {
    for (const code of codes) {
      for (const [path, value] of leafEntries(getCopy(code))) {
        expect(typeof value, `${code}.${path}`).toBe('string');
        expect((value as string).trim().length, `${code}.${path}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the capacity placeholder {n} in every locale', () => {
    for (const code of codes) {
      expect(getCopy(code).common.upToPeople).toContain('{n}');
    }
  });

  it('translates a sample term away from English (not a stale copy)', () => {
    // The nav "rooms" label should differ from English in pl/fr/de.
    const en: Copy = getCopy('en');
    for (const code of ['pl', 'fr', 'de'] as LangCode[]) {
      expect(getCopy(code).nav.rooms).not.toBe(en.nav.rooms);
    }
  });
});
