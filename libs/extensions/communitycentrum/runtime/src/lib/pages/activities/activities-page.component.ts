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

// Activities section. Intended to surface the ToGethered extension's regular
// activities, occurrences and notices (the "notice board" primitive). The
// ToGethered UI is an early scaffold with routes still TODO, so this is a
// roadmap placeholder for now.
@Component({
  selector: 'communitycentrum-activities-page',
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
        <ion-title>Activities</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>
            Community activities <ion-badge color="medium">Coming soon</ion-badge>
          </ion-card-title>
          <ion-card-subtitle>Planned: ToGethered</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          Weekly timetable, regular groups and the community notice board.
          <p>
            <ion-note
              >This reuses ToGethered's <code>regularActivities</code>,
              <code>regularOccurrences</code> and <code>regularNotices</code>
              model. The ToGethered UI is an early scaffold, so this section is a
              roadmap placeholder. Tracked as a known gap.</ion-note
            >
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class ActivitiesPageComponent {}
