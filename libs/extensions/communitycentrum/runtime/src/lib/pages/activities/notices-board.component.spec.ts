import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { ErrorLogger } from '@sneat/core';
import { SneatUserService } from '@sneat/auth-core';
import { Timestamp } from 'firebase/firestore';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { INoticeListItem } from '../../services/notice';
import { NoticeWriteService, NoticeWriteResult } from '../../services/notice-write.service';
import { NoticesService } from '../../services/notices.service';
import { NoticesBoardComponent } from './notices-board.component';

function notice(id: string, overrides: Partial<INoticeListItem> = {}): INoticeListItem {
  return {
    id,
    title: `Notice ${id}`,
    body: 'Body text',
    authorID: 'author-1',
    createdAt: Timestamp.fromDate(new Date('2026-09-01T00:00:00Z')),
    status: 'published',
    ...overrides,
  };
}

function fakeUserState(uid: string | undefined, roles?: readonly string[]) {
  return new BehaviorSubject({
    status: 'authenticated',
    user: uid ? { uid, isAnonymous: false, emailVerified: true, providerData: [] } : undefined,
    record: uid ? { title: 'Test User', spaces: { 'space-1': { title: 'x', type: 'company', roles: roles ?? [], userContactID: '' } } } : undefined,
  });
}

