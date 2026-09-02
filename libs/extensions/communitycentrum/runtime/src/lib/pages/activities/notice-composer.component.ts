import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonDatetime,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonTextarea,
  IonToggle,
} from '@ionic/angular';
import { CommunitycentrumLanguageService } from '../../services/communitycentrum-language.service';
import { NoticeWriteService } from '../../services/notice-write.service';
import { INoticeListItem, NOTICE_BODY_MAX_RUNES, NOTICE_TITLE_MAX_RUNES, runeLength } from '../../services/notice';

/**
 * A `Date` rendered as the LOCAL, offset-less `YYYY-MM-DDTHH:mm:ss` string
 * `ion-datetime` both displays literally and emits — the one convention
 * `pinnedUntilValue` uses (SF-7). Deliberately NOT `toISOString()`, which is
 * UTC: Ionic does not convert time zones, so a `Z` string would be shown to
 * the viewer as UTC wall-clock time and re-saved as a different instant.
 *
 * Sub-second precision is dropped (`ion-datetime`'s own `date-time`
 * presentation has no milliseconds field, so it could never be edited
 * anyway). A pin deadline is a wall-clock moment measured in minutes, so
 * losing <1s on an untouched re-save is immaterial — losing an HOUR to a UTC
 * offset, which is what the previous version did, is not.
 */
function toLocalDatetimeValue(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const ymd = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${ymd}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

// The notice composer: create (no `notice` input) or edit (`notice` set) —
// title, body and an optional pin, all through ONE PUT on save
// (NoticeWriteService.updateNoticeContentAndPin — Task 4/5's single
// atomic content+pin transaction). Writes hit the REAL Task 5 routes; nothing
// here is mocked and nothing is ever shown as saved without the server
// actually confirming it (REQ:honest-unavailable-until-mounted) — there is no
// optimistic row anywhere in this file. A failed write because the route
// isn't mounted (the rollback path now that backend/v0.5.0 is live, not the
// everyday one) shows the honest-unavailable note,
// modelled on gametable/web/src/views/floor-plan-editor.ts's `unavailable()`:
// state the consequence, name no cause.
@Component({
  selector: 'communitycentrum-notice-composer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonList,
    IonItem,
    IonInput,
    IonTextarea,
    IonToggle,
    IonDatetime,
    IonNote,
    IonButton,
  ],
  template: `
    <ion-card>
      <ion-card-header>
        <ion-card-title>{{ isEditMode() ? page().editAction : page().postAction }}</ion-card-title>
      </ion-card-header>
      <ion-card-content>
        <ion-list>
          <ion-item>
            <ion-input
              [label]="page().titleLabel"
              labelPlacement="stacked"
              [(ngModel)]="title"
              [disabled]="submitting()"
              required
            />
          </ion-item>
          <ion-item>
            <ion-textarea
              [label]="page().bodyLabel"
              labelPlacement="stacked"
              [(ngModel)]="body"
              [autoGrow]="true"
              [disabled]="submitting()"
            />
          </ion-item>
          <ion-item lines="none">
            <ion-toggle [(ngModel)]="pinEnabled" [disabled]="submitting()">{{ page().pinToggleLabel }}</ion-toggle>
          </ion-item>
          @if (pinEnabled) {
            <ion-item lines="none">
              <ion-note>{{ page().pinUntilLabel }}</ion-note>
            </ion-item>
            <ion-datetime
              presentation="date-time"
              [(ngModel)]="pinnedUntilValue"
              [attr.aria-label]="page().pinUntilLabel"
              [disabled]="submitting()"
            />
          }
        </ion-list>

        @if (capsMessage(); as msg) {
          <ion-note color="danger" class="ion-padding-start">{{ msg }}</ion-note>
        }
        @if (unavailable()) {
          <ion-note color="medium" class="ion-padding-start">{{ page().writeUnavailable }}</ion-note>
        }
        @if (forbidden()) {
          <ion-note color="danger" class="ion-padding-start">{{ page().forbidden }}</ion-note>
        }
        @if (notFound()) {
          <ion-note color="danger" class="ion-padding-start">{{ page().notFound }}</ion-note>
        }
        @if (networkError()) {
          <ion-note color="medium" class="ion-padding-start">{{ page().writeNetworkError }}</ion-note>
        }
        @if (serverErrorMessage(); as msg) {
          <ion-note color="danger" class="ion-padding-start">{{ msg }}</ion-note>
        }

        <div class="ion-margin-top">
          <ion-button [disabled]="submitting()" (click)="submit()">{{ page().saveAction }}</ion-button>
          <ion-button fill="clear" [disabled]="submitting()" (click)="cancel()">{{ page().cancelAction }}</ion-button>
        </div>
      </ion-card-content>
    </ion-card>
  `,
})
export class NoticeComposerComponent implements OnInit {
  private readonly languageService = inject(CommunitycentrumLanguageService);
  private readonly writeService = inject(NoticeWriteService);

  /** The centre this notice belongs to. */
  readonly spaceID = input.required<string>();
  /** Absent = create a new notice; present = edit it (content and pin, one PUT). */
  readonly notice = input<INoticeListItem | undefined>(undefined);

  /** Emitted after a CONFIRMED successful write — the caller closes the composer. */
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  protected readonly isEditMode = computed(() => !!this.notice());
  protected page = () => this.languageService.$copy().pages.activities.notices;

