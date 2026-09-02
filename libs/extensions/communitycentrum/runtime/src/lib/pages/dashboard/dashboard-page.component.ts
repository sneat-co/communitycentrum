import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { COMMUNITYCENTRUM_SERVICE } from '@sneat/extension-communitycentrum-contract';
import { CONTACTUS_SPACE_SERVICE } from '@sneat/extension-contactus-contract';
import { SpaceBaseComponent, SpaceComponentBaseParams } from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { combineLatest, of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { LocaleFormatService } from '../../services/locale-format.service';
import { RoomAssetsService } from '../../services/room-assets.service';

// NoticeBoard.cc dashboard: the community-centre home screen. A native summary
// that links out to the other six sections. Sections come from the extension
// service so the menu, routes and this page stay in sync.
//
// Trailing counts: Contacts and Rooms already have real, wired list services
// (CONTACTUS_SPACE_SERVICE, RoomAssetsService — the same ones their own pages
// use), so their counts are real. Calendar deliberately stays an honest "—":
// the Calendar PAGE is now live (CalendariusSpaceService/HappeningService),
// but a dashboard-summary COUNT for it needs its own definition — upcoming
// this week? total recurring slots? — that this change does not decide.
// Tracked as a gap in ROADMAP.md rather than guessed at here.
@Component({
  selector: 'communitycentrum-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SpaceServiceModule,
    RouterLink,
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
    IonList,
    IonItem,
    IonIcon,
    IonLabel,
    IonNote,
  ],
  providers: [{ provide: ClassName, useValue: 'DashboardPageComponent' }, SpaceComponentBaseParams],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>{{ copy().pages.dashboard.title }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>{{ copy().pages.dashboard.cardTitle }}</ion-card-title>
          <ion-card-subtitle>{{
            copy().pages.dashboard.subtitle
          }}</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          {{ copy().pages.dashboard.lead }}
          <p>
            <ion-note
              >{{ copy().common.today }}: {{ todayLabel() }}</ion-note
            >
          </p>
        </ion-card-content>
        <ion-list>
          @for (section of sections; track section.segment) {
            <ion-item
              button
              [routerLink]="['..', section.segment]"
              routerDirection="root"
            >
              <ion-icon [name]="section.icon" slot="start" />
              <ion-label>{{ languageService.navLabel(section.segment) }}</ion-label>
              @if (sectionCount(section.segment); as count) {
                <ion-note slot="end">{{ count }}</ion-note>
              }
            </ion-item>
          }
        </ion-list>
      </ion-card>
    </ion-content>
  `,
})
export class DashboardPageComponent extends SpaceBaseComponent {
  private readonly service = inject(COMMUNITYCENTRUM_SERVICE);
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly localeFormat = inject(LocaleFormatService);
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);
  private readonly roomAssetsService = inject(RoomAssetsService);

  protected readonly copy = this.languageService.$copy;

  // Every section except the dashboard itself (this is the dashboard).
  protected readonly sections = this.service
    .sections()
    .filter((s) => s.segment !== 'dashboard');

  protected readonly $contactsCount = signal<number | undefined>(undefined);
  protected readonly $roomsCount = signal<number | undefined>(undefined);

  constructor() {
    super();
    this.spaceIDChanged$
      .pipe(
        switchMap((spaceID) => {
          this.$contactsCount.set(undefined);
          this.$roomsCount.set(undefined);
          if (!spaceID) {
            return of(undefined);
          }
          return combineLatest([
            // catchError INSIDE the switchMap, per-branch: one failing count
            // must not blank the other, and must not complete the outer stream.
            this.contactusSpaceService.watchContactBriefs(spaceID).pipe(
              catchError((err) => {
                this.errorLogger.logError(err, 'Failed to load contacts count');
                return of(undefined);
              }),
            ),
            this.roomAssetsService.listRooms(spaceID).pipe(
              catchError((err) => {
                this.errorLogger.logError(err, 'Failed to load rooms count');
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
        const [contacts, rooms] = result;
        this.$contactsCount.set(contacts?.length);
        this.$roomsCount.set(rooms?.length);
      });
  }

  // Today's date, formatted for the current language via Intl (not a DatePipe,
  // which is locked to the bootstrap LOCALE_ID). Re-formats on language switch.
  protected todayLabel(): string {
    return this.localeFormat.formatDate(new Date());
  }

  /** Trailing badge text per nav section — real counts, an honest "—", or nothing. */
  protected sectionCount(segment: string): string | undefined {
    switch (segment) {
      case 'contacts':
        return this.formatCount(this.$contactsCount());
      case 'rooms':
        return this.formatCount(this.$roomsCount());
      case 'calendar':
        return '—';
      default:
        return undefined;
    }
  }

  private formatCount(count: number | undefined): string | undefined {
    return count === undefined ? undefined : this.localeFormat.formatNumber(count);
  }
}