describe('NoticesBoardComponent', () => {
  function configure(options: {
    published?: Observable<INoticeListItem[]>;
    archived?: Observable<INoticeListItem[]>;
    userUid?: string;
    userRoles?: readonly string[];
    setNoticeStatus?: ReturnType<typeof vi.fn>;
  }) {
    TestBed.configureTestingModule({
      imports: [NoticesBoardComponent],
      providers: [
        provideIonicAngular(),
        {
          provide: NoticesService,
          useValue: {
            watchPublishedNotices: vi.fn().mockReturnValue(options.published ?? of([])),
            watchArchivedNotices: vi.fn().mockReturnValue(options.archived ?? of([])),
          },
        },
        {
          provide: NoticeWriteService,
          useValue: {
            createNotice: vi.fn(),
            updateNoticeContentAndPin: vi.fn(),
            setNoticeStatus: options.setNoticeStatus ?? vi.fn(),
          },
        },
        { provide: SneatUserService, useValue: { userState: fakeUserState(options.userUid, options.userRoles) } },
        { provide: ErrorLogger, useValue: { logError: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(NoticesBoardComponent);
    fixture.componentRef.setInput('spaceID', 'space-1');
    fixture.detectChanges();
    return fixture;
  }

  it('renders the static "Notice board" heading before any data arrives — the prod-smoke content assertion baseline', () => {
    // No detectChanges beyond the first, and the Firestore watch here is a
    // synchronous `of([])`, so this stands in for "heading renders regardless
    // of read state" — the real prod-smoke check (Task 11) hits the actual
    // production bundle, which is what proves it for an UNRESOLVED read.
    const fixture = configure({});
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Notice board');
  });

  it('renders a notice whose body contains a <script> payload and Markdown as LITERAL TEXT — never executed, never formatted', () => {
    const xss = '<script>alert(1)</script> and **bold** text';
    const fixture = configure({ published: of([notice('n1', { body: xss })]) });
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('script')).toBeNull();
    expect(host.textContent).toContain(xss);
    // No bold rendering: the literal ** characters must survive as text, not
    // become a <strong>/<b> element (no Markdown pipe is wired at all).
    expect(host.querySelector('strong')).toBeNull();
    expect(host.querySelector('b')).toBeNull();
  });

  it('shows the empty state when the centre has no published notices', () => {
    const fixture = configure({ published: of([]) });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No notices yet.');
  });

  it('shows an error message when the Firestore read fails, while the static heading still renders', () => {
    const fixture = configure({ published: throwError(() => new Error('boom')) });
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Failed to load notices.');
    expect(text).toContain('Notice board');
  });

  it('shows a "Pinned" badge for a notice whose pinnedUntil is in the future, and not for one whose pin has elapsed', () => {
    const fixture = configure({
      published: of([
        notice('pinned', { pinnedUntil: Timestamp.fromDate(new Date(Date.now() + 60 * 60 * 1000)) }),
        notice('elapsed', { pinnedUntil: Timestamp.fromDate(new Date(Date.now() - 60 * 60 * 1000)) }),
      ]),
    });
    fixture.detectChanges();
    const items = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('ion-item'));
    const pinnedItemText = items.find((el) => el.textContent?.includes('Notice pinned'))?.textContent ?? '';
    const elapsedItemText = items.find((el) => el.textContent?.includes('Notice elapsed'))?.textContent ?? '';
    expect(pinnedItemText).toContain('Pinned');
    expect(elapsedItemText).not.toContain('Pinned');
  });

  describe('edit/archive affordance gating (founder decision: author or staff only)', () => {
    it('shows edit/archive to the notice AUTHOR', () => {
      const fixture = configure({
        published: of([notice('n1', { authorID: 'me' })]),
        userUid: 'me',
      });
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Edit');
      expect(text).toContain('Archive');
    });

    it('shows edit/archive to centre STAFF for a notice authored by someone else', () => {
      const fixture = configure({
        published: of([notice('n1', { authorID: 'someone-else' })]),
        userUid: 'me',
        userRoles: ['staff'],
      });
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Edit');
      expect(text).toContain('Archive');
    });

    it('hides edit/archive from an ORDINARY member who is neither author nor staff', () => {
      const fixture = configure({
        published: of([notice('n1', { authorID: 'someone-else' })]),
        userUid: 'me',
        userRoles: ['member'],
      });
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.textContent).not.toContain('Edit');
      // "Archive" also happens to be the toggle-archived-list button label
      // (page().statusArchived == "Archived", not "Archive" — different
      // strings), so this assertion is specifically about the per-item action.
      const itemButtons = Array.from(host.querySelectorAll('ion-item ion-buttons ion-button'));
      expect(itemButtons.length).toBe(0);
    });
  });

  describe('the "Post a notice" composer', () => {
    it('opens the composer on "Post a notice" and the board list still renders underneath it', () => {
      const fixture = configure({ published: of([notice('n1')]) });
      fixture.detectChanges();
      const component = fixture.componentInstance;

      (component as unknown as { openCreate(): void }).openCreate();
      fixture.detectChanges();

      const host = fixture.nativeElement as HTMLElement;
      expect(host.querySelector('communitycentrum-notice-composer')).toBeTruthy();
      // Task 10 AC: "existing notices still render normally" while the
      // composer (which may turn out unavailable) is open.
      expect(host.textContent).toContain('Notice n1');
    });

    it('closes the composer and keeps the list intact when "cancelled" is emitted', () => {
      const fixture = configure({ published: of([notice('n1')]) });
      const component = fixture.componentInstance;
      (component as unknown as { openCreate(): void }).openCreate();
      fixture.detectChanges();

      (component as unknown as { closeComposer(): void }).closeComposer();
      fixture.detectChanges();

      const host = fixture.nativeElement as HTMLElement;
      expect(host.querySelector('communitycentrum-notice-composer')).toBeNull();
      expect(host.textContent).toContain('Notice n1');
    });
  });

  describe('archive action', () => {
    it('shows the honest-unavailable message (no cause named) when the status route is not mounted', async () => {
      const setNoticeStatus = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'unavailable' }));
      const fixture = configure({
        published: of([notice('n1', { authorID: 'me' })]),
        userUid: 'me',
        setNoticeStatus,
      });
      fixture.detectChanges();
      const component = fixture.componentInstance;

      (component as unknown as { archive(n: INoticeListItem): void }).archive(notice('n1', { authorID: 'me' }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(setNoticeStatus).toHaveBeenCalledWith('space-1', 'n1', 'archived');
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain("aren't available for posting or editing");
    });

    it('shows the fixed forbidden message on a 403 from the status route', async () => {
      const setNoticeStatus = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'forbidden' }));
      const fixture = configure({
        published: of([notice('n1', { authorID: 'me' })]),
        userUid: 'me',
        setNoticeStatus,
      });
      const component = fixture.componentInstance;

      (component as unknown as { archive(n: INoticeListItem): void }).archive(notice('n1', { authorID: 'me' }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).textContent).toContain(
        "Only the notice's author or centre staff can change it.",
      );
    });
  });
});
