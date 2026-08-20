import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
} from '@ionic/angular/standalone';
import { COMMUNITYCENTRUM_SERVICE } from '@sneat/extension-communitycentrum-contract';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { LocaleFormatService } from '../../services/locale-format.service';

// NoticeBoard.cc dashboard: the community-centre home screen. A native summary
// that links out to the other six sections. Sections come from the extension
// service so the menu, routes and this page stay in sync.
@Component({
  selector: 'communitycentrum-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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
            </ion-item>
          }
        </ion-list>
      </ion-card>
    </ion-content>
  `,
})
export class DashboardPageComponent {
  private readonly service = inject(COMMUNITYCENTRUM_SERVICE);
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly localeFormat = inject(LocaleFormatService);

  protected readonly copy = this.languageService.$copy;

  // Every section except the dashboard itself (this is the dashboard).
  protected readonly sections = this.service
    .sections()
    .filter((s) => s.segment !== 'dashboard');

  // Today's date, formatted for the current language via Intl (not a DatePipe,
  // which is locked to the bootstrap LOCALE_ID). Re-formats on language switch.
  protected todayLabel(): string {
    return this.localeFormat.formatDate(new Date());
  }
}
