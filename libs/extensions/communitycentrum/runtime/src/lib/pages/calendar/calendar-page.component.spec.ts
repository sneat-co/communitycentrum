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

// This lib's tsconfig deliberately scopes `types` to `vitest/globals` only (a
// browser Angular lib has no business declaring Node ambient types wholesale)
// — declare just enough of the real Node `process` global (present at test
// runtime; vitest runs specs under Node even with `environment: 'jsdom'') for
// the one TZ-pinning test below that needs it.
declare const process: { env: Record<string, string | undefined> };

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

  // Regression guard for a real bug shipped and caught live on noticeboard.cc:
  // recurringTimeLabel formatted a UTC-anchored Date (parseTimeOfDay) WITHOUT
  // pinning timeZone: 'UTC' at the Intl call, so a viewer in a non-UTC
  // timezone saw the wrong hour (Warsaw, UTC+1 in January: "09:00" rendered
  // as "10:00"). Every CI runner defaults to UTC, where parse-in-UTC and
  // format-in-local happen to coincide — which is exactly why this shipped
  // without a red test. Pinning process.env.TZ to a non-UTC zone here is the
  // cheapest guard that actually exercises the bug class, independent of
  // whatever zone CI happens to run in.
  it('renders a recurring slot time in UTC, not the viewer local timezone (regression)', async () => {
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
    const originalTZ = process.env['TZ'];
    // Europe/Warsaw is UTC+1 in January (the fixed reference date every
    // parseTimeOfDay call uses) — enough offset to turn "09:00" into "10:00"
    // if the UTC pin were ever dropped, without crossing a calendar day.
    process.env['TZ'] = 'Europe/Warsaw';
    try {
      const fixture = TestBed.createComponent(CalendarPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.textContent).toContain('09:00');
      expect(host.textContent).not.toContain('10:00');
    } finally {
      if (originalTZ === undefined) {
        delete process.env['TZ'];
      } else {
        process.env['TZ'] = originalTZ;
      }
    }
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
