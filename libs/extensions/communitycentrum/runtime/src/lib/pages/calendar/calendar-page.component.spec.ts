import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import type { IIdAndBrief } from '@sneat/core';
import type { ICalendarHappeningBrief, IHappeningContext } from '@sneat/extension-calendarius-contract';
import { CalendariusSpaceService, HappeningService } from '@sneat/extension-calendarius-ui';
import { Observable, of, throwError } from 'rxjs';
import {
  fakeActivatedRoute,
  overrideSpaceService,
  spaceBaseTestProviders,
} from '../../testing/space-base-test-providers';
import { CalendarPageComponent } from './calendar-page.component';

describe('CalendarPageComponent', () => {
  const { route } = fakeActivatedRoute({ spaceType: 'company', spaceID: 'space-1' });

  function configure(
    watchUpcomingSingles: () => Observable<IHappeningContext[]>,
    watchBriefs: () => Observable<IIdAndBrief<ICalendarHappeningBrief>[]>,
  ) {
    TestBed.configureTestingModule({
      imports: [CalendarPageComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        ...spaceBaseTestProviders(),
        { provide: ActivatedRoute, useValue: route },
      ],
    });
    overrideSpaceService('space-1');
    // Both services are provided per-page (component `providers:` / HappeningServiceModule
    // import), so a plain root `providers:` entry would be shadowed — override instead,
    // matching `overrideSpaceService`'s own note on why SpaceService needs this too.
    TestBed.overrideProvider(HappeningService, { useValue: { watchUpcomingSingles } });
    TestBed.overrideProvider(CalendariusSpaceService, { useValue: { watchBriefs } });
  }

  it('renders the calendar section and names its backing extension', async () => {
    configure(
      () => of([]),
      () => of([]),
    );
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Calendarius');
  });

  it('shows an honest empty state for both lists when the centre has no happenings yet', async () => {
    configure(
      () => of([]),
      () => of([]),
    );
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('No upcoming happenings');
    expect(host.textContent).toContain('No recurring schedule yet');
  });

  it('lists real upcoming singles, with a price rendered via decimal64p2', async () => {
    const singles: IHappeningContext[] = [
      {
        id: 'h1',
        space: { id: 'space-1' },
        brief: {
          type: 'single',
          status: 'active',
          kind: 'event',
          title: 'Autumn Fair',
          slots: { s1: { repeats: 'once', start: { date: '2026-09-15', time: '10:00' } } },
          prices: [{ id: 'p1', term: { length: 1, unit: 'single' }, amount: { currency: 'USD', value: 1250 } }],
        },
      },
    ];
    configure(
      () => of(singles),
      () => of([]),
    );
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Autumn Fair');
    expect(host.textContent).toContain('12.50');
  });

  it('groups a recurring happening under the weekday its slot runs on', async () => {
    const recurring: IIdAndBrief<ICalendarHappeningBrief>[] = [
      {
        id: 'r1',
        brief: {
          type: 'recurring',
          status: 'active',
          kind: 'activity',
          title: 'Yoga',
          slots: { s1: { repeats: 'weekly', weekdays: ['mo'], start: { time: '09:00' } } },
        },
      },
    ];
    configure(
      () => of([]),
      () => of(recurring),
    );
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Yoga');
    expect(host.textContent).toContain('Monday');
    expect(host.textContent).toContain('09:00');
  });

  it('shows an error message when the Calendarius read fails', async () => {
    configure(
      () => throwError(() => new Error('boom')),
      () => of([]),
    );
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Failed to load the calendar');
  });

  // watchUpcomingSingles needs a composite Firestore index that is not
  // currently declared for this collection (a known platform defect — see
  // docs/defects/calendarius-firestore-indexes.md) and may fail in
  // production while the recurring-briefs read keeps working. The two
  // sections must fail independently, not share one error state.
  it('keeps the recurring schedule visible when only the upcoming-singles read fails', async () => {
    const recurring: IIdAndBrief<ICalendarHappeningBrief>[] = [
      {
        id: 'r1',
        brief: {
          type: 'recurring',
          status: 'active',
          kind: 'activity',
          title: 'Yoga',
          slots: { s1: { repeats: 'weekly', weekdays: ['mo'], start: { time: '09:00' } } },
        },
      },
    ];
    configure(
      () => throwError(() => new Error('boom')),
      () => of(recurring),
    );
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Failed to load the calendar');
    expect(host.textContent).toContain('Yoga');
  });

  it('keeps the upcoming-singles list visible when only the recurring-briefs read fails', async () => {
    const singles: IHappeningContext[] = [
      {
        id: 'h1',
        space: { id: 'space-1' },
        brief: {
          type: 'single',
          status: 'active',
          kind: 'event',
          title: 'Autumn Fair',
          slots: { s1: { repeats: 'once', start: { date: '2026-09-15', time: '10:00' } } },
        },
      },
    ];
    configure(
      () => of(singles),
      () => throwError(() => new Error('boom')),
    );
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Autumn Fair');
    expect(host.textContent).toContain('Failed to load the calendar');
  });
});
