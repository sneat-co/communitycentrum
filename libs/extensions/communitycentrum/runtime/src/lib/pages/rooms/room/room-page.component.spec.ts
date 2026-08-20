import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { RoomPageComponent } from './room-page.component';

describe('RoomPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [RoomPageComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ roomID: 'main-hall' }) },
          },
        },
      ],
    }),
  );

  it('shows the room detail for a known roomID', () => {
    const fixture = TestBed.createComponent(RoomPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Main Hall');
    expect(host.textContent).toContain('warehouse');
  });

  it('shows a not-found message for an unknown roomID', () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { paramMap: convertToParamMap({}) } },
    });
    const fixture = TestBed.createComponent(RoomPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Room not found');
  });
});
