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
});
