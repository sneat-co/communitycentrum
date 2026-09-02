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
import { ErrorLogger } from '@sneat/core';
import { SneatUserService } from '@sneat/auth-core';
import { catchError, of, switchMap } from 'rxjs';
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
 * the write path (`NoticeWriteService`, Task 10): a write failure — expected
 * until Task 6's checkpoint lands — never blanks or blocks this list,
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
    } @else {
      <ion-item lines="none">
        <ion-button (click)="openCreate()">{{ page().postAction }}</ion-button>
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

  private readonly $currentUserID = signal<string | undefined>(undefined);
  private readonly $spaceRoles = signal<Record<string, { readonly roles: readonly string[] }> | undefined>(undefined);
  // Deliberately a `computed`, not set directly from the userState
  // subscription below: that subscription fires SYNCHRONOUSLY (userState is
  // a BehaviorSubject) during the constructor, before Angular has bound the
  // `spaceID` input yet — reading `this.spaceID()` there throws NG0950. A
  // computed() is lazy: it is not evaluated until `canManage()` reads it
  // during change detection, by which point the input is bound.
  private readonly $roles = computed(() => this.$spaceRoles()?.[this.spaceID()]?.roles);

  constructor() {
    const spaceID$ = toObservable(this.spaceID);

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

    spaceID$
      .pipe(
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
        takeUntilDestroyed(),
      )
      .subscribe((notices) => {
        if (notices) {
          this.$archived.set(notices);
        }
      });

    this.userService.userState.pipe(takeUntilDestroyed()).subscribe((state) => {
      this.$currentUserID.set(state.user?.uid);
      this.$spaceRoles.set(state.record?.spaces);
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
        case 'error':
          this.$actionMessage.set(result.message);
          break;
      }
    });
  }
}
