import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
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

// Calendar section. Backed by the Calendarius extension (the Sneat recurrence
// engine): centre-wide schedule of happenings, classes and events. This page is
// the NoticeBoard.cc entry point; the Calendarius UI is composed in once its
// contract service is wired.
@Component({
  selector: 'communitycentrum-calendar-page',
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
    IonNote,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>Calendar</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Centre calendar</ion-card-title>
          <ion-card-subtitle>Backed by Calendarius</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          The community-centre schedule — classes, events and recurring
          happenings — using the Calendarius recurrence engine.
          <p>
            <ion-note
              >Composition of the Calendarius happening list and editor is
              pending its contract service being wired into NoticeBoard.cc.</ion-note
            >
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class CalendarPageComponent {}
