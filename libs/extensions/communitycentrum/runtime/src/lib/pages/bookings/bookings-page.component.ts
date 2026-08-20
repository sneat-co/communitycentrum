import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';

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
        <ion-title>{{ page().title }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>
            {{ page().cardTitle }}
            <ion-badge color="medium">{{ page().comingSoon }}</ion-badge>
          </ion-card-title>
          <ion-card-subtitle>{{ page().subtitle }}</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          {{ page().lead }}
          <p>
            <ion-note>{{ page().note }}</ion-note>
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class BookingsPageComponent {
  private readonly languageService = inject(CommunitycentrumLanguageService);
  protected page = () => this.languageService.$copy().pages.bookings;
}
