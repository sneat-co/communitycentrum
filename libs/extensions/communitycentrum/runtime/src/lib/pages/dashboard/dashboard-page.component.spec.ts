import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { CONTACTUS_SPACE_SERVICE, IContactusSpaceService } from '@sneat/extension-contactus-contract';
import { of, throwError } from 'rxjs';
import { provideCommunitycentrum } from '../../provide-communitycentrum';
import {
  fakeActivatedRoute,
  overrideSpaceService,
  spaceBaseTestProviders,
} from '../../testing/space-base-test-providers';
import { RoomAssetsService } from '../../services/room-assets.service';
import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  function configure(
    watchContactBriefs: IContactusSpaceService['watchContactBriefs'],
    listRooms: RoomAssetsService['listRooms'],
  ) {
    const { route } = fakeActivatedRoute({ spaceType: 'company', spaceID: 'space-1' });
    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        ...spaceBaseTestProviders(),
        ...provideCommunitycentrum(),
        { provide: ActivatedRoute, useValue: route },
        {
          provide: CONTACTUS_SPACE_SERVICE,
          useValue: { watchContactBriefs, watchSpaceModuleRecord: () => of({ id: 'space-1' }) },
        },
        { provide: RoomAssetsService, useValue: { listRooms } },
      ],
    });
    overrideSpaceService('space-1');
  }

  it('renders the dashboard with links to the six other sections', async () => {
    configure(
      () => of([]),
      () => of([]),
    );
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('NoticeBoard.cc');
    // One link per section except the dashboard itself.
    expect(host.querySelectorAll('ion-list ion-item').length).toBe(6);
  });

  it('shows real contacts and rooms counts, and an honest dash for calendar', async () => {
    configure(
      () => of([{ id: 'c1', brief: { type: 'person', title: 'Jo' } }, { id: 'c2', brief: { type: 'person', title: 'Ann' } }]),
      () => of([{ id: 'r1', name: 'Main Hall', category: 'dwelling' }]),
    );
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const items = Array.from(host.querySelectorAll('ion-list ion-item'));
    const contactsItem = items.find((el) => el.textContent?.includes('Contacts'));
    const roomsItem = items.find((el) => el.textContent?.includes('Rooms'));
    const calendarItem = items.find((el) => el.textContent?.includes('Calendar'));
    expect(contactsItem?.textContent).toContain('2');
    expect(roomsItem?.textContent).toContain('1');
    expect(calendarItem?.textContent).toContain('—');
  });

  it('keeps the rooms count when the contacts read fails', async () => {
    configure(
      () => throwError(() => new Error('boom')),
      () => of([{ id: 'r1', name: 'Main Hall', category: 'dwelling' }]),
    );
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const items = Array.from(host.querySelectorAll('ion-list ion-item'));
    const roomsItem = items.find((el) => el.textContent?.includes('Rooms'));
    expect(roomsItem?.textContent).toContain('1');
  });

  it('keeps the contacts count when the rooms read fails', async () => {
    configure(
      () => of([{ id: 'c1', brief: { type: 'person', title: 'Jo' } }]),
      () => throwError(() => new Error('boom')),
    );
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const items = Array.from(host.querySelectorAll('ion-list ion-item'));
    const contactsItem = items.find((el) => el.textContent?.includes('Contacts'));
    expect(contactsItem?.textContent).toContain('1');
  });
});
