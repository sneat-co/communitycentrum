import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { ErrorLogger } from '@sneat/core';
import { SneatUserService } from '@sneat/auth-core';
import { CONTACTUS_SPACE_SERVICE } from '@sneat/extension-contactus-contract';
import { of } from 'rxjs';
import { NoticeWriteService } from '../../services/notice-write.service';
import { NoticesService } from '../../services/notices.service';
import {
  fakeActivatedRoute,
  overrideSpaceService,
  spaceBaseTestProviders,
} from '../../testing/space-base-test-providers';
import { ActivitiesPageComponent } from './activities-page.component';

describe('ActivitiesPageComponent', () => {
  const { route } = fakeActivatedRoute({ spaceType: 'company', spaceID: 'space-1' });

  function configure() {
    TestBed.configureTestingModule({
      imports: [ActivitiesPageComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        ...spaceBaseTestProviders(),
        { provide: ActivatedRoute, useValue: route },
        {
          provide: NoticesService,
          useValue: { watchPublishedNotices: () => of([]), watchArchivedNotices: () => of([]) },
        },
        {
          provide: NoticeWriteService,
          useValue: { createNotice: () => of(undefined), updateNoticeContentAndPin: () => of(undefined), setNoticeStatus: () => of(undefined) },
        },
        { provide: SneatUserService, useValue: { userState: of({ status: 'authenticated' }) } },
        { provide: CONTACTUS_SPACE_SERVICE, useValue: { watchContactBriefs: () => of([]) } },
        { provide: ErrorLogger, useValue: { logError: () => undefined } },
      ],
    });
    overrideSpaceService('space-1');
  }

  it('renders the ToGethered roadmap placeholder', () => {
    configure();
    const fixture = TestBed.createComponent(ActivitiesPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Coming soon');
    expect(host.textContent).toContain('ToGethered');
  });

  it('renders the notice board below it, with its static heading, once the space id resolves', async () => {
    configure();
    const fixture = TestBed.createComponent(ActivitiesPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('communitycentrum-notices-board')).toBeTruthy();
    expect(host.textContent).toContain('Notice board');
  });

  // N-4 (review round 2): SF-5's fix had no regression test — moving the board
  // back inside the ToGethered card would have kept every test green, while a
  // centre manager saw a working notice board under a "Coming soon" badge and
  // a "roadmap placeholder" note. This pins the two apart structurally.
  it('renders the board in its OWN card, NOT inside the "Coming soon" placeholder card', async () => {
    configure();
    const fixture = TestBed.createComponent(ActivitiesPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const board = host.querySelector('communitycentrum-notices-board');
    expect(board).toBeTruthy();

    const comingSoonCard = Array.from(host.querySelectorAll('ion-card')).find((card) =>
      card.textContent?.includes('Coming soon'),
    );
    expect(comingSoonCard).toBeTruthy();
    // The placeholder card must not contain the real board...
    expect(comingSoonCard?.contains(board as Node)).toBe(false);
    // ...and the board must still live in a card of its own, not loose in the page.
    expect(board?.closest('ion-card')).toBeTruthy();
    expect(board?.closest('ion-card')).not.toBe(comingSoonCard);
  });
});
