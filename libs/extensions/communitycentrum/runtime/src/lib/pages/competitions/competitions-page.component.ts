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

// Competitions section. Intended to surface local competitions via Competios.
// Competios has a real frontend, but it is a standalone app package — not yet
// refactored into a composable @sneat/extension-competios-* library — so this is
// a roadmap placeholder until that extraction lands.
@Component({
  selector: 'communitycentrum-competitions-page',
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
        <ion-title>Competitions</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>
            Local competitions <ion-badge color="medium">Coming soon</ion-badge>
          </ion-card-title>
          <ion-card-subtitle>Planned: Competios</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          Run and follow local competitions and tournaments at the centre.
          <p>
            <ion-note
              >Competios has a working UI, but it is a standalone app that is not
              yet a composable Sneat extension. This section is a roadmap
              placeholder until that library extraction lands. Tracked as a known
              gap.</ion-note
            >
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class CompetitionsPageComponent {}
