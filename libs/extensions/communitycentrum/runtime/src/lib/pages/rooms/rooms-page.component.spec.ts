import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { of, throwError } from 'rxjs';
import { RoomAssetsService } from '../../services/room-assets.service';
import {
  fakeActivatedRoute,
  overrideSpaceService,
  spaceBaseTestProviders,
} from '../../testing/space-base-test-providers';
import { RoomsPageComponent } from './rooms-page.component';

describe('RoomsPageComponent', () => {
  const { route } = fakeActivatedRoute({ spaceType: 'company', spaceID: 'space-1' });

  function configure(listRooms: RoomAssetsService['listRooms']) {
    TestBed.configureTestingModule({
      imports: [RoomsPageComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        ...spaceBaseTestProviders(),
        { provide: ActivatedRoute, useValue: route },
        { provide: RoomAssetsService, useValue: { listRooms } },
      ],
    });
    overrideSpaceService('space-1');
  }

  it('lists real dwelling assets, falling back to the stored name for an unknown id', async () => {
    configure(() =>
      of([
        { id: 'main-hall', name: 'Main Hall (from Assetus)', category: 'dwelling' },
        { id: 'aBc123', name: 'The Annex', category: 'dwelling' },
      ]),
    );
    const fixture = TestBed.createComponent(RoomsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const items = host.querySelectorAll('ion-list ion-item');
    expect(items.length).toBe(2);
    // Known seed id: the runtime's own translation wins over the fetched name.
    expect(host.textContent).toContain('Main Hall');
    // Unknown (real) id: falls back to the asset's own stored name.
    expect(host.textContent).toContain('The Annex');
  });

  it('shows an honest empty state when the centre has no rooms yet', async () => {
    configure(() => of([]));
    const fixture = TestBed.createComponent(RoomsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('No rooms registered yet');
    expect(host.querySelectorAll('ion-list ion-item[button]').length).toBe(0);
  });

  it('shows an error message when the Assetus read fails', async () => {
    configure(() => throwError(() => new Error('boom')));
    const fixture = TestBed.createComponent(RoomsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Failed to load rooms');
  });
});
