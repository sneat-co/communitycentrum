import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { Timestamp } from 'firebase/firestore';
import { of } from 'rxjs';
import { NoticeWriteService, NoticeWriteResult } from '../../services/notice-write.service';
import type { INoticeListItem } from '../../services/notice';
import { NoticeComposerComponent } from './notice-composer.component';

describe('NoticeComposerComponent', () => {
  function configure(writeService: Partial<NoticeWriteService>) {
    TestBed.configureTestingModule({
      imports: [NoticeComposerComponent],
      providers: [provideIonicAngular(), { provide: NoticeWriteService, useValue: writeService }],
    });
  }

  function create(inputs: { notice?: INoticeListItem } = {}) {
    const fixture = TestBed.createComponent(NoticeComposerComponent);
    fixture.componentRef.setInput('spaceID', 'space-1');
    if (inputs.notice) {
      fixture.componentRef.setInput('notice', inputs.notice);
    }
    fixture.detectChanges();
    return fixture;
  }

  describe('create mode', () => {
    it('calls createNotice with the trimmed title/body and emits "saved" on success — no optimistic row of any kind', async () => {
      const createNotice = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'ok', id: 'n1' }));
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;
      let saved = false;
      component.saved.subscribe(() => (saved = true));

      (component as unknown as { title: string }).title = '  Hall closed Friday  ';
      (component as unknown as { body: string }).body = 'Closed for maintenance.';
      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();

      expect(createNotice).toHaveBeenCalledWith('space-1', 'Hall closed Friday', 'Closed for maintenance.');
      expect(saved).toBe(true);
    });

    it('blocks submit client-side with the limit named when Title exceeds 140 runes, WITHOUT calling createNotice', () => {
      const createNotice = vi.fn();
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;

      (component as unknown as { title: string }).title = 'x'.repeat(141);
      (component as unknown as { body: string }).body = 'Body';
      (component as unknown as { submit(): void }).submit();
      fixture.detectChanges();

      expect(createNotice).not.toHaveBeenCalled();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.textContent).toContain('140');
    });

    it('blocks submit client-side when Body exceeds 4000 runes, WITHOUT calling createNotice', () => {
      const createNotice = vi.fn();
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;

      (component as unknown as { title: string }).title = 'Title';
      (component as unknown as { body: string }).body = 'x'.repeat(4001);
      (component as unknown as { submit(): void }).submit();
      fixture.detectChanges();

      expect(createNotice).not.toHaveBeenCalled();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('4000');
    });

    it('requires a non-blank title', () => {
      const createNotice = vi.fn();
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;

      (component as unknown as { title: string }).title = '   ';
      (component as unknown as { submit(): void }).submit();

      expect(createNotice).not.toHaveBeenCalled();
    });

    it('shows the honest-unavailable message (naming no cause) when the write route is not mounted, and does NOT emit "saved"', async () => {
      const createNotice = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'unavailable' }));
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;
      let saved = false;
      component.saved.subscribe(() => (saved = true));

      (component as unknown as { title: string }).title = 'Title';
      (component as unknown as { body: string }).body = 'Body';
      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(saved).toBe(false);
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain("aren't available for posting or editing");
      // Honest-unavailable per REQ:honest-unavailable-until-mounted: no cause named.
      expect(text.toLowerCase()).not.toContain('404');
      expect(text.toLowerCase()).not.toContain('cors');
      expect(text.toLowerCase()).not.toContain('network');
    });

    it('shows a retryable, cause-free "couldn\'t reach the server" note for "network-error" — status 0 is the VISITOR\'s connection, not the centre', async () => {
      const createNotice = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'network-error' }));
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;
      let saved = false;
      component.saved.subscribe(() => (saved = true));

      (component as unknown as { title: string }).title = 'Title';
      (component as unknown as { body: string }).body = 'Body';
      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(saved).toBe(false);
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain("Couldn't reach the server");
      // Distinct from the unmounted-route message: never implies the centre disabled notices.
      expect(text).not.toContain("aren't available for posting or editing");
    });

    it('shows the server error message for a real failure (e.g. a 400 the server caught)', async () => {
      const createNotice = vi
        .fn()
        .mockReturnValue(of<NoticeWriteResult>({ kind: 'error', message: 'title: must not be blank' }));
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;

      (component as unknown as { title: string }).title = 'Title';
      (component as unknown as { body: string }).body = 'Body';
      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).textContent).toContain('title: must not be blank');
    });

    it('does not show the unavailable note after a successful write', async () => {
      const createNotice = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'ok', id: 'n1' }));
      configure({ createNotice });
      const fixture = create();
      const component = fixture.componentInstance;

      (component as unknown as { title: string }).title = 'Title';
      (component as unknown as { body: string }).body = 'Body';
      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).textContent ?? '').not.toContain(
        "aren't available for posting or editing",
      );
    });
  });

  describe('edit mode', () => {
    const existing: INoticeListItem = {
      id: 'n1',
      title: 'Old title',
      body: 'Old body',
      authorID: 'u1',
      createdAt: Timestamp.fromDate(new Date('2026-09-01T00:00:00Z')),
      status: 'published',
    };

    it('pre-fills title and body from the notice input', () => {
      configure({ updateNoticeContentAndPin: vi.fn() });
      const fixture = create({ notice: existing });
      const component = fixture.componentInstance as unknown as { title: string; body: string };

      expect(component.title).toBe('Old title');
      expect(component.body).toBe('Old body');
    });

    it('calls updateNoticeContentAndPin with pinnedUntil: null when the pin is not enabled', async () => {
      const updateNoticeContentAndPin = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'ok', id: 'n1' }));
      configure({ updateNoticeContentAndPin });
      const fixture = create({ notice: existing });
      const component = fixture.componentInstance;

      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();

      expect(updateNoticeContentAndPin).toHaveBeenCalledWith('space-1', 'n1', 'Old title', 'Old body', null);
    });

    // SF-7 (adversarial review round 1): the ONE round-trip most likely to be
    // wrong — an edit of a notice that already HAS a pin — had no test at
    // all, and the field's doc comment ("a local, no-offset ISO-ish string")
    // contradicted the code (`toDate().toISOString()`, a UTC `Z` string).
    // ion-datetime never converts time zones: it renders and emits the
    // literal wall-clock components of the string it holds, so a `Z` value
    // was DISPLAYED as UTC and an untouched re-save could move the stored pin
    // by the viewer's UTC offset.
    describe('the pin round-trip (SF-7)', () => {
      const pinnedInstant = new Date('2026-09-10T22:30:00Z');
      const pinned: INoticeListItem = { ...existing, pinnedUntil: Timestamp.fromDate(pinnedInstant) };

      function expectedLocalValue(date: Date): string {
        const pad = (n: number): string => String(n).padStart(2, '0');
        return (
          `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
          `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
        );
      }

      it("pre-fills ion-datetime with the pin's LOCAL wall clock — an offset-less string, never a UTC `Z` one", () => {
        configure({ updateNoticeContentAndPin: vi.fn() });
        const fixture = create({ notice: pinned });
        const component = fixture.componentInstance as unknown as { pinEnabled: boolean; pinnedUntilValue: string };

        expect(component.pinEnabled).toBe(true);
        // `toISOString()` would give "2026-09-10T22:30:00.000Z" — a UTC wall
        // clock plus a `Z` ion-datetime does not honour. This assertion fails
        // on that value in EVERY time zone, UTC included (the suffix and the
        // milliseconds differ there too).
        expect(component.pinnedUntilValue).toBe(expectedLocalValue(pinnedInstant));
        expect(component.pinnedUntilValue).not.toMatch(/Z$/);
      });

      it('sends back the EXACT SAME INSTANT when the user saves without touching the pin', async () => {
        const updateNoticeContentAndPin = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'ok', id: 'n1' }));
        configure({ updateNoticeContentAndPin });
        const fixture = create({ notice: pinned });

        (fixture.componentInstance as unknown as { submit(): void }).submit();
        await fixture.whenStable();

        const sent = updateNoticeContentAndPin.mock.calls[0][4] as Date;
        expect(sent.getTime()).toBe(pinnedInstant.getTime());
      });

      it('reads a moment the user picked in ion-datetime as LOCAL time, matching what they saw', async () => {
        const updateNoticeContentAndPin = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'ok', id: 'n1' }));
        configure({ updateNoticeContentAndPin });
        const fixture = create({ notice: pinned });
        const component = fixture.componentInstance as unknown as { pinnedUntilValue: string; submit(): void };

        // Exactly the shape ion-datetime emits on a pick: no offset, no `Z`.
        component.pinnedUntilValue = '2026-09-11T09:15:00';
        component.submit();
        await fixture.whenStable();

        const sent = updateNoticeContentAndPin.mock.calls[0][4] as Date;
        expect(expectedLocalValue(sent)).toBe('2026-09-11T09:15:00');
      });
    });

    it('shows the fixed "forbidden" denial message (not the composer\'s generic error text) on a 403 — the author-or-staff gate', async () => {
      const updateNoticeContentAndPin = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'forbidden' }));
      configure({ updateNoticeContentAndPin });
      const fixture = create({ notice: existing });
      const component = fixture.componentInstance;

      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();
      fixture.detectChanges();

      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain("Only the notice's author or centre staff can change it.");
    });

    it('shows "this notice no longer exists" for "not-found" — a MOUNTED route\'s own 404, distinct from unavailable', async () => {
      const updateNoticeContentAndPin = vi.fn().mockReturnValue(of<NoticeWriteResult>({ kind: 'not-found' }));
      configure({ updateNoticeContentAndPin });
      const fixture = create({ notice: existing });
      const component = fixture.componentInstance;

      (component as unknown as { submit(): void }).submit();
      await fixture.whenStable();
      fixture.detectChanges();

      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('This notice no longer exists.');
      expect(text).not.toContain("aren't available for posting or editing");
    });
  });
});
