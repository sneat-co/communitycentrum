import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonCard } from '@ionic/angular/ion-card';
import { IonCardContent } from '@ionic/angular/ion-card-content';
import { IonCardHeader } from '@ionic/angular/ion-card-header';
import { IonCardSubtitle } from '@ionic/angular/ion-card-subtitle';
import { IonCardTitle } from '@ionic/angular/ion-card-title';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonList } from '@ionic/angular/ion-list';
import { IonNote } from '@ionic/angular/ion-note';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { CountryInputComponent } from '@sneat/components';
import {
  loadRegistrationDraft,
  newDraftRequestID,
  saveRegistrationDraft,
  slugifyName,
} from './registration-draft.service';

/**
 * Step 1 of registration: the form, before any mention of an account.
 *
 * Deliberately UNGUARDED — the previous single-page flow sat behind an
 * AuthGuard, so the first thing a visitor saw was a stock login page: a
 * sign-in wall before any value, which is where registrations die. Here the
 * visitor invests in their centre first; sign-in comes at the commit step,
 * with everything they typed still on screen.
 */
@Component({
  selector: 'communitycentrum-register-start-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonList,
    IonItem,
    IonInput,
    IonNote,
    CountryInputComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <a class="wordmark" href="https://noticeboard.cc">NoticeBoard<span>.cc</span></a>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button fill="clear" size="small" href="https://noticeboard.cc">
            Back to site
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="focused">
        <ion-card>
          <ion-card-header>
            <ion-card-title>Your community centre</ion-card-title>
            <ion-card-subtitle>
              Staff become members of the centre; the public are customers.
            </ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ion-list>
              <ion-item>
                <ion-input
                  label="Centre name"
                  labelPlacement="stacked"
                  autocomplete="organization"
                  placeholder="St Mary's Village Hall"
                  [(ngModel)]="title"
                  (ngModelChange)="onTitleChange($event)"
                />
              </ion-item>
              <ion-item>
                <ion-input
                  label="Public web address"
                  labelPlacement="stacked"
                  placeholder="st-marys-village-hall"
                  [(ngModel)]="slug"
                />
              </ion-item>
              <!-- The shared country selector (searchable, grouped by region)
                   instead of a bare two-letter text box. It lazy-loads
                   assets/data/countries.json, shipped in public/. -->
              <sneat-country-input
                label="Country"
                [countryID]="countryID"
                (countryIDChange)="countryID = $event"
              />
            </ion-list>

            <p>
              <ion-note>noticeboard.cc/c/{{ slug || 'your-centre' }}</ion-note>
            </p>

            <ion-button expand="block" [disabled]="!title.trim()" (click)="continueToSignIn()">
              Continue
            </ion-button>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  `,
  styles: `
    .focused {
      max-width: 36rem;
      margin: 0 auto;
      padding-top: 1.5rem;
    }
    .wordmark {
      color: var(--ion-text-color);
      text-decoration: none;
      font-weight: 700;
    }
    .wordmark span {
      color: var(--ion-color-primary);
    }
  `,
})
export class RegisterStartPageComponent {
  private readonly router = inject(Router);

  protected title = '';
  protected slug = '';
  protected countryID = '';

  // Returning to this step (the preview's "Edit" link, a reload) restores
  // everything typed so far — including the draft's requestID, which must
  // stay stable across the whole attempt.
  private readonly draft = loadRegistrationDraft();

  constructor() {
    if (this.draft) {
      this.title = this.draft.title;
      this.slug = this.draft.slug;
      this.countryID = this.draft.countryID;
    }
  }

  protected onTitleChange(value: string): void {
    // Only autofill while the visitor has not typed their own slug.
    if (!this.slug || this.slug === slugifyName(this.title)) {
      this.slug = slugifyName(value);
    }
  }

  protected continueToSignIn(): void {
    const title = this.title.trim();
    if (!title) {
      return;
    }
    saveRegistrationDraft({
      title,
      slug: this.slug.trim(),
      countryID: this.countryID.trim().toUpperCase(),
      requestID: this.draft?.requestID || newDraftRequestID(),
    });
    void this.router.navigate(['/register/sign-in']);
  }
}