  protected title = '';
  protected body = '';
  protected pinEnabled = false;
  /** Bound to ion-datetime — ALWAYS a local (no-offset) ISO-ish string
   * `YYYY-MM-DDTHH:mm:ss`, in BOTH directions:
   *
   * - written here by `toLocalDatetimeValue()` when an existing notice is
   *   loaded for editing, and
   * - emitted in exactly that shape by `ion-datetime` when the user picks a
   *   moment (Ionic renders and emits the literal wall-clock components of
   *   whatever string it holds; it never converts time zones),
   *
   * so `new Date(this.pinnedUntilValue)` — which treats an offset-LESS
   * date-time as LOCAL time — reads back the instant the viewer actually saw.
   *
   * FIXED (adversarial review round 1 on communitycentrum#44, SF-7): this
   * doc comment said "local (no-offset)" while `ngOnInit` assigned
   * `pinnedUntil.toDate().toISOString()` — a UTC, `Z`-suffixed string. Both
   * could not be true of the same field: ion-datetime showed a pin set for
   * 23:00 local as its UTC wall clock, and an untouched re-save could shift
   * the stored instant by the viewer's UTC offset. This repo has shipped
   * that exact bug class once already (`785249e "fix(calendar): recurring
   * slot times were shown in the viewer's local TZ"`). */
  protected pinnedUntilValue = '';

  protected readonly submitting = signal(false);
  protected readonly capsMessage = signal<string | undefined>(undefined);
  protected readonly unavailable = signal(false);
  /** A 403 from an edit save — the founder's author-or-staff gate
   * (notice-write.service.ts's `'forbidden'` result). Distinct from
   * `serverErrorMessage`: this is a fixed, client-owned message, never the
   * server's own text (see notice-write.service.ts's `toResult` doc comment). */
  protected readonly forbidden = signal(false);
  /** notice-write.service.ts's `'not-found'` result: a MOUNTED route's own
   * "no such notice" 404 — e.g. editing a notice another staff member just
   * archived. Distinct from `unavailable`: the ROUTE works, THIS notice is
   * gone. No manual list refresh needed — the board's list is a live
   * Firestore watch. */
  protected readonly notFound = signal(false);
  /** notice-write.service.ts's `'network-error'` result: `status === 0` only
   * — the request never reached a server (the VISITOR's own connection).
   * Retryable, and not the centre's fault, distinct from `unavailable`'s
   * "route not mounted". A 5xx is an `'error'`, not this. */
  protected readonly networkError = signal(false);
  protected readonly serverErrorMessage = signal<string | undefined>(undefined);

  ngOnInit(): void {
    const existing = this.notice();
    if (!existing) {
      return;
    }
    this.title = existing.title;
    this.body = existing.body;
    if (existing.pinnedUntil) {
      this.pinEnabled = true;
      this.pinnedUntilValue = toLocalDatetimeValue(existing.pinnedUntil.toDate());
    }
  }

  protected submit(): void {
    const validationError = this.validate();
    if (validationError) {
      this.capsMessage.set(validationError);
      return;
    }
    this.capsMessage.set(undefined);
    this.unavailable.set(false);
    this.forbidden.set(false);
    this.notFound.set(false);
    this.networkError.set(false);
    this.serverErrorMessage.set(undefined);
    this.submitting.set(true);

    const trimmedTitle = this.title.trim();
    const pinnedUntil = this.pinEnabled && this.pinnedUntilValue ? new Date(this.pinnedUntilValue) : null;
    const existing = this.notice();
    const write$ = existing
      ? this.writeService.updateNoticeContentAndPin(this.spaceID(), existing.id, trimmedTitle, this.body, pinnedUntil)
      : this.writeService.createNotice(this.spaceID(), trimmedTitle, this.body);

    write$.subscribe((result) => {
      this.submitting.set(false);
      switch (result.kind) {
        case 'ok':
          this.saved.emit();
          break;
        case 'unavailable':
          this.unavailable.set(true);
          break;
        case 'forbidden':
          this.forbidden.set(true);
          break;
        case 'not-found':
          this.notFound.set(true);
          break;
        case 'network-error':
          this.networkError.set(true);
          break;
        case 'error':
          this.serverErrorMessage.set(result.message);
          break;
      }
    });
  }

  protected cancel(): void {
    this.cancelled.emit();
  }

  /** Client-side caps, checked BEFORE any round trip
   * (AC:oversized-title-or-body-is-refused-before-the-round-trip) — the
   * server (NoticeDbo.Validate()) enforces the same caps independently. */
  private validate(): string | undefined {
    const page = this.page();
    if (!this.title.trim()) {
      return page.titleRequired;
    }
    const titleRunes = runeLength(this.title.trim());
    if (titleRunes > NOTICE_TITLE_MAX_RUNES) {
      return page.titleTooLong.replace('{limit}', String(NOTICE_TITLE_MAX_RUNES));
    }
    const bodyRunes = runeLength(this.body);
    if (bodyRunes > NOTICE_BODY_MAX_RUNES) {
      return page.bodyTooLong.replace('{limit}', String(NOTICE_BODY_MAX_RUNES));
    }
    return undefined;
  }
}
