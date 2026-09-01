import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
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
  IonMenuButton,
  IonNote,
  IonSkeletonText,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { IIdAndBrief } from '@sneat/core';
import { CONTACTUS_SPACE_SERVICE, IContactBrief } from '@sneat/extension-contactus-contract';
import { getContactTitle } from '@sneat/extension-contactus-ui';
import { SpaceBaseComponent, SpaceComponentBaseParams } from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';

// Contacts section. Backed by the Contactus extension (production): centre
// members, staff, instructors and partner organisations. Roles are group-scoped
// in Contactus (member / customer), which NoticeBoard.cc reuses as-is. Reads
// the space's contact briefs via the injected CONTACTUS_SPACE_SERVICE — real
// data, no fake seed rows.
@Component({
  selector: 'communitycentrum-contacts-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SpaceServiceModule,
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
    IonItem,
    IonLabel,
    IonSkeletonText,
    IonText,
  ],
  providers: [{ provide: ClassName, useValue: 'ContactsPageComponent' }, SpaceComponentBaseParams],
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
        @if ($error(); as error) {
          <ion-item lines="none">
            <ion-text color="danger">{{ error }}</ion-text>
          </ion-item>
        } @else if ($contacts(); as contacts) {
          @for (contact of contacts; track contact.id) {
            <ion-item lines="inset">
              <ion-label>{{ contactTitle(contact) }}</ion-label>
            </ion-item>
          } @empty {
            <ion-item lines="none">
              <ion-note>{{ page().empty }}</ion-note>
            </ion-item>
          }
        } @else {
          <ion-item lines="none">
            <ion-skeleton-text [animated]="true" style="width: 60%" />
          </ion-item>
        }
      </ion-card>
    </ion-content>
  `,
})
export class ContactsPageComponent extends SpaceBaseComponent {
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);

  protected page = () => this.languageService.$copy().pages.contacts;

  protected readonly $contacts = signal<IIdAndBrief<IContactBrief>[] | undefined>(undefined);
  protected readonly $error = signal<string | undefined>(undefined);

  constructor() {
    super();
    this.spaceIDChanged$
      .pipe(
        switchMap((spaceID) => {
          this.$contacts.set(undefined);
          this.$error.set(undefined);
          if (!spaceID) {
            return of(undefined);
          }
          return this.contactusSpaceService.watchContactBriefs(spaceID).pipe(
            // catchError INSIDE the switchMap: a failed watch must not
            // complete the outer stream, or switching space would go dead.
            catchError((err) => {
              this.errorLogger.logError(err, 'Failed to load contacts');
              this.$error.set(this.page().error);
              return of(undefined);
            }),
          );
        }),
      )
      .subscribe((contacts) => this.$contacts.set(contacts));
  }

  protected contactTitle(contact: IIdAndBrief<IContactBrief>): string {
    return getContactTitle(contact);
  }
}
