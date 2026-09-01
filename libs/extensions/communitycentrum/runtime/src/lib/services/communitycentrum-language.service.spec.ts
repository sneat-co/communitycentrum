import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  CommunitycentrumLanguageService,
  PREFERRED_LANGUAGE_KEY,
  initialLocaleTag,
  resolveInitialLang,
} from './communitycentrum-language.service';

describe('resolveInitialLang', () => {
  it('prefers a valid persisted choice over the browser language', () => {
    expect(resolveInitialLang('pl', 'de-DE')).toBe('pl');
  });

  it('falls back to the browser language when nothing is persisted', () => {
    expect(resolveInitialLang(null, 'fr-FR')).toBe('fr');
    expect(resolveInitialLang(null, 'de')).toBe('de');
  });

  it('ignores an invalid or wrong-cased persisted value', () => {
    expect(resolveInitialLang('xx', 'pl-PL')).toBe('pl');
    expect(resolveInitialLang('EN', 'pl')).toBe('pl');
  });

  it('defaults to English for an unshipped or missing browser language', () => {
    expect(resolveInitialLang(null, 'es-ES')).toBe('en');
    expect(resolveInitialLang(null, undefined)).toBe('en');
    expect(resolveInitialLang(null, null)).toBe('en');
  });
});

describe('CommunitycentrumLanguageService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  const make = () => TestBed.inject(CommunitycentrumLanguageService);
  const doc = () => TestBed.inject(DOCUMENT);

  it('exposes the four languages as switcher options', () => {
    expect(make().langs.map((l) => l.code)).toEqual(['en', 'pl', 'fr', 'de']);
  });

  it('starts in English by default (jsdom navigator is en-US)', () => {
    const svc = make();
    expect(svc.$lang()).toBe('en');
    expect(svc.$copy().nav.rooms).toBe('Rooms');
  });

  it('reflects the initial language onto <html lang> on construction', () => {
    make();
    expect(doc().documentElement.lang).toBe('en');
    expect(doc().documentElement.dir).toBe('ltr');
  });

  it('setLang updates the signal, copy, and localised labels', () => {
    const svc = make();
    svc.setLang('de');
    expect(svc.$lang()).toBe('de');
    expect(svc.$copy().nav.rooms).toBe('Räume');
    expect(svc.navLabel('rooms')).toBe('Räume');
    expect(svc.roomName('main-hall')).toBe('Große Halle');
  });

  it('setLang persists the choice to localStorage', () => {
    make().setLang('fr');
    expect(localStorage.getItem(PREFERRED_LANGUAGE_KEY)).toBe('fr');
  });

  it('setLang updates <html lang> and keeps dir ltr for LTR languages', () => {
    make().setLang('pl');
    expect(doc().documentElement.lang).toBe('pl');
    expect(doc().documentElement.dir).toBe('ltr');
  });

  it('onLangSelected switches on a valid ion-select event', () => {
    const svc = make();
    svc.onLangSelected(
      new CustomEvent('ionChange', { detail: { value: 'fr' } }),
    );
    expect(svc.$lang()).toBe('fr');
  });

  it('onLangSelected ignores an unknown value', () => {
    const svc = make();
    svc.onLangSelected(
      new CustomEvent('ionChange', { detail: { value: 'zz' } }),
    );
    expect(svc.$lang()).toBe('en');
  });

  it('navLabel and roomName fall back to the raw key when unknown', () => {
    const svc = make();
    expect(svc.navLabel('unknown-segment')).toBe('unknown-segment');
    expect(svc.roomName('no-such-room')).toBe('no-such-room');
  });

  it('roomName falls back to the asset name for a real (non-seed) room id', () => {
    const svc = make();
    // A real Assetus asset id (Firestore-generated) never matches one of the
    // six known seed ids, so the asset's own stored Name wins over the id.
    expect(svc.roomName('aBcD1234efGH', 'The Annex')).toBe('The Annex');
  });

  it('roomName still prefers the localised name for a known seed id, even with a fallback', () => {
    const svc = make();
    expect(svc.roomName('main-hall', 'Some Stored Name')).toBe('Main Hall');
  });
});

describe('initialLocaleTag', () => {
  beforeEach(() => localStorage.clear());

  it('returns the persisted language tag when valid', () => {
    localStorage.setItem(PREFERRED_LANGUAGE_KEY, 'de');
    expect(initialLocaleTag()).toBe('de');
  });

  it('falls back to English when nothing valid is persisted', () => {
    localStorage.setItem(PREFERRED_LANGUAGE_KEY, 'zz');
    expect(initialLocaleTag()).toBe('en');
  });
});
