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
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { COMMUNITYCENTRUM_SERVICE } from '@sneat/extension-communitycentrum-contract';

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
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>Dashboard</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Your community centre</ion-card-title>
          <ion-card-subtitle>NoticeBoard.cc</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          Run your community centre in one place — calendar, rooms, bookings,
          people and community activities. Jump into a section below.
        </ion-card-content>
        <ion-list>
          @for (section of sections; track section.segment) {
            <ion-item
              button
              [routerLink]="['..', section.segment]"
              routerDirection="root"
            >
              <ion-icon [name]="section.icon" slot="start" />
              <ion-label>{{ section.title }}</ion-label>
            </ion-item>
          }
        </ion-list>
      </ion-card>
    </ion-content>
  `,
})
export class DashboardPageComponent {
  private readonly service = inject(COMMUNITYCENTRUM_SERVICE);

  // Every section except the dashboard itself (this is the dashboard).
  protected readonly sections = this.service
    .sections()
    .filter((s) => s.segment !== 'dashboard');
}
