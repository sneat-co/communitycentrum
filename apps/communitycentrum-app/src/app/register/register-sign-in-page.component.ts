import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  DOCUMENT,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonCard } from '@ionic/angular/ion-card';
import { IonCardContent } from '@ionic/angular/ion-card-content';
import { IonCardHeader } from '@ionic/angular/ion-card-header';
import { IonCardSubtitle } from '@ionic/angular/ion-card-subtitle';
import { IonCardTitle } from '@ionic/angular/ion-card-title';
import { IonContent } from '@ionic/angular/ion-content';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonItem } from '@ionic/angular/ion-item';
import { IonLabel } from '@ionic/angular/ion-label';
import { IonList } from '@ionic/angular/ion-list';
import { IonNote } from '@ionic/angular/ion-note';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { SneatAuthStateService } from '@sneat/auth-core';
import {
  defineSneatSignIn,
  type SneatSignInActions,
  type SneatSignInLabels,
} from '@sneat/auth-ui/web-component';
import { EnvConfigToken } from '@sneat/core';
import { switchMap } from 'rxjs';
import {
  IManageableSpace,
  registrationErrorMessage,
  SpaceRegistrationService,
} from './space-registration.service';
import {
  IRegistrationDraft,
  loadRegistrationDraft,
  saveRegisteredResult,
} from './registration-draft.service';

/**
 * Step 2 of registration: the commit point.
 *
 * The visitor's centre — everything they typed on the start step — is
 * previewed at the top of this page while they sign in or sign up, so
 * authentication reads as "one step from creating THIS", not as a wall in
 * front of an empty app. Once signed in, one press creates the centre.
 *
 * Also the anti-duplicate moment: the centres the account already manages are
 * listed here (this is the first step where we CAN know them), right before
 * the create button.
 */
