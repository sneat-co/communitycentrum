import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { SneatApiService } from '@sneat/api';
import { firstValueFrom, of, throwError } from 'rxjs';
import { NoticeWriteService } from './notice-write.service';

describe('NoticeWriteService', () => {
  function configure(apiStub: Partial<SneatApiService>) {
    TestBed.configureTestingModule({
      providers: [NoticeWriteService, { provide: SneatApiService, useValue: apiStub }],
    });
    return TestBed.inject(NoticeWriteService);
  }

  describe('createNotice', () => {
    it('POSTs title/body to communitycentrum/spaces/:id/notices and reports ok with the new id', async () => {
      const post = vi.fn().mockReturnValue(of({ id: 'n1' }));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space 1', 'Hall closed', 'Body text'));

      expect(post).toHaveBeenCalledWith('communitycentrum/spaces/space%201/notices', {
        title: 'Hall closed',
        body: 'Body text',
      });
      expect(result).toEqual({ kind: 'ok', id: 'n1' });
    });

    it('reports "unavailable" (not "error") when the route answers status 0 — the sneat-go opaque-TypeError defect', async () => {
      const post = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({ kind: 'unavailable' });
    });

    it('reports "unavailable" when the route answers a real 404 (the post-PR-#1037 CORS-safe shape)', async () => {
      const post = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({ kind: 'unavailable' });
    });

    it('reports a real "error" with the server message for a 400 (e.g. an over-cap Title reaching the server)', async () => {
      const post = vi
        .fn()
        .mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: 'title: must not be blank' })));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', '', 'Body'));

      expect(result).toEqual({ kind: 'error', message: 'title: must not be blank' });
    });

    it('reports a real "error" with the server message for a 403 (not a member) — createNotice never reclassifies 403 as "forbidden": any member may create', async () => {
      const post = vi.fn().mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 403,
              // route_errors.go's writeRouteError shape: { error: { code, message } }.
              error: {
                error: { code: 'forbidden', message: 'you are not a member of this centre, or notices are not enabled for it' },
              },
            }),
        ),
      );
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({
        kind: 'error',
        message: 'you are not a member of this centre, or notices are not enabled for it',
      });
    });

    it('falls back to a generic message when the error body carries nothing useful', async () => {
      const post = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({ kind: 'error', message: 'The request could not be completed.' });
    });
  });

  describe('updateNoticeContentAndPin', () => {
    it('PUTs title/body/pinnedUntil together in ONE call, ISO-encoding a set pin', async () => {
      const put = vi.fn().mockReturnValue(of({ id: 'n1' }));
      const service = configure({ put });
      const pin = new Date('2026-09-10T14:30:00.000Z');

      const result = await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', pin));

      expect(put).toHaveBeenCalledWith('communitycentrum/spaces/space-1/notices/notice-1', {
        title: 'T',
        body: 'B',
        pinnedUntil: '2026-09-10T14:30:00.000Z',
      });
      expect(result).toEqual({ kind: 'ok', id: 'n1' });
    });

    it('sends pinnedUntil: null to clear an existing pin', async () => {
      const put = vi.fn().mockReturnValue(of({ id: 'n1' }));
      const service = configure({ put });

      await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', null));

      expect(put).toHaveBeenCalledWith('communitycentrum/spaces/space-1/notices/notice-1', {
        title: 'T',
        body: 'B',
        pinnedUntil: null,
      });
    });

    it('reports "unavailable" for an opaque status-0 failure', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
      const service = configure({ put });

      const result = await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', null));

      expect(result).toEqual({ kind: 'unavailable' });
    });

    // Founder decision: editing is author-or-staff only. A 403 here is
    // classified 'forbidden' (a client-owned message), NOT 'error' (which
    // would echo the server's text) — the server-side enforcement lives on a
    // companion backend branch not yet merged, so this client cannot assume
    // what exact message it will send.
    it('reports "forbidden" (not "error") for a 403 — the author-or-staff gate, not a generic failure', async () => {
      const put = vi.fn().mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 403, error: { error: { code: 'forbidden', message: 'anything' } } }),
        ),
      );
      const service = configure({ put });

      const result = await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', null));

      expect(result).toEqual({ kind: 'forbidden' });
    });

    it('reports a real "error" for a 400 (e.g. an over-cap edit reaching the server)', async () => {
      const put = vi.fn().mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 400, error: { error: { message: 'title: too long' } } })),
      );
      const service = configure({ put });

      const result = await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', null));

      expect(result).toEqual({ kind: 'error', message: 'title: too long' });
    });
  });

  describe('setNoticeStatus', () => {
    it('PUTs {status} to .../notices/:noticeId/status', async () => {
      const put = vi.fn().mockReturnValue(of({ id: 'n1' }));
      const service = configure({ put });

      const result = await firstValueFrom(service.setNoticeStatus('space-1', 'notice-1', 'archived'));

      expect(put).toHaveBeenCalledWith('communitycentrum/spaces/space-1/notices/notice-1/status', {
        status: 'archived',
      });
      expect(result).toEqual({ kind: 'ok', id: 'n1' });
    });

    it('reports "unavailable" for a 404', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
      const service = configure({ put });

      const result = await firstValueFrom(service.setNoticeStatus('space-1', 'notice-1', 'published'));

      expect(result).toEqual({ kind: 'unavailable' });
    });

    it('reports "forbidden" for a 403 — archiving/restoring is author-or-staff only', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
      const service = configure({ put });

      const result = await firstValueFrom(service.setNoticeStatus('space-1', 'notice-1', 'archived'));

      expect(result).toEqual({ kind: 'forbidden' });
    });
  });
});
