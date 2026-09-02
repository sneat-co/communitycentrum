import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonItem,
  IonItemDivider,
  IonLabel,
  IonMenuButton,
  IonNote,
  IonSkeletonText,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { Decimal64p2Pipe } from '@sneat/components';
import type { IHappeningContext, IHappeningPrice, WeekdayCode2 } from '@sneat/extension-calendarius-contract';
import { CalendariusSpaceService, HappeningService, HappeningServiceModule } from '@sneat/extension-calendarius-ui';
import { SpaceBaseComponent, SpaceComponentBaseParams } from '@sneat/space-components';
import type { ISpaceContext } from '@sneat/space-models';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { combineLatest, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { LocaleFormatService } from '../../services/locale-format.service';
import {
  WEEKDAY_ORDER,
  groupRecurringByWeekday,
  weekdayReferenceDate,
  type RecurringByWeekday,
} from './calendar-grouping';
import { earliestSingleSlot, parseSlotStart, parseTimeOfDay, sortUpcomingSingles } from './calendar-singles';

// Calendar section. Backed by the Calendarius extension (production): the
// centre's schedule of classes, events and recurring happenings, read
// directly off Firestore via CalendariusSpaceService (recurringHappenings
// briefs on spaces/{id}/ext/calendarius) and HappeningService.watchUpcomingSingles
// (spaces/{id}/ext/calendarius/happenings), both member-gated by the shared
// space rule ("spaces/{space}/{document=**}") — the same read mechanism
// Contacts already uses. No new backend endpoint: platform convention is
// reads via client Firestore, writes via HTTP.
//
// HappeningService is imported per-page via HappeningServiceModule (not
// app-wide via provideCalendarius) — this page only ever reads.
// CalendariusSpaceService is provided directly below for the same reason,
// without pulling in CalendariusServicesModule's HappeningSlotModalService,
// which this read-only page has no use for.
//
// The two sections (upcoming singles, weekly recurring schedule) fetch and
// error independently: watchUpcomingSingles needs a composite Firestore index
// (type == + status == + dateMax >=) that is NOT currently declared for this
// collection (known platform defect — see docs/defects/calendarius-firestore-indexes.md),
// so it may fail in production while the recurring-briefs read (a single-doc
// watch, no query) keeps working. A single shared error state would wrongly
// blank the whole card when only one of the two fails.
//
// Subscribes on spaceIDChanged$ (fires once per actual space change), not the
// richer spaceChanged$ (which re-fires on every ref→brief→dbo emission and
// would tear down and recreate both Firestore watches on every one of those) —
// matching the Contacts/Rooms precedent. watchUpcomingSingles needs a full
// ISpaceContext, not just an id, so a minimal one is built from $spaceType();
// ISpaceContext's brief/dbo fields are optional and unused by the query.
//
// KNOWN GAP: there is no "add happening" link. Creating a happening has a
// working endpoint (happenings/create_happening) and calendarius-ui even
// ships a reusable HappeningFormComponent — but NoticeBoard.cc does not
// compose it anywhere yet, so there is no wired create surface here. Recorded
// in ROADMAP.md rather than linking to a route that doesn't exist.
@Component({
  selector: 'communitycentrum-calendar-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SpaceServiceModule,
    HappeningServiceModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonMenuButton,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonItemDivider,
    IonNote,
    IonItem,
    IonLabel,
    IonSkeletonText,
    IonText,
  ],
  providers: [
    { provide: ClassName, useValue: 'CalendarPageComponent' },
    SpaceComponentBaseParams,
    CalendariusSpaceService,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>{{ page().title }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>{{ page().cardTitle }}</ion-card-title>
          <ion-card-subtitle>{{ page().subtitle }}</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          {{ page().lead }}
          <p>
            <ion-note>{{ page().note }}</ion-note>
          </p>
        </ion-card-content>

        <ion-item-divider>{{ page().upcomingHeading }}</ion-item-divider>
        @if ($upcomingError(); as error) {
          <ion-item lines="none">
            <ion-text color="danger">{{ error }}</ion-text>
          </ion-item>
        } @else if ($upcoming(); as upcoming) {
          @for (happening of upcoming; track happening.id) {
            <ion-item lines="inset">
              <ion-label class="ion-text-wrap">
                <h3>{{ happening.brief?.title }}</h3>
                @if (singleWhen(happening); as when) {
                  <p>{{ when }}</p>
                }
              </ion-label>
              @if (happening.brief?.prices?.length) {
                <ion-note slot="end">
                  @for (price of happening.brief.prices; track price.id) {
                    <div>{{ priceLabel(price) }}</div>
                  }
                </ion-note>
              }
            </ion-item>
          } @empty {
            <ion-item lines="none">
              <ion-note>{{ page().upcomingEmpty }}</ion-note>
            </ion-item>
          }
        } @else {
          <ion-item lines="none">
            <ion-skeleton-text [animated]="true" style="width: 60%" />
          </ion-item>
        }

        <ion-item-divider>{{ page().recurringHeading }}</ion-item-divider>
        @if ($recurringError(); as error) {
          <ion-item lines="none">
            <ion-text color="danger">{{ error }}</ion-text>
          </ion-item>
        } @else if ($recurringRows(); as rows) {
          @for (row of rows; track row.weekday) {
            <ion-item lines="none">
              <ion-label>
                <strong>{{ weekdayLabel(row.weekday) }}</strong>
              </ion-label>
            </ion-item>
            @for (entry of row.entries; track entry.happening.id + ':' + entry.slot.start?.time) {
              <ion-item lines="inset">
                <ion-label class="ion-text-wrap">
                  {{ entry.happening.brief.title }}
                  @if (recurringTimeLabel(entry.slot.start?.time); as time) {
                    <p>{{ time }}</p>
                  }
                </ion-label>
                @if (entry.happening.brief.prices?.length) {
                  <ion-note slot="end">
                    @for (price of entry.happening.brief.prices; track price.id) {
                      <div>{{ priceLabel(price) }}</div>
                    }
                  </ion-note>
                }
              </ion-item>
            }
          } @empty {
            <ion-item lines="none">
              <ion-note>{{ page().recurringEmpty }}</ion-note>
            </ion-item>
          }
        } @else {
          <ion-item lines="none">
            <ion-skeleton-text [animated]="true" style="width: 60%" />
          </ion-item>
        }
      </ion-card>
    </ion-content>
  `,
})
export class CalendarPageComponent extends SpaceBaseComponent {
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly localeFormat = inject(LocaleFormatService);
  private readonly calendariusSpaceService = inject(CalendariusSpaceService);
  private readonly happeningService = inject(HappeningService);
  private readonly decimal64p2 = new Decimal64p2Pipe();

  protected page = () => this.languageService.$copy().pages.calendar;

  protected readonly $upcoming = signal<readonly IHappeningContext[] | undefined>(undefined);
  protected readonly $recurring = signal<RecurringByWeekday | undefined>(undefined);
  protected readonly $upcomingError = signal<string | undefined>(undefined);
  protected readonly $recurringError = signal<string | undefined>(undefined);

  protected readonly $recurringRows = computed(() => {
    const recurring = this.$recurring();
    if (!recurring) {
      return undefined;
    }
    return WEEKDAY_ORDER.map((weekday) => ({ weekday, entries: recurring.get(weekday) ?? [] })).filter(
      (row) => row.entries.length > 0,
    );
  });

  constructor() {
    super();
    this.spaceIDChanged$
      .pipe(
        switchMap((spaceID) => {
          this.$upcoming.set(undefined);
          this.$recurring.set(undefined);
          this.$upcomingError.set(undefined);
          this.$recurringError.set(undefined);
          if (!spaceID) {
            return of(undefined);
          }
          const space: ISpaceContext = { id: spaceID, type: this.$spaceType() };
          return combineLatest([
            // catchError INSIDE the switchMap, per-branch: a failed watch
            // must not complete the outer stream (or switching space would
            // go dead), and one section's failure must not blank the other's
            // — the two reads are independent (see class comment).
            this.happeningService.watchUpcomingSingles(space).pipe(
              catchError((err) => {
                this.errorLogger.logError(err, 'Failed to load upcoming happenings');
                this.$upcomingError.set(this.page().error);
                return of(undefined);
              }),
            ),
            this.calendariusSpaceService.watchBriefs(spaceID, (dbo) => dbo?.recurringHappenings ?? {}).pipe(
              catchError((err) => {
                this.errorLogger.logError(err, 'Failed to load recurring schedule');
                this.$recurringError.set(this.page().error);
                return of(undefined);
              }),
            ),
          ]);
        }),
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }
        const [upcoming, recurringBriefs] = result;
        if (upcoming) {
          this.$upcoming.set(sortUpcomingSingles(upcoming));
        }
        if (recurringBriefs) {
          this.$recurring.set(groupRecurringByWeekday(recurringBriefs));
        }
      });
  }

  protected weekdayLabel(weekday: WeekdayCode2): string {
    return this.localeFormat.formatDate(weekdayReferenceDate(weekday), {
      weekday: 'long',
      timeZone: 'UTC',
    });
  }

  protected singleWhen(happening: IHappeningContext): string | undefined {
    const start = parseSlotStart(earliestSingleSlot(happening));
    return start ? this.localeFormat.formatDateTime(start) : undefined;
  }

  /**
   * Locale-formatted time-of-day for a recurring slot (e.g. "09:00 AM" / "09:00").
   *
   * timeZone: 'UTC' is required here, not cosmetic: parseTimeOfDay anchors the
   * bare "HH:MM" onto a fixed UTC reference instant (see calendar-singles.ts),
   * mirroring weekdayLabel's own UTC-pinned weekdayReferenceDate above. Without
   * forcing UTC at the format call too, Intl renders the instant in the
   * VIEWER's local timezone instead of the wall-clock time the data actually
   * means — e.g. a "09:00" slot rendered to a Warsaw-zoned browser (UTC+1/+2)
   * as "10:00" or "11:00". This was shipped broken in the initial version of
   * this page; caught by adversarial review, not by CI (runners default UTC,
   * where the bug is invisible) — see calendar-page.component.spec.ts's
   * TZ-pinned regression test.
   */
  protected recurringTimeLabel(time: string | undefined): string | undefined {
    const parsed = parseTimeOfDay(time);
    return parsed
      ? this.localeFormat.formatTime(parsed, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
      : undefined;
  }

  // Decimal64p2Pipe converts the wire-form integer minor units to a plain
  // decimal (e.g. 1250 -> 12.5); LocaleFormatService.formatCurrency does the
  // locale-aware symbol/placement via Intl, re-formatting on language switch —
  // unlike Angular's built-in CurrencyPipe, which is locked to the bootstrap
  // LOCALE_ID (see locale-format.service.ts's header comment for why).
  protected priceLabel(price: IHappeningPrice): string {
    return this.localeFormat.formatCurrency(this.decimal64p2.transform(price.amount.value), price.amount.currency);
  }
}
