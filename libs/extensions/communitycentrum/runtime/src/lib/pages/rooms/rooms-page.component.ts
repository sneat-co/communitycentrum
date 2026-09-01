import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  IonSkeletonText,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { SpaceBaseComponent, SpaceComponentBaseParams } from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { IRoomAsset, RoomAssetsService } from '../../services/room-assets.service';

// Rooms section — a first-class NoticeBoard.cc experience over the Assetus
// extension (rooms are Assetus `dwelling` assets). Reads the centre's rooms
// straight off `GET /v0/assetus/assets?spaceID=` (RoomAssetsService), filtered
// client-side to `dwelling`. Read-only: no create/edit — that ships with the
// venue-asset work (spec/plans/venue-booking-journey.md Tasks 4-6).
@Component({
  selector: 'communitycentrum-rooms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SpaceServiceModule,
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
    IonSkeletonText,
    IonText,
  ],
  providers: [{ provide: ClassName, useValue: 'RoomsPageComponent' }, SpaceComponentBaseParams],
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
        @if ($error(); as error) {
          <ion-item lines="none">
            <ion-text color="danger">{{ error }}</ion-text>
          </ion-item>
        } @else if ($rooms(); as rooms) {
          <ion-list>
            @for (room of rooms; track room.id) {
              <ion-item button [routerLink]="[room.id]" routerDirection="root">
                <ion-icon name="albums" slot="start" />
                <ion-label>{{ languageService.roomName(room.id, room.name) }}</ion-label>
              </ion-item>
            } @empty {
              <ion-item lines="none">
                <ion-label class="ion-text-wrap">
                  <p>{{ page().empty }}</p>
                  <p>
                    <ion-note>{{ page().emptyNote }}</ion-note>
                  </p>
                </ion-label>
              </ion-item>
            }
          </ion-list>
        } @else {
          <ion-item lines="none">
            <ion-skeleton-text [animated]="true" style="width: 60%" />
          </ion-item>
        }
      </ion-card>
    </ion-content>
  `,
})
export class RoomsPageComponent extends SpaceBaseComponent {
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly roomAssetsService = inject(RoomAssetsService);

  protected page = () => this.languageService.$copy().pages.rooms;

  protected readonly $rooms = signal<IRoomAsset[] | undefined>(undefined);
  protected readonly $error = signal<string | undefined>(undefined);

  constructor() {
    super();
    this.spaceIDChanged$
      .pipe(
        switchMap((spaceID) => {
          this.$rooms.set(undefined);
          this.$error.set(undefined);
          if (!spaceID) {
            return of(undefined);
          }
          return this.roomAssetsService.listRooms(spaceID).pipe(
            // catchError INSIDE the switchMap: a failed read must not
            // complete the outer stream, or switching space would go dead.
            catchError((err) => {
              this.errorLogger.logError(err, 'Failed to load rooms');
              this.$error.set(this.page().error);
              return of(undefined);
            }),
          );
        }),
      )
      .subscribe((rooms) => this.$rooms.set(rooms));
  }
}
