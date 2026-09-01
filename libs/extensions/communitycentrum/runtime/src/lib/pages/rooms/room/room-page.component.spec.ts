import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { of, throwError } from 'rxjs';
import { RoomAssetsService } from '../../../services/room-assets.service';
import {
  fakeActivatedRoute,
  overrideSpaceService,
  spaceBaseTestProviders,
} from '../../../testing/space-base-test-providers';
import { RoomPageComponent } from './room-page.component';

describe('RoomPageComponent', () => {
  function configure(roomID: string | undefined, listRooms: RoomAssetsService['listRooms']) {
    const { route } = fakeActivatedRoute({
      spaceType: 'company',
      spaceID: 'space-1',
      ...(roomID ? { roomID } : {}),
    });
    TestBed.configureTestingModule({
      imports: [RoomPageComponent],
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

  it('shows the room detail for a real asset id, with its Assetus subtype', async () => {
    configure('aBc123', () =>
      of([{ id: 'aBc123', name: 'The Annex', category: 'dwelling', type: 'office' }]),
    );
    const fixture = TestBed.createComponent(RoomPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('The Annex');
    expect(host.textContent).toContain('office');
    // Honesty: no fake capacity, no fake opening hours.
    expect(host.textContent).not.toContain('Capacity');
    expect(host.textContent).not.toContain('09:00');
  });

  it('shows a not-found message for a roomID absent from the centre’s rooms', async () => {
    configure('no-such-room', () => of([{ id: 'aBc123', name: 'The Annex', category: 'dwelling' }]));
    const fixture = TestBed.createComponent(RoomPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Room not found');
  });

  it('shows an error message when the Assetus read fails', async () => {
    configure('aBc123', () => throwError(() => new Error('boom')));
    const fixture = TestBed.createComponent(RoomPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Failed to load this room');
  });

  it('tears down its subscription on destroy, even though route.paramMap never completes', async () => {
    // Angular's Router never completes ActivatedRoute.paramMap on
    // deactivation, and combineLatest([spaceIDChanged$, route.paramMap]) only
    // completes once EVERY source completes — so this proves the
    // takeUntilDestroyed() guard, not just that the component builds.
    const { route, params$ } = fakeActivatedRoute({
      spaceType: 'company',
      spaceID: 'space-1',
      roomID: 'aBc123',
    });
    const listRooms = vi
      .fn()
      .mockReturnValue(of([{ id: 'aBc123', name: 'The Annex', category: 'dwelling' }]));
    TestBed.configureTestingModule({
      imports: [RoomPageComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        ...spaceBaseTestProviders(),
        { provide: ActivatedRoute, useValue: route },
        { provide: RoomAssetsService, useValue: { listRooms } },
      ],
    });
    overrideSpaceService('space-1');

    const fixture = TestBed.createComponent(RoomPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(listRooms).toHaveBeenCalledTimes(1);

    fixture.destroy();

    // Simulate a later emission the way a still-alive route observable would
    // deliver one (e.g. a sibling reusing the same injector tree navigates
    // between rooms). A leaked subscription would react to this; a torn-down
    // one must not.
    params$.next({ spaceType: 'company', spaceID: 'space-1', roomID: 'other-room' });

    expect(listRooms).toHaveBeenCalledTimes(1);
  });
});
