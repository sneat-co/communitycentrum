/**
 * Locale registry. Add a locale module here after writing it against the Copy
 * contract — and see ../languages.ts for the other steps a new locale needs.
 */
import type { LangCode } from '../languages';
import type { Copy } from './types';
import { en } from './en';
import { pl } from './pl';
import { fr } from './fr';
import { de } from './de';

const COPY: Record<LangCode, Copy> = { en, pl, fr, de };

/** The NoticeBoard.cc copy for a locale. Every LangCode is guaranteed present. */
export const getCopy = (locale: LangCode): Copy => COPY[locale];

export type { Copy };
