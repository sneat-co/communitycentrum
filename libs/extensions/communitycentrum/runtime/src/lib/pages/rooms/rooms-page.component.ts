import { ChangeDetectionStrategy, Component } from '@angular/core';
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
import { COMMUNITYCENTRUM_ROOMS } from './rooms';

// Rooms section — a first-class NoticeBoard.cc experience over the Assetus
// extension (rooms are Assetus `dwelling` assets). Lists the centre's rooms;
// each item opens the room detail page (rooms/:roomID).
@Component({
  selector: 'communitycentrum-rooms-page',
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
    IonNote,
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
        <ion-title>Rooms</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Centre rooms</ion-card-title>
          <ion-card-subtitle>Backed by Assetus</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          The centre's bookable spaces, modelled as Assetus <code>dwelling</code>
          assets. Select a room to see its details.
          <p>
            <ion-note
              >Rooms below are seed examples; real rooms load from Assetus once
              its asset service is wired.</ion-note
            >
          </p>
        </ion-card-content>
        <ion-list>
          @for (room of rooms; track room.id) {
            <ion-item button [routerLink]="[room.id]" routerDirection="root">
              <ion-icon name="albums" slot="start" />
              <ion-label>
                {{ room.name }}
                <p>Up to {{ room.capacity }} people</p>
              </ion-label>
            </ion-item>
          }
        </ion-list>
      </ion-card>
    </ion-content>
  `,
})
export class RoomsPageComponent {
  protected readonly rooms = COMMUNITYCENTRUM_ROOMS;
}
