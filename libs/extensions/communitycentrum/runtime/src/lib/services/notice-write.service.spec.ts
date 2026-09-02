import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { SneatApiService } from '@sneat/api';
import { firstValueFrom, of, throwError } from 'rxjs';
import { NoticeWriteService } from './notice-write.service';

// Real HttpErrorResponse shapes, live-probed against api.sneat.cloud
// (adversarial review round 1, MB-2): sneat-go PR #1037 is merged and
// deployed, so an UNMOUNTED route now answers a readable 404 — the stdlib's
// bare `http.NotFound`, `text/plain`, body "404 page not found" — while the
// MOUNTED route's own "no such notice" is a JSON `{error:{code,message}}`
// body (api4communitycentrum/route_errors.go's writeRouteError). Both are
// status 404; only the body shape tells them apart.
function unmountedRoute404(): HttpErrorResponse {
  return new HttpErrorResponse({
    status: 404,
    statusText: 'Not Found',
    error: '404 page not found\n',
    headers: new HttpHeaders({ 'content-type': 'text/plain; charset=utf-8' }),
  });
}

function backendNotFound404(message = 'no such notice'): HttpErrorResponse {
  return new HttpErrorResponse({
    status: 404,
    statusText: 'Not Found',
    error: { error: { code: 'not_found', message } },
    headers: new HttpHeaders({ 'content-type': 'application/json' }),
  });
}

function offlineFailure(): HttpErrorResponse {
  // A real connection failure: HttpClient reports status 0 with no
  // JSON-parseable body (Angular hands back the raw ProgressEvent-shaped
  // failure, never JSON), regardless of what the request targeted.
  return new HttpErrorResponse({ status: 0, statusText: 'Unknown Error', url: 'https://api.sneat.cloud/v0/communitycentrum/spaces/space-1/notices' });
}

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

    it('reports "unavailable" for a 404 with a text/plain body — the unmounted-route shape', async () => {
      const post = vi.fn().mockReturnValue(throwError(() => unmountedRoute404()));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({ kind: 'unavailable' });
    });

    it('reports "network-error" (not "unavailable") for status 0 — the caller\'s own connection, not the centre', async () => {
      const post = vi.fn().mockReturnValue(throwError(() => offlineFailure()));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({ kind: 'network-error' });
    });

    // N-1 (review round 2): a 5xx must NOT be 'network-error'. The server was
    // reached — it answered — so "Couldn't reach the server. Please try again."
    // would be a false statement about a cause, which is exactly what MB-2 was
    // about. It falls through to 'error' and its cause-free fallback copy.
    it('reports "error" (NOT "network-error") for a 500 — the server answered, so "couldn\'t reach the server" would be false', async () => {
      const post = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({ kind: 'error', message: 'The request could not be completed.' });
    });

    it('surfaces the server\'s own safe message for a 500 that carries one — returnNoticeError\'s generic text', async () => {
      const post = vi.fn().mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 500,
              error: { error: { code: 'internal', message: 'the notice request could not be completed' } },
            }),
        ),
      );
      const service = configure({ post });

      const result = await firstValueFrom(service.createNotice('space-1', 'Title', 'Body'));

      expect(result).toEqual({ kind: 'error', message: 'the notice request could not be completed' });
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

    it('falls back to a generic message for an unclassified status with no useful body', async () => {
      const post = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 418 })));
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

    it('reports "unavailable" for a 404 with a text/plain body', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => unmountedRoute404()));
      const service = configure({ put });

      const result = await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', null));

      expect(result).toEqual({ kind: 'unavailable' });
    });

    it('reports "not-found" (not "unavailable") for a 404 with the backend\'s JSON "no such notice" body', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => backendNotFound404()));
      const service = configure({ put });

      const result = await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', null));

      expect(result).toEqual({ kind: 'not-found' });
    });

    it('reports "network-error" for status 0', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => offlineFailure()));
      const service = configure({ put });

      const result = await firstValueFrom(service.updateNoticeContentAndPin('space-1', 'notice-1', 'T', 'B', null));

      expect(result).toEqual({ kind: 'network-error' });
    });

    // Founder decision: editing is author-or-staff only. A 403 here is
    // classified 'forbidden' (a client-owned message), NOT 'error' (which
    // would echo the server's text) — deliberately decoupled even though the
    // server-side enforcement (communitycentrum#45, merged b24e3b3, live as
    // backend/v0.5.0) is now observable: its text is English-only, and this
    // app ships four locales with no English fallback allowed.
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

    it('reports "unavailable" for a 404 with a text/plain body', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => unmountedRoute404()));
      const service = configure({ put });

      const result = await firstValueFrom(service.setNoticeStatus('space-1', 'notice-1', 'published'));

      expect(result).toEqual({ kind: 'unavailable' });
    });

    it('reports "not-found" for a 404 with the backend\'s JSON body — e.g. archiving a notice someone else just raced', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => backendNotFound404()));
      const service = configure({ put });

      const result = await firstValueFrom(service.setNoticeStatus('space-1', 'notice-1', 'archived'));

      expect(result).toEqual({ kind: 'not-found' });
    });

    it('reports "network-error" for status 0', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => offlineFailure()));
      const service = configure({ put });

      const result = await firstValueFrom(service.setNoticeStatus('space-1', 'notice-1', 'archived'));

      expect(result).toEqual({ kind: 'network-error' });
    });

    it('reports "forbidden" for a 403 — archiving/restoring is author-or-staff only', async () => {
      const put = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
      const service = configure({ put });

      const result = await firstValueFrom(service.setNoticeStatus('space-1', 'notice-1', 'archived'));

      expect(result).toEqual({ kind: 'forbidden' });
    });
  });
});
