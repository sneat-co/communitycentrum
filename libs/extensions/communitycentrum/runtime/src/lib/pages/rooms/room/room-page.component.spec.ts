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
});
