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

// The notice composer: create (no `notice` input) or edit (`notice` set) —
// title, body and an optional pin, all through ONE PUT on save
// (NoticeWriteService.updateNoticeContentAndPin — Task 4/5's single
// atomic content+pin transaction). Writes hit the REAL Task 5 routes; nothing
// here is mocked and nothing is ever shown as saved without the server
// actually confirming it (REQ:honest-unavailable-until-mounted) — there is no
// optimistic row anywhere in this file. A failed write because the route
// isn't mounted yet (Task 6's checkpoint) shows the honest-unavailable note,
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
  /** Bound to ion-datetime — a local (no-offset) ISO-ish string; parsed with
   * `new Date(...)`, which treats an offset-less date-time as local time. */
  protected pinnedUntilValue = '';

  protected readonly submitting = signal(false);
  protected readonly capsMessage = signal<string | undefined>(undefined);
  protected readonly unavailable = signal(false);
  /** A 403 from an edit save — the founder's author-or-staff gate
   * (notice-write.service.ts's `'forbidden'` result). Distinct from
   * `serverErrorMessage`: this is a fixed, client-owned message, never the
   * server's own text (see notice-write.service.ts's `toResult` doc comment). */
  protected readonly forbidden = signal(false);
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
      this.pinnedUntilValue = existing.pinnedUntil.toDate().toISOString();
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
