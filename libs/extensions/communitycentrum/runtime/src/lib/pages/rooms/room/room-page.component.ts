import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  IonSkeletonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { SpaceBaseComponent, SpaceComponentBaseParams } from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { combineLatest, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { CommunitycentrumLanguageService } from '../../../services/communitycentrum-language.service';
import { IRoomAsset, RoomAssetsService } from '../../../services/room-assets.service';

// Room detail page (rooms/:roomID). Reads the room off the same real Assetus
// read RoomsPageComponent uses (GET /v0/assetus/assets?spaceID=, matched by
// id) — no separate single-asset fetch. No fake capacity, no fake opening
// hours: facilities, availability and bookings stay scaffold-level notes
// until the venue-asset and booking work lands
// (spec/plans/venue-booking-journey.md Tasks 4-6). Back button returns to the
// list.
@Component({
  selector: 'communitycentrum-room-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    SpaceServiceModule,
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
    IonSkeletonText,
  ],
  providers: [{ provide: ClassName, useValue: 'RoomPageComponent' }, SpaceComponentBaseParams],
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
      @if ($error(); as error) {
        <ion-card>
          <ion-card-content>
            <ion-note color="danger">{{ error }}</ion-note>
          </ion-card-content>
        </ion-card>
      } @else if ($room(); as room) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>{{ languageService.roomName(room.id, room.name) }}</ion-card-title>
            <ion-card-subtitle>{{ copy().pages.room.subtitle }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            @if (room.description) {
              <p>{{ room.description }}</p>
            }
            <ion-list>
              @if (room.type) {
                <ion-item>
                  <ion-label>
                    {{ copy().pages.room.mappingLabel }}
                    <p><code>dwelling</code> / {{ room.type }}</p>
                  </ion-label>
                </ion-item>
              }
            </ion-list>
            <p>
              <ion-note>{{ copy().pages.room.note }}</ion-note>
            </p>
          </ion-card-content>
        </ion-card>
      } @else if ($room() === null) {
        <ion-card>
          <ion-card-content>
            <ion-note>{{ copy().pages.room.notFound }}</ion-note>
          </ion-card-content>
        </ion-card>
      } @else {
        <ion-card>
          <ion-card-content>
            <ion-skeleton-text [animated]="true" style="width: 60%" />
          </ion-card-content>
        </ion-card>
      }
    </ion-content>
  `,
})
export class RoomPageComponent extends SpaceBaseComponent {
  protected readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly roomAssetsService = inject(RoomAssetsService);

  protected readonly copy = this.languageService.$copy;

  // undefined = loading; null = confirmed not found; IRoomAsset = found.
  protected readonly $room = signal<IRoomAsset | null | undefined>(undefined);
  protected readonly $error = signal<string | undefined>(undefined);

  constructor() {
    super();
    combineLatest([this.spaceIDChanged$, this.route.paramMap])
      .pipe(
        // Angular's Router never completes route.paramMap on deactivation, and
        // combineLatest only completes once EVERY source completes — so
        // without this, spaceIDChanged$ completing on destroy would not be
        // enough to end the subscription: it would silently outlive the
        // destroyed component, along with its signals and service reference.
        this.takeUntilDestroyed(),
        switchMap(([spaceID, paramMap]) => {
          const roomID = paramMap.get('roomID');
          this.$room.set(undefined);
          this.$error.set(undefined);
          if (!spaceID || !roomID) {
            return of(undefined);
          }
          return this.roomAssetsService.listRooms(spaceID).pipe(
            map((rooms) => rooms.find((r) => r.id === roomID) ?? null),
            // catchError INSIDE the switchMap: a failed read must not
            // complete the outer stream, or switching space would go dead.
            catchError((err) => {
              this.errorLogger.logError(err, 'Failed to load this room');
              this.$error.set(this.copy().pages.room.error);
              return of(undefined);
            }),
          );
        }),
      )
      .subscribe((room) => this.$room.set(room));
  }

  protected roomTitle(): string {
    const room = this.$room();
    if (room) {
      return this.languageService.roomName(room.id, room.name);
    }
    if (room === null) {
      return this.copy().pages.room.fallbackTitle;
    }
    return this.copy().common.loading;
  }
}
