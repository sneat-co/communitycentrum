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
  });
});
