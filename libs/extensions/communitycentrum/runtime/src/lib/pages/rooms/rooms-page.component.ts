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
import { COMMUNITYCENTRUM_ROOMS } from './rooms';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { LocaleFormatService } from '../../services/locale-format.service';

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
        <ion-title>{{ page().title }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>{{ page().cardTitle }}</ion-card-title>
          <ion-card-subtitle>{{ page().subtitle }}</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          {{ page().leadBefore }}<code>dwelling</code>{{ page().leadAfter }}
          <p>
            <ion-note>{{ page().note }}</ion-note>
          </p>
        </ion-card-content>
        <ion-list>
          @for (room of rooms; track room.id) {
            <ion-item button [routerLink]="[room.id]" routerDirection="root">
              <ion-icon name="albums" slot="start" />
              <ion-label>
                {{ languageService.roomName(room.id) }}
                <p>{{ capacityLabel(room.capacity) }}</p>
              </ion-label>
            </ion-item>
          }
        </ion-list>
      </ion-card>
    </ion-content>
  `,
})
export class RoomsPageComponent {
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly localeFormat = inject(LocaleFormatService);

  protected readonly rooms = COMMUNITYCENTRUM_ROOMS;
  protected page = () => this.languageService.$copy().pages.rooms;

  // "Up to {n} people" with the number formatted for the current locale.
  protected capacityLabel(capacity: number): string {
    return this.languageService
      .$copy()
      .common.upToPeople.replace('{n}', this.localeFormat.formatNumber(capacity));
  }
}
