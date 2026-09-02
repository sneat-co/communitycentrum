import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonItem,
  IonItemDivider,
  IonLabel,
  IonList,
  IonNote,
  IonSkeletonText,
  IonText,
} from '@ionic/angular';
import { Router } from '@angular/router';
import { ErrorLogger, IIdAndBrief } from '@sneat/core';
import { loginRedirectPath, SneatUserService } from '@sneat/auth-core';
import { CONTACTUS_SPACE_SERVICE, IContactBrief } from '@sneat/extension-contactus-contract';
import { catchError, distinctUntilChanged, filter, of, switchMap, take } from 'rxjs';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { NoticesService } from '../../services/notices.service';
import { NoticeWriteService } from '../../services/notice-write.service';
import { INoticeListItem, NOTICE_STATUS_ARCHIVED, NOTICE_STATUS_PUBLISHED } from '../../services/notice';
import { canManageNotice } from './notice-permissions';
import { sortNotices } from './notice-sort';
import { NoticeComposerComponent } from './notice-composer.component';

/**
 * The notice board — Task 9's plain-text render inside the Activities
 * section, plus Task 10's composer/edit/pin/archive write surface.
 *
 * Reads are Firestore-direct via `NoticesService` (Task 8), independent of
 * the write path (`NoticeWriteService`, Task 10): a write failure — of any
 * kind, at any time — never blanks or blocks this list,
 * mirroring the calendar page's own two-independent-failures precedent.
 *
 * Title/Body bind through Angular INTERPOLATION ONLY — no `innerHTML`, no
 * sanitizer bypass, no Markdown pipe — so a `<script>` payload or `**bold**`
 * in a notice's body renders as literal text (AC:body-renders-as-text-never-as-markup).
 *
 * Edit/archive/restore affordances are gated client-side to the notice's
 * author or centre staff (founder decision, notice-permissions.ts) — a UI
 * convenience only; the server is the real gate (a 403 from an unauthorized
 * attempt is handled honestly regardless of what this gate decided, via
 * NoticeWriteService's `'forbidden'` result).
 *
 * FIXED (adversarial review round 1 on communitycentrum#44):
 * - **MB-1**: roles for the author/staff gate now come from
 *   `CONTACTUS_SPACE_SERVICE.watchContactBriefs` (this user's own
 *   `IContactBrief.roles`), not the stale `SneatUserService` user-record
 *   mirror — see notice-permissions.ts's header comment.
 * - **SF-4**: the archived-notices watch (and now the contact-briefs watch)
 *   is started ONLY when actually needed — `$showArchived` for the former
 *   (an anonymous or uninterested visitor never triggers it), signed-in
 *   status for the latter (a signed-out visitor can never manage a notice
 *   regardless of roles — `canManageNotice` short-circuits on that — so no
 *   read is issued for them at all). Both used to subscribe unconditionally
 *   in the constructor, doubling live Firestore listeners and
 *   `errorLogger.logError` (Sentry feedback-dialog) calls on every visit,
 *   including every signed-out one — `/space/:spaceType/:spaceID` carries no
 *   auth guard.
 * - **SF-6**: "Post a notice" is hidden for a signed-out visitor — the
 *   server's `verify.AuthenticationRequired(true)` can only refuse it — and
 *   (round 2, N-2) replaced by a "Sign in to post a notice" link into the
 *   app's own `/login`, so the one page anonymous visitors can reach is a way
 *   into the product rather than a dead end.
 */
