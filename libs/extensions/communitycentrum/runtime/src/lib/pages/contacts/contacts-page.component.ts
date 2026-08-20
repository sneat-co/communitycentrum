import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';

// Contacts section. Backed by the Contactus extension (production): centre
// members, staff, instructors and partner organisations. Roles are group-scoped
// in Contactus (member / customer), which NoticeBoard.cc reuses as-is.
@Component({
  selector: 'communitycentrum-contacts-page',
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
          {{ page().lead }}
          <p>
            <ion-note>{{ page().note }}</ion-note>
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class ContactsPageComponent {
  private readonly languageService = inject(CommunitycentrumLanguageService);
  protected page = () => this.languageService.$copy().pages.contacts;
}
