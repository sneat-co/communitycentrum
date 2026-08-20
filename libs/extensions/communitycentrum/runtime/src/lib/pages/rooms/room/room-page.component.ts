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
import { CommunitycentrumLanguageService } from '../../../services/communitycentrum-language.service';
import { LocaleFormatService } from '../../../services/locale-format.service';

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
          <ion-back-button [defaultHref]="'../'" [text]="copy().common.back" />
        </ion-buttons>
        <ion-title>{{ roomTitle() }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      @if (room; as room) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{
              languageService.roomName(room.id)
            }}</ion-card-title>
            <ion-card-subtitle>{{ copy().pages.room.subtitle }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ion-list>
              <ion-item>
                <ion-label>
                  {{ copy().common.capacity }}
                  <p>{{ capacityLabel(room.capacity) }}</p>
                </ion-label>
              </ion-item>
              <ion-item>
                <ion-label>
                  {{ copy().common.availability }}
                  <p>{{ sampleHours() }}</p>
                </ion-label>
              </ion-item>
              <ion-item>
                <ion-label>
                  {{ copy().pages.room.mappingLabel }}
                  <p><code>dwelling</code> / {{ room.assetSubtype }}</p>
                </ion-label>
              </ion-item>
            </ion-list>
            <p>
              <ion-note>{{ copy().pages.room.note }}</ion-note>
            </p>
          </ion-card-content>
        </ion-card>
      } @else {
        <ion-card>
          <ion-card-content>
            <ion-note>{{ copy().pages.room.notFound }}</ion-note>
          </ion-card-content>
        </ion-card>
      }
    </ion-content>
  `,
})
export class RoomPageComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly localeFormat = inject(LocaleFormatService);

  protected readonly copy = this.languageService.$copy;

  protected readonly room = findCommunitycentrumRoom(
    this.route.snapshot.paramMap.get('roomID'),
  );

  protected roomTitle(): string {
    return this.room
      ? this.languageService.roomName(this.room.id)
      : this.copy().pages.room.fallbackTitle;
  }

  // "Up to {n} people" with the number formatted for the current locale.
  protected capacityLabel(capacity: number): string {
    return this.copy().common.upToPeople.replace(
      '{n}',
      this.localeFormat.formatNumber(capacity),
    );
  }

  // Illustrative opening hours (09:00–17:00), rendered via the Intl time helper
  // so the format follows the chosen language (e.g. 24h vs. AM/PM).
  protected sampleHours(): string {
    const open = new Date(2026, 0, 1, 9, 0);
    const close = new Date(2026, 0, 1, 17, 0);
    return `${this.localeFormat.formatTime(open)} – ${this.localeFormat.formatTime(close)}`;
  }
}
