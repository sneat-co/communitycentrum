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
        <ion-title>Contacts</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>People &amp; organisations</ion-card-title>
          <ion-card-subtitle>Backed by Contactus</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          Members, staff, instructors and partner organisations of the centre —
          using the production Contactus extension.
          <p>
            <ion-note
              >Contactus roles are group-scoped (member / customer). A dedicated
              instructor / organisation partition would need customisation and is
              tracked as a known gap.</ion-note
            >
          </p>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class ContactsPageComponent {}
