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
} from '@ionic/angular';
import { SpaceBaseComponent, SpaceComponentBaseParams } from '@sneat/space-components';
import { SpaceServiceModule } from '@sneat/space-services';
import { ClassName } from '@sneat/ui';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { NoticesBoardComponent } from './notices-board.component';

// Activities section: the still-scaffold ToGethered timetable card (roadmap
// placeholder — the ToGethered UI has no routes yet) PLUS, below it, the
// real notice board (Task 9 of spec/plans/notices-v1.md). Notices are folded
// in HERE rather than an eighth nav item: REQ:seven-item-scaffold fixes the
// nav at seven sections and copy.spec.ts asserts exactly that count — see
// the plan's Open Questions on nav placement for the (cheap, reopenable)
// alternative.
//
// Extends SpaceBaseComponent (unlike its earlier placeholder-only version)
// purely to get `$spaceID()` for the notice board child — this page itself
// still reads nothing off ToGethered.
@Component({
  selector: 'communitycentrum-activities-page',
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
    IonBadge,
    IonNote,
    NoticesBoardComponent,
  ],
  providers: [{ provide: ClassName, useValue: 'ActivitiesPageComponent' }, SpaceComponentBaseParams],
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

        @if ($spaceID(); as spaceID) {
          <communitycentrum-notices-board [spaceID]="spaceID" />
        }
      </ion-card>
    </ion-content>
  `,
})
export class ActivitiesPageComponent extends SpaceBaseComponent {
  private readonly languageService = inject(CommunitycentrumLanguageService);
  protected page = () => this.languageService.$copy().pages.activities;
}
