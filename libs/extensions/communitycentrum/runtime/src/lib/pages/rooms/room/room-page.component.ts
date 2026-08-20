import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { findCommunitycentrumRoom } from '../rooms';

// Room detail page (rooms/:roomID). Scaffold structure only: it shows the seed
// room's illustrative capacity and the Assetus subtype it maps to. Details,
// facilities, availability and bookings arrive once the room is a real Assetus
// asset with a Calendarius-backed calendar. Back button returns to the list.
@Component({
  selector: 'communitycentrum-room-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="../" />
        </ion-buttons>
        <ion-title>{{ room?.name || 'Room' }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      @if (room; as room) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{ room.name }}</ion-card-title>
            <ion-card-subtitle>Backed by Assetus</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ion-list>
              <ion-item>
                <ion-label>
                  Capacity
                  <p>Up to {{ room.capacity }} people</p>
                </ion-label>
              </ion-item>
              <ion-item>
                <ion-label>
                  Assetus mapping
                  <p><code>dwelling</code> / {{ room.assetSubtype }}</p>
                </ion-label>
              </ion-item>
            </ion-list>
            <p>
              <ion-note
                >Facilities, availability and bookings appear once this room is a
                real Assetus asset with a Calendarius calendar.</ion-note
              >
            </p>
          </ion-card-content>
        </ion-card>
      } @else {
        <ion-card>
          <ion-card-content>
            <ion-note>Room not found.</ion-note>
          </ion-card-content>
        </ion-card>
      }
    </ion-content>
  `,
})
export class RoomPageComponent {
  private readonly route = inject(ActivatedRoute);

  protected readonly room = findCommunitycentrumRoom(
    this.route.snapshot.paramMap.get('roomID'),
  );
}