@Component({
  selector: 'communitycentrum-notices-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonItemDivider,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonNote,
    IonText,
    IonButton,
    IonButtons,
    IonSkeletonText,
    NoticeComposerComponent,
  ],
  template: `
    <ion-item-divider>{{ page().heading }}</ion-item-divider>

    @if ($composerOpen()) {
      <communitycentrum-notice-composer
        [spaceID]="spaceID()"
        [notice]="$editingNotice()"
        (saved)="onComposerSaved()"
        (cancelled)="closeComposer()"
      />
    } @else if ($currentUserID()) {
      <ion-item lines="none">
        <ion-button (click)="openCreate()">{{ page().postAction }}</ion-button>
      </ion-item>
    } @else {
      <ion-item lines="none">
        <ion-button fill="clear" (click)="signInToPost()">{{ page().signInToPost }}</ion-button>
      </ion-item>
    }

    @if ($listError(); as error) {
      <ion-item lines="none">
        <ion-text color="danger">{{ error }}</ion-text>
      </ion-item>
    } @else if ($sorted(); as notices) {
      <ion-list>
        @for (notice of notices; track notice.id) {
          <ion-item lines="inset">
            <ion-label class="ion-text-wrap">
              <h3>
                {{ notice.title }}
                @if (isPinned(notice)) {
                  <ion-badge color="warning">{{ page().pinnedBadge }}</ion-badge>
                }
              </h3>
              <p style="white-space: pre-wrap">{{ notice.body }}</p>
            </ion-label>
            @if (canManage(notice)) {
              <ion-buttons slot="end">
                <ion-button size="small" fill="clear" (click)="openEdit(notice)">{{ page().editAction }}</ion-button>
                <ion-button size="small" fill="clear" (click)="archive(notice)">{{ page().archiveAction }}</ion-button>
              </ion-buttons>
            }
          </ion-item>
        } @empty {
          <ion-item lines="none">
            <ion-note>{{ page().empty }}</ion-note>
          </ion-item>
        }
      </ion-list>
    } @else {
      <ion-item lines="none">
        <ion-skeleton-text [animated]="true" style="width: 60%" />
      </ion-item>
    }

    @if ($actionMessage(); as message) {
      <ion-item lines="none">
        <ion-text color="danger">{{ message }}</ion-text>
      </ion-item>
    }

    @if ($showArchived()) {
      @if ($archivedError(); as error) {
        <ion-item lines="none">
          <ion-text color="danger">{{ error }}</ion-text>
        </ion-item>
      } @else if ($archived(); as archived) {
        <ion-list>
          @for (notice of archived; track notice.id) {
            <ion-item lines="inset">
              <ion-label class="ion-text-wrap">
                <h3>{{ notice.title }}</h3>
                <p style="white-space: pre-wrap">{{ notice.body }}</p>
              </ion-label>
              @if (canManage(notice)) {
                <ion-buttons slot="end">
                  <ion-button size="small" fill="clear" (click)="restore(notice)">{{ page().restoreAction }}</ion-button>
                </ion-buttons>
              }
            </ion-item>
          } @empty {
            <ion-item lines="none">
              <ion-note>{{ page().empty }}</ion-note>
            </ion-item>
          }
        </ion-list>
      }
      <ion-item lines="none">
        <ion-button fill="clear" size="small" (click)="toggleArchived()">{{ page().statusArchived }}</ion-button>
      </ion-item>
    } @else {
      <ion-item lines="none">
        <ion-button fill="clear" size="small" (click)="toggleArchived()">{{ page().statusArchived }}</ion-button>
      </ion-item>
    }
  `,
})
export class NoticesBoardComponent {
  private readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly noticesService = inject(NoticesService);
  private readonly writeService = inject(NoticeWriteService);
  private readonly userService = inject(SneatUserService);
  private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);
  private readonly router = inject(Router);
  private readonly errorLogger = inject(ErrorLogger);

  readonly spaceID = input.required<string>();

  protected page = () => this.languageService.$copy().pages.activities.notices;

  protected readonly $notices = signal<INoticeListItem[] | undefined>(undefined);
  protected readonly $listError = signal<string | undefined>(undefined);
  protected readonly $sorted = computed(() => {
    const notices = this.$notices();
    return notices ? sortNotices(notices, new Date()) : undefined;
  });

  protected readonly $showArchived = signal(false);
  protected readonly $archived = signal<INoticeListItem[] | undefined>(undefined);
  protected readonly $archivedError = signal<string | undefined>(undefined);

  protected readonly $composerOpen = signal(false);
  protected readonly $editingNotice = signal<INoticeListItem | undefined>(undefined);

  protected readonly $actionMessage = signal<string | undefined>(undefined);

  protected readonly $currentUserID = signal<string | undefined>(undefined);
  private readonly $contactBriefs = signal<readonly IIdAndBrief<IContactBrief>[] | undefined>(undefined);
  // The signed-in caller's OWN roles in this space, read from their contact
  // brief — MB-1's fix: NOT the SneatUserService user-record mirror (stale on
  // promotion/demotion), and the SAME vocabulary cc#45's backend guard checks
  // (notice-permissions.ts's AUTHORITY_CONFERRING_ROLES).
  private readonly $roles = computed(() => {
    const uid = this.$currentUserID();
    return uid ? this.$contactBriefs()?.find((b) => b.brief.userID === uid)?.brief.roles : undefined;
  });

  constructor() {
    const spaceID$ = toObservable(this.spaceID);

    // Sign-in state first and synchronously (userState is a BehaviorSubject),
    // so the contact-briefs watch set up below already sees the correct
    // initial value the first time it reads $currentUserID().
    this.userService.userState.pipe(takeUntilDestroyed()).subscribe((state) => {
      this.$currentUserID.set(state.user?.uid);
    });

    spaceID$
      .pipe(
        switchMap((spaceID) => {
          this.$notices.set(undefined);
          this.$listError.set(undefined);
          return this.noticesService.watchPublishedNotices(spaceID).pipe(
            catchError((err: unknown) => {
              this.errorLogger.logError(err, 'Failed to load notices');
              this.$listError.set(this.page().error);
              return of(undefined);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((notices) => {
        if (notices) {
          this.$notices.set(notices);
        }
      });

    // SF-4: the archived-notices watch used to subscribe unconditionally
    // here, doubling live Firestore listeners (and permission-denied
    // Sentry-feedback dialogs) on EVERY visit, including every signed-out
    // one, even though $showArchived starts false and nothing renders it
    // until a click. Now: only the first time $showArchived() becomes true
    // (take(1) on that trigger) does the space-keyed watch actually start;
    // toggling the section closed again just hides the @if block, it does
    // not tear down or restart the watch.
    toObservable(this.$showArchived)
      .pipe(
        filter((shown) => shown),
        take(1),
        switchMap(() =>
          spaceID$.pipe(
            switchMap((spaceID) => {
              this.$archived.set(undefined);
              this.$archivedError.set(undefined);
              return this.noticesService.watchArchivedNotices(spaceID).pipe(
                catchError((err: unknown) => {
                  this.errorLogger.logError(err, 'Failed to load archived notices');
                  this.$archivedError.set(this.page().error);
                  return of(undefined);
                }),
              );
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((notices) => {
        if (notices) {
          this.$archived.set(notices);
        }
      });

    // SF-4 (same fix, applied to the NEW contact-briefs watch this round
    // adds for MB-1): a signed-out visitor can never manage a notice —
    // canManageNotice() short-circuits on a missing currentUserID — so no
    // contact-briefs read is issued for them at all, avoiding the same
    // doubled-listener/doubled-Sentry-dialog class SF-4 flagged.
    toObservable(this.$currentUserID)
      .pipe(
        distinctUntilChanged(),
        switchMap((uid) => {
          this.$contactBriefs.set(undefined);
          if (!uid) {
            return of(undefined);
          }
          return spaceID$.pipe(
            switchMap((spaceID) =>
              this.contactusSpaceService.watchContactBriefs(spaceID).pipe(
                catchError((err: unknown) => {
                  this.errorLogger.logError(err, 'Failed to load contact roles for the notice board author/staff gate');
                  return of(undefined);
                }),
              ),
            ),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((briefs) => {
        if (briefs) {
          this.$contactBriefs.set(briefs);
        }
      });
  }

  protected isPinned(notice: INoticeListItem): boolean {
    return !!notice.pinnedUntil && notice.pinnedUntil.toMillis() > Date.now();
  }

  protected canManage(notice: INoticeListItem): boolean {
    return canManageNotice(notice.authorID, this.$currentUserID(), this.$roles());
  }

  protected openCreate(): void {
    this.$editingNotice.set(undefined);
    this.$composerOpen.set(true);
  }

  /**
   * N-2 (review round 2): a signed-out visitor gets a way IN rather than a
   * blank where the Post button was. Sends them to the app's own `/login`
   * page through `@sneat/auth-core`'s `loginRedirectPath` — the SAME helper
   * `sneatAuthGuard` uses for every guarded route in the fleet, so the
   * `/login#<path>` return-here convention is reused rather than re-derived
   * (the login page reads `location.hash` and navigates back after sign-in).
   * `router.url` is the board's current URL, i.e. the centre's Activities
   * page, so they land back on the notice they wanted to answer.
   */
  protected signInToPost(): void {
    const target = loginRedirectPath(this.router.url);
    this.router
      .navigateByUrl(target)
      .catch(this.errorLogger.logErrorHandler(`Failed to navigate to ${target}`));
  }

  protected openEdit(notice: INoticeListItem): void {
    this.$editingNotice.set(notice);
    this.$composerOpen.set(true);
  }

  protected closeComposer(): void {
    this.$composerOpen.set(false);
    this.$editingNotice.set(undefined);
  }

  protected onComposerSaved(): void {
    // The list re-renders off the live Firestore watch — no manual refresh.
    this.closeComposer();
  }

  protected toggleArchived(): void {
    this.$showArchived.update((shown) => !shown);
  }

  protected archive(notice: INoticeListItem): void {
    this.setStatus(notice, NOTICE_STATUS_ARCHIVED);
  }

  protected restore(notice: INoticeListItem): void {
    this.setStatus(notice, NOTICE_STATUS_PUBLISHED);
  }

  private setStatus(notice: INoticeListItem, status: typeof NOTICE_STATUS_ARCHIVED | typeof NOTICE_STATUS_PUBLISHED): void {
    this.$actionMessage.set(undefined);
    this.writeService.setNoticeStatus(this.spaceID(), notice.id, status).subscribe((result) => {
      switch (result.kind) {
        case 'ok':
          break;
        case 'unavailable':
          this.$actionMessage.set(this.page().writeUnavailable);
          break;
        case 'forbidden':
          this.$actionMessage.set(this.page().forbidden);
          break;
        case 'not-found':
          // No manual refresh needed: $notices/$archived are live Firestore
          // watches, so a notice gone/changed elsewhere already reflects
          // here on its own — this note just explains why the action failed.
          this.$actionMessage.set(this.page().notFound);
          break;
        case 'network-error':
          this.$actionMessage.set(this.page().writeNetworkError);
          break;
        case 'error':
          this.$actionMessage.set(result.message);
          break;
      }
    });
  }
}
