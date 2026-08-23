export { provideCommunitycentrum } from './lib/provide-communitycentrum';
export { communitycentrumRoutes } from './lib/communitycentrum-routing';
export { communitycentrumSpaceRoutes } from './lib/communitycentrum-space.routes';

// i18n: locale registry, the language service, and the Intl-based formatter.
export {
  type LangCode,
  type Lang,
  DEFAULT_LOCALE,
  langs,
  langByCode,
  isLangCode,
  isRtlLang,
} from './lib/i18n/languages';
export { getCopy, type Copy } from './lib/i18n/copy';
export {
  CommunitycentrumLanguageService,
  resolveInitialLang,
  initialLocaleTag,
  PREFERRED_LANGUAGE_KEY,
} from './lib/services/communitycentrum-language.service';
export { LocaleFormatService } from './lib/services/locale-format.service';

