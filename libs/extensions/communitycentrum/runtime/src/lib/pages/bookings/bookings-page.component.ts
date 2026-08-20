import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  IonBadge,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

// Bookings section. Intended to be backed by the Bookius extension (room /
// resource bookings). Bookius's data model is solid but its API endpoints are
// still stubs, so this is a roadmap placeholder — no bookings are created yet.
@Component({
  selector: 'communitycentrum-bookings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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
    IonBadge,
    IonNote,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>Bookings</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>
            Room bookings <ion-badge color="medium">Coming soon</ion-badge>
          </ion-card-title>
          <ion-card-subtitle>Planned: Bookius</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          Let members reserve rooms and resources for a time slot.
          <p>
            <ion-note
              >The Bookius data model exists, but its backend endpoints are still
              stubs — bookings are not yet created. Tracked as a known gap.</ion-note
            >
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class BookingsPageComponent {}