@Component({
  selector: 'communitycentrum-register-sign-in-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [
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
    IonLabel,
    IonNote,
    IonSpinner,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <a class="wordmark" [attr.href]="canLeaveSignIn() ? 'https://noticeboard.cc' : null">NoticeBoard<span>.cc</span></a>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button
            fill="clear"
            size="small"
            [disabled]="!canLeaveSignIn()"
            [href]="canLeaveSignIn() ? 'https://noticeboard.cc' : undefined"
          >
            Back to site
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <div class="focused">
        @if (draft; as d) {
          <!-- The preview: their data stays on screen through sign-in. -->
          <ion-card class="preview">
            <ion-card-header>
              <ion-card-title>{{ d.title }}</ion-card-title>
              <ion-card-subtitle>
                noticeboard.cc/c/{{ d.slug || 'your-centre' }}
                @if (d.countryID) {
                  · {{ d.countryID }}
                }
              </ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <ion-button fill="clear" size="small" [disabled]="!canLeaveSignIn()" (click)="edit()">Edit details</ion-button>
            </ion-card-content>
          </ion-card>

          @if (!isAuthenticated()) {
            <ion-card>
              <ion-card-header>
                <ion-card-title>One step left</ion-card-title>
                <ion-card-subtitle>
                  Sign in — your centre will be owned by your Sneat account
                </ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <sneat-sign-in
                  providers="google.com"
                  email
                  [actions]="signInActions"
                  [labels]="signInLabels"
                ></sneat-sign-in>
              </ion-card-content>
            </ion-card>
          } @else {
            @if (existing().length) {
              <ion-card>
                <ion-card-header>
                  <ion-card-title>Centres you already manage</ion-card-title>
                  <ion-card-subtitle>Open one instead of registering it again</ion-card-subtitle>
                </ion-card-header>
                <ion-card-content>
                  <ion-list>
                    @for (space of existing(); track space.spaceID) {
                      <ion-item button (click)="openExisting(space)">
                        <ion-label>{{ space.title }}</ion-label>
                      </ion-item>
                    }
                  </ion-list>
                </ion-card-content>
              </ion-card>
            }
            <ion-card>
              <ion-card-content>
                <p><ion-note>Signed in as {{ signedInAs() }}</ion-note></p>
                @if (error(); as message) {
                  <p><ion-note color="danger">{{ message }}</ion-note></p>
                }
                <ion-button expand="block" [disabled]="busy()" (click)="create()">
                  @if (busy()) {
                    <ion-spinner name="dots" />
                  } @else {
                    Create {{ d.title }}
                  }
                </ion-button>
              </ion-card-content>
            </ion-card>
          }
        } @else {
          <!-- Deep link with no draft: nothing to preview, start over. -->
          <ion-card>
            <ion-card-content>
              <ion-button expand="block" (click)="edit()">Start your registration</ion-button>
            </ion-card-content>
          </ion-card>
        }
      </div>
    </ion-content>
  `,
  styles: `
    sneat-sign-in {
      color: var(--ion-text-color);
      --sneat-sign-in-accent: var(--ion-color-primary);
      --sneat-sign-in-accent-text: var(--ion-color-primary-contrast);
      --sneat-sign-in-surface: var(--ion-card-background, var(--ion-background-color));
    }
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
    .preview {
      border-left: 3px solid var(--ion-color-primary);
    }
  `,
})
export class RegisterSignInPageComponent {
  private readonly router = inject(Router);
  private readonly authState = inject(SneatAuthStateService);
  private readonly registration = inject(SpaceRegistrationService);
  private readonly document = inject(DOCUMENT);
  private readonly providerRedirects =
    inject(EnvConfigToken, { optional: true })?.signInMethod === 'redirect';

  private readonly signInPending = signal(false);
  readonly canLeaveSignIn = computed(() => !this.signInPending());

  protected readonly draft: IRegistrationDraft | undefined = loadRegistrationDraft();

  protected readonly signInLabels: Partial<SneatSignInLabels> = {
    providerButton: 'Continue with {provider}',
    signIn: 'Sign in & continue',
    signUp: 'Create account & continue',
    createAccount: "I'm new here — create an account",
    backToSignIn: 'I already have an account',
  };
  protected readonly signInActions: SneatSignInActions = {
    signInWithProvider: (provider) =>
      this.runSignIn(() => this.authState.signInWith(provider), this.providerRedirects),
    signInWithEmail: (email, password) =>
      this.runSignIn(() =>
        signInWithEmailAndPassword(this.authState.fbAuth, email, password),
      ),
    signUpWithEmail: (email, password) =>
      this.runSignIn(() =>
        createUserWithEmailAndPassword(this.authState.fbAuth, email, password),
      ),
  };
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly existing = signal<readonly IManageableSpace[]>([]);
  private existingLoaded = false;

  private readonly authStatus = toSignal(this.authState.authStatus);
  private readonly authUser = toSignal(this.authState.authUser);
  protected readonly isAuthenticated = computed(
    () => this.authStatus() === 'authenticated',
  );

  constructor() {
    defineSneatSignIn();

    // The first moment we can know the account's centres is right after
    // sign-in — surface them just before the create button, as the
    // anti-duplicate check. An effect (not a computed side effect): loading is
    // work, computeds are for values.
    effect(() => {
      if (this.isAuthenticated() && !this.existingLoaded) {
        this.existingLoaded = true;
        this.registration.listManageableCentres().subscribe({
          next: (spaces) => this.existing.set(spaces),
          error: () => this.existing.set([]),
        });
      }
    });
  }
  protected readonly signedInAs = computed(() => {
    const user = this.authUser();
    return user?.displayName || user?.email || user?.uid || '';
  });

  protected edit(): void {
    void this.router.navigate(['/register/start']);
  }

  private async runSignIn(
    action: () => Promise<unknown>,
    redirects = false,
  ): Promise<unknown> {
    if (this.signInPending()) {
      throw new Error('Sign-in is already in progress.');
    }
    this.signInPending.set(true);
    // Firebase can adopt the session after the widget disconnects. Guard the
    // document while it is still pending, except for OAuth's own redirect.
    const browser = redirects ? null : this.document.defaultView;
    const warnBeforeLeaving = (event: BeforeUnloadEvent): void => event.preventDefault();
    browser?.addEventListener('beforeunload', warnBeforeLeaving);
    try {
      return await action();
    } finally {
      browser?.removeEventListener('beforeunload', warnBeforeLeaving);
      this.signInPending.set(false);
    }
  }

  protected openExisting(space: IManageableSpace): void {
    void this.router.navigate(['space', space.spaceType, space.spaceID]);
  }

  protected create(): void {
    const draft = this.draft;
    if (!draft || !this.isAuthenticated() || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const user = this.authUser();
    this.registration
      // The users/{uid} record must exist before register_space — a brand-new
      // account's first API call is this one.
      .ensureUserRecord({
        email: user?.email,
        emailVerified: user?.emailVerified,
        displayName: user?.displayName,
      })
      .pipe(
        switchMap(() =>
          this.registration.registerCentre({
            title: draft.title,
            // Minted when the draft began; stable across sign-in and retries,
            // so a resubmit replays instead of creating a second centre.
            requestID: draft.requestID,
            countryID: draft.countryID || undefined,
            slug: draft.slug || undefined,
          }),
        ),
      )
      .subscribe({
        next: (centre) => {
          this.busy.set(false);
          saveRegisteredResult({
            spaceID: centre.spaceID,
            spaceType: 'company',
            title: draft.title,
            publicSlug: centre.publicSlug,
          });
          void this.router.navigate(['/register/plan'], { replaceUrl: true });
        },
        error: (err: unknown) => {
          this.busy.set(false);
          // A registration that failed must read as failed — with the real
          // reason: the generic fallback hid a missing-user-record 500.
          this.error.set(
            registrationErrorMessage(err, 'We could not register your centre. Please try again.'),
          );
        },
      });
  }
}
