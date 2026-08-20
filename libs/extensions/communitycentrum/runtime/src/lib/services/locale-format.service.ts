import { Injectable, inject } from '@angular/core';
import { langByCode } from '../i18n/languages';
import { CommunitycentrumLanguageService } from './communitycentrum-language.service';

/**
 * Locale-aware date/number formatting for NoticeBoard.cc's own UI.
 *
 * WHY Intl and not Angular's DatePipe/DecimalPipe: Angular resolves LOCALE_ID
 * ONCE at bootstrap and it cannot change at runtime, so a DatePipe can't follow
 * the in-app language switcher. These helpers read the language service's
 * `$lang()` signal on every call, so any template that calls them re-formats the
 * instant the user changes language (the signal read registers the template as a
 * consumer, so even OnPush components update).
 */
@Injectable({ providedIn: 'root' })
export class LocaleFormatService {
  private readonly language = inject(CommunitycentrumLanguageService);

  /** Current BCP-47 tag, tracked reactively via the language signal. */
  private tag(): string {
    return langByCode(this.language.$lang()).tag;
  }

  /** e.g. "5 January 2026" / "5. Januar 2026". */
  formatDate(
    value: Date | number,
    options: Intl.DateTimeFormatOptions = { dateStyle: 'long' },
  ): string {
    return new Intl.DateTimeFormat(this.tag(), options).format(value);
  }

  /** e.g. "09:07 AM" (en) / "09:07" (24h locales). */
  formatTime(
    value: Date | number,
    options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' },
  ): string {
    return new Intl.DateTimeFormat(this.tag(), options).format(value);
  }

  /** Date and time together, medium date + short time. */
  formatDateTime(value: Date | number): string {
    return new Intl.DateTimeFormat(this.tag(), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(value);
  }

  /** e.g. "1,234" (en) / "1.234" (de). */
  formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(this.tag(), options).format(value);
  }

  /** Locale-aware currency, for future paid features. e.g. "€12.00" / "12,00 €". */
  formatCurrency(
    value: number,
    currency: string,
    options?: Intl.NumberFormatOptions,
  ): string {
    return new Intl.NumberFormat(this.tag(), {
      style: 'currency',
      currency,
      ...options,
    }).format(value);
  }
}
