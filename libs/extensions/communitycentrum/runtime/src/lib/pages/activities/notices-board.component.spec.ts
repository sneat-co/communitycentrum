import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { ErrorLogger } from '@sneat/core';
import { SneatUserService } from '@sneat/auth-core';
import { CONTACTUS_SPACE_SERVICE } from '@sneat/extension-contactus-contract';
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

function fakeUserState(uid: string | undefined) {
  return new BehaviorSubject({
    status: 'authenticated',
    user: uid ? { uid, isAnonymous: false, emailVerified: true, providerData: [] } : undefined,
  });
}

// MB-1 fix: roles for the author/staff gate now come from
// CONTACTUS_SPACE_SERVICE.watchContactBriefs (this user's own
// IContactBrief.roles), not the SneatUserService user-record mirror.
function briefsOf(uid: string, roles: readonly string[]) {
  return [{ id: 'contact-1', brief: { userID: uid, roles } }];
}

function fakeContactBriefs(uid: string | undefined, roles: readonly string[] | undefined) {
  if (!uid || !roles) {
    return of([]);
  }
  return of(briefsOf(uid, roles));
}

describe('NoticesBoardComponent', () => {
  function configure(options: {
    published?: Observable<INoticeListItem[]>;
    archived?: Observable<INoticeListItem[]>;
    userUid?: string;
    userRoles?: readonly string[];
    // MB-1: the LIVE briefs stream, for asserting that a role change
    // arriving on it re-renders the affordance with no reload.
    contactBriefs?: Observable<unknown>;
    watchArchivedNotices?: ReturnType<typeof vi.fn>;
    setNoticeStatus?: ReturnType<typeof vi.fn>;
  }) {
    TestBed.configureTestingModule({
      imports: [NoticesBoardComponent],
      providers: [
        provideIonicAngular(),
        // N-2: the signed-out sign-in link navigates through the Router. The
        // componentless route mirrors where this board actually lives, so the
        // return-path assertion below is about a real URL.
        provideRouter([{ path: 'space/:spaceType/:spaceID/activities', children: [] }]),
        {
          provide: NoticesService,
          useValue: {
            watchPublishedNotices: vi.fn().mockReturnValue(options.published ?? of([])),
            watchArchivedNotices: options.watchArchivedNotices ?? vi.fn().mockReturnValue(options.archived ?? of([])),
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
        { provide: SneatUserService, useValue: { userState: fakeUserState(options.userUid) } },
        {
          provide: CONTACTUS_SPACE_SERVICE,
          useValue: {
            watchContactBriefs: vi.fn().mockReturnValue(options.contactBriefs ?? fakeContactBriefs(options.userUid, options.userRoles)),
          },
        },
        { provide: ErrorLogger, useValue: { logError: vi.fn(), logErrorHandler: vi.fn().mockReturnValue(vi.fn()) } },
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

    // MB-1 (adversarial review round 1): the four roles that confer centre
    // authority are the SERVER's own table — cc#45's
    // facade4invitus.AuthorityConferringSpaceMemberRoles
    // (grantable_member_role.go:52-57) — and they reach the client from the
    // caller's LIVE contact brief, not the user-record roles mirror.
    // Before the fix an owner, an admin and a contributor all saw NO Edit
    // button on someone else's notice even though the server would allow the
    // write, and a `staff`-TYPED member saw one and got a 403.
    it.each([['owner'], ['admin'], ['creator'], ['contributor']])(
      'shows edit/archive to a %s for a notice authored by someone else',
      (role) => {
        const fixture = configure({
          published: of([notice('n1', { authorID: 'someone-else' })]),
          userUid: 'me',
          userRoles: [role],
        });
        fixture.detectChanges();
        const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
        expect(text).toContain('Edit');
        expect(text).toContain('Archive');
      },
    );

    it('hides edit/archive from a "staff"-TYPED member without one of the four authority roles — "staff" is a member TYPE (@sneat/auth-models SpaceMemberTypeEnum), not a contactus role the server honours', () => {
      const fixture = configure({
        published: of([notice('n1', { authorID: 'someone-else' })]),
        userUid: 'me',
        userRoles: ['staff'],
      });
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.textContent).not.toContain('Edit');
      expect(Array.from(host.querySelectorAll('ion-item ion-buttons ion-button')).length).toBe(0);
    });

    it('drops the Edit affordance WITHOUT A RELOAD when a demotion arrives on the live contact-briefs stream', () => {
      const briefs$ = new BehaviorSubject<unknown>(briefsOf('me', ['admin']));
      const fixture = configure({
        published: of([notice('n1', { authorID: 'someone-else' })]),
        userUid: 'me',
        contactBriefs: briefs$,
      });
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Edit');

      // The same page, the same component instance, no re-navigation: the
      // space's contact briefs are a live watch, so a demotion the centre
      // makes elsewhere reaches this board on its own. (The user-record
      // roles mirror this used to read is union-only and never corrected on
      // demotion, so this transition was unobservable before MB-1's fix.)
      briefs$.next(briefsOf('me', ['member']));
      fixture.detectChanges();

      const host = fixture.nativeElement as HTMLElement;
      expect(host.textContent).not.toContain('Edit');
      expect(Array.from(host.querySelectorAll('ion-item ion-buttons ion-button')).length).toBe(0);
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
    // SF-6 (adversarial review round 1): /space/:spaceType/:spaceID carries
    // no auth guard, so a signed-out visitor reaches this board. Offering
    // them a composer whose Save can only be refused by the server's
    // verify.AuthenticationRequired(true) is a dead end, not an affordance.
    it('offers "Post a notice" to a SIGNED-IN visitor', () => {
      const fixture = configure({ published: of([]), userUid: 'me' });
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Post a notice');
    });

    it('hides "Post a notice" from a SIGNED-OUT visitor, whose Save could only fail', () => {
      const fixture = configure({ published: of([]) });
      expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Post a notice');
    });

    // N-2 (review round 2): hiding the button is honest but leaves a visitor
    // arriving from search with nothing to do and no way in. The board is on
    // the one route anonymous visitors can reach, so it carries the funnel.
    it('offers a SIGNED-OUT visitor "Sign in to post a notice" instead of the Post button', () => {
      const fixture = configure({ published: of([]) });
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Sign in to post a notice');
      expect(text).not.toContain('Post a notice');
    });

    it('does NOT show the sign-in hint to a signed-in visitor, who gets the Post button', () => {
      const fixture = configure({ published: of([]), userUid: 'me' });
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Post a notice');
      expect(text).not.toContain('Sign in to post a notice');
    });

    it('sends the signed-out visitor to /login#<the page they were on> — @sneat/auth-core\'s own loginRedirectPath convention, so they come back to this board', async () => {
      const fixture = configure({ published: of([]) });
      const router = TestBed.inject(Router);
      // Put the router on the board's real route first, so the assertion is
      // about the RETURN path, not just about landing on /login.
      await router.navigateByUrl('/space/company/space-1/activities');
      const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

      (fixture.componentInstance as unknown as { signInToPost(): void }).signInToPost();

      expect(navigateByUrl).toHaveBeenCalledTimes(1);
      expect(navigateByUrl.mock.calls[0][0]).toBe('/login#/space/company/space-1/activities');
    });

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

  // SF-4 (adversarial review round 1): the archived watch used to be
  // subscribed unconditionally in the constructor, even though the archived
  // list starts hidden — two live Firestore listeners (and, for a
  // non-member, two permission-denied logError/Sentry-feedback calls) on
  // every single visit to the Activities page, signed out included.
  describe('the archived-notices watch (SF-4: not started until asked for)', () => {
    it('does NOT subscribe watchArchivedNotices on a plain page load', () => {
      const watchArchivedNotices = vi.fn().mockReturnValue(of([]));
      configure({ published: of([]), watchArchivedNotices });
      expect(watchArchivedNotices).not.toHaveBeenCalled();
    });

    it('subscribes it the first time the visitor actually opens the archived list', () => {
      const watchArchivedNotices = vi.fn().mockReturnValue(of([notice('old', { status: 'archived' })]));
      const fixture = configure({ published: of([]), watchArchivedNotices });

      (fixture.componentInstance as unknown as { toggleArchived(): void }).toggleArchived();
      fixture.detectChanges();

      expect(watchArchivedNotices).toHaveBeenCalledWith('space-1');
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Notice old');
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
