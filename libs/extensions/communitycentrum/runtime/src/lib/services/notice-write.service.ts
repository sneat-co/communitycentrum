import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { Observable, catchError, map, of } from 'rxjs';
import { NoticeStatus } from './notice';

/**
 * A write attempt's outcome. Never thrown as an exception the caller must
 * catch — a plain discriminated result, because "the write route is not
 * mounted" is an ordinary, EXPECTED outcome for this Feature
 * (spec/plans/notices-v1.md's release-chain table), not an exceptional one.
 * As of 2026-09-02 the routes ARE mounted in production (`sneat-go`'s
 * `go.mod` pins `communitycentrum/backend v0.5.0`; probing
 * `POST /v0/communitycentrum/spaces/{id}/notices` on `api.sneat.cloud`
 * answers `401` with a JSON error body — auth required, i.e. the route
 * exists), so `'unavailable'` is now the ROLLBACK/regression path rather
 * than the everyday one. It is kept, and kept honest, for exactly that.
 *
 * FIXED (adversarial review, MB-2 on communitycentrum#44 round 1): the first
 * version classified `status === 0 || status === 404` as `'unavailable'`,
 * reasoned entirely from `docs/defects/sneat-go-notfound-cors.md` and never
 * checked against a live server. sneat-go PR #1037 merged and deployed to
 * production on 2026-09-02 (`4c033d9d`, 16:56:30Z) — BEFORE this fix — which
 * changed the ground truth the first version rested on. Live-probed
 * (read-only, no writes) against `api.sneat.cloud`:
 *
 * ```
 * POST /v0/communitycentrum/spaces/{id}/no-such-route   (an unmounted path)
 *   → HTTP/2 404, content-type: text/plain; charset=utf-8
 *     body: "404 page not found"                        <- stdlib http.NotFound, unmounted route
 *
 * POST /v0/communitycentrum/spaces/{id}/notices         (MOUNTED since backend/v0.5.0)
 *   → HTTP/2 401, JSON error body                       <- the route exists; auth is required
 * ```
 * vs. the backend's OWN "no such notice" 404
 * (`api4communitycentrum/notice_routes.go:240-241`, `route_errors.go`'s
 * `writeRouteError`):
 * ```
 * HTTP/2 404, content-type: application/json
 *   body: {"error":{"code":"not_found","message":"no such notice"}}
 * ```
 * Both are `status === 404`; they are NOT the same situation, and telling a
 * member whose notice raced an archive that "notices aren't available… yet"
 * is false — the server even supplies the correct, safe, human-readable
 * message and the first version threw it away. Meanwhile `status === 0` no
 * longer means "unmounted route" at all (the preflight now succeeds and the
 * real request returns a readable 404): it means the CALLER's own connection
 * failed (offline, DNS, a flaky network) — a statement about the visitor, not
 * the centre, and nameless-cause copy that says "posting isn't available at
 * this centre" is actively wrong for that case.
 *
 * The three-way split below distinguishes structurally (body shape, never
 * status code alone) rather than guessing:
 *   - `'unavailable'`  — 404 with a bare text/plain body ("404 page not
 *     found") — the router's own unmounted-route handler
 *     (`pkg/sneatgaeapp/http_routing.go`'s `notFoundHandler`). Cause-free
 *     copy stays exactly as before.
 *   - `'not-found'`    — 404 with a JSON `{error:{...}}` body — the MOUNTED
 *     route's own "no such notice". A named, safe, different message
 *     ("this notice no longer exists"); the board's list needs no manual
 *     refresh for this — it is a live Firestore `onSnapshot` watch
 *     (`notices.service.ts`), so a since-archived/gone notice already
 *     disappears from it on its own.
 *   - `'network-error'` — `status === 0` ONLY: the request never reached a
 *     server at all (offline, DNS, a dropped connection). Retryable,
 *     cause-free, and does NOT blame the centre — distinct copy key
 *     (`writeNetworkError`) from `'unavailable'`'s.
 *
 * A **5xx is deliberately NOT `'network-error'`** (review round 2, N-1): the
 * server WAS reached — it answered — so "Couldn't reach the server" would be
 * false, the same species of wrong-cause statement MB-2 was about, just
 * milder. A 5xx falls through to `'error'`, which shows the server's own
 * message when it sent one (`returnNoticeError` supplies the already-generic
 * "the notice request could not be completed") and the cause-free fallback
 * "The request could not be completed." when it did not.
 */
export type NoticeWriteResult =
  | { readonly kind: 'ok'; readonly id: string }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'network-error' }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'error'; readonly message: string };

interface INoticeWriteResponse {
  readonly id: string;
}

/** A parsed JSON error body always carries `{ error: {...} }`
 * (`route_errors.go`'s `writeRouteError`); the stdlib's bare `http.NotFound`
 * for an unmounted route returns `text/plain`, which Angular's `HttpClient`
 * never attempts to parse as JSON — its `.error` is the raw STRING
 * `"404 page not found"`, not an object. That structural difference, not the
 * shared `404` status, is what actually distinguishes the two. */
function hasStructuredErrorBody(err: HttpErrorResponse): boolean {
  const body: unknown = err.error;
  return !!(body && typeof body === 'object' && 'error' in body);
}

/** A real, nameable failure (validation, not-a-member, ...) — the server's
 * own message is safe to show; `route_errors.go`'s `writeRouteError` never
 * echoes internal call-frame text for anything else (returnNoticeError).
 * Its response body is `{ error: { code, message } }`
 * (api4communitycentrum/route_errors.go's `writeRouteError`), so the message
 * is nested one level under `error`, not top-level. */
function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const body: unknown = err.error;
    if (typeof body === 'string' && body.trim()) {
      return body;
    }
    if (body && typeof body === 'object') {
      const nested = (body as { error?: { message?: unknown } }).error;
      if (nested && typeof nested.message === 'string' && nested.message.trim()) {
        return nested.message;
      }
      const flat = (body as { message?: unknown }).message;
      if (typeof flat === 'string' && flat.trim()) {
        return flat;
      }
    }
  }
  return 'The request could not be completed.';
}

/**
 * @param treatForbiddenAsAuthorOrStaffOnly Founder decision: editing content/pin
 * and changing status are restricted to the notice's AUTHOR or centre STAFF —
 * server-enforced on the companion backend branch `notices-author-staff`
 * (communitycentrum#45, merged `b24e3b3`;
 * `api4communitycentrum/notice_routes.go`'s `returnNoticeError` answers a
 * denial with `403 {"error":{"code":"forbidden","message":"only the
 * notice's author or centre staff may make this change"}}`). A 403 from one
 * of those two calls is classified as `'forbidden'` here so the UI shows its
 * OWN fixed, LOCALISED denial message rather than the server's — a deliberate
 * decoupling, not a limitation. The server text is now live and observable
 * (`sneat-go` pins `communitycentrum/backend v0.5.0`), and it is still not
 * what this UI should render: it is English-only, while this app ships
 * `en`/`de`/`fr`/`pl` and the copy type-checker refuses an English fallback.
 * The wording is deliberately close but independent.
 * `createNotice`'s 403 stays a plain `'error'` with the server's real
 * message: "any member may create" (the founder's own words), so a 403 there
 * can only be the pre-existing not-a-member/module-disabled refusal
 * (`facade.ErrUnauthorized` via `RequireCentreMember`), which IS safe and
 * meaningful to show verbatim.
 */
function toResult(err: unknown, treatForbiddenAsAuthorOrStaffOnly = false): NoticeWriteResult {
  if (!(err instanceof HttpErrorResponse)) {
    return { kind: 'error', message: errorMessage(err) };
  }
  if (err.status === 404) {
    return hasStructuredErrorBody(err) ? { kind: 'not-found' } : { kind: 'unavailable' };
  }
  if (err.status === 0) {
    return { kind: 'network-error' };
  }
  if (treatForbiddenAsAuthorOrStaffOnly && err.status === 403) {
    return { kind: 'forbidden' };
  }
  return { kind: 'error', message: errorMessage(err) };
}

/**
 * Writes to the REAL `api4communitycentrum` routes (Task 5) over
 * `SneatApiService.post`/`put` — never `patch`, which does not exist on that
 * service (`sneat-libs/libs/api-public/src/lib/sneat-api.service.ts`; see
 * notice_routes.go's own header comment on why the routes are `PUT`).
 * Nothing here is mocked and nothing is ever persisted locally as if saved —
 * a failed write reports one of `'unavailable' | 'not-found' | 'network-error'
 * | 'forbidden' | 'error'` and the caller (the composer/board) must not
 * synthesize an optimistic row (REQ:honest-unavailable-until-mounted, Task 10).
 *
 * The Firestore-read side (`NoticesService`) is wired independently: a
 * failing write here never blocks or blanks the board's list, matching the
 * calendar page's own two-independent-failures precedent.
 */
@Injectable({ providedIn: 'root' })
export class NoticeWriteService {
  private readonly api = inject(SneatApiService);

  /** `POST .../notices` — create. `AuthorID`/`CreatedAt` are server-set; this
   * request carries only Title/Body, matching `CreateNoticeRequest`. ANY
   * member may create (founder decision) — a 403 here can only be the
   * pre-existing not-a-member/module-disabled refusal, so it stays a plain
   * `'error'` carrying the server's real message rather than `'forbidden'`. */
  createNotice(spaceID: string, title: string, body: string): Observable<NoticeWriteResult> {
    return this.api
      .post<INoticeWriteResponse>(`communitycentrum/spaces/${encodeURIComponent(spaceID)}/notices`, {
        title,
        body,
      })
      .pipe(
        map((response): NoticeWriteResult => ({ kind: 'ok', id: response.id })),
        catchError((err: unknown) => of(toResult(err))),
      );
  }

  /**
   * `PUT .../notices/:noticeId` — content AND pin in ONE call
   * (facade4communitycentrum's single-transaction `UpdateNoticeContentAndPin`
   * core: one authorization, one transaction, one `UpdatedAt`, never a
   * partial-failure window). This client always sends all three keys — a
   * full replacement, matching what `PUT` means and what the composer's own
   * form always shows (title, body, pin) — rather than exercising
   * `UpdateNoticeRequest`'s absent-means-unchanged partial-update semantics,
   * which exist for API robustness, not because this UI needs to send a
   * partial body. `pinnedUntil: null` clears the pin.
   *
   * Editing is restricted to the notice's AUTHOR or centre STAFF (founder
   * decision) — a 403 here is classified `'forbidden'`, not `'error'`, so
   * the caller shows its own fixed denial message rather than echoing the
   * server's (see `toResult`'s doc comment).
   */
  updateNoticeContentAndPin(
    spaceID: string,
    noticeID: string,
    title: string,
    body: string,
    pinnedUntil: Date | null,
  ): Observable<NoticeWriteResult> {
    return this.api
      .put<INoticeWriteResponse>(
        `communitycentrum/spaces/${encodeURIComponent(spaceID)}/notices/${encodeURIComponent(noticeID)}`,
        { title, body, pinnedUntil: pinnedUntil ? pinnedUntil.toISOString() : null },
      )
      .pipe(
        map((response): NoticeWriteResult => ({ kind: 'ok', id: response.id })),
        catchError((err: unknown) => of(toResult(err, true))),
      );
  }

  /** `PUT .../notices/:noticeId/status` — publish/archive (archiving keeps
   * the document; it never deletes it — AC:archiving-hides-but-does-not-delete).
   * Archiving/restoring is restricted to the notice's AUTHOR or centre STAFF
   * (founder decision) — a 403 here is classified `'forbidden'`, same
   * reasoning as `updateNoticeContentAndPin`. */
  setNoticeStatus(spaceID: string, noticeID: string, status: NoticeStatus): Observable<NoticeWriteResult> {
    return this.api
      .put<INoticeWriteResponse>(
        `communitycentrum/spaces/${encodeURIComponent(spaceID)}/notices/${encodeURIComponent(noticeID)}/status`,
        { status },
      )
      .pipe(
        map((response): NoticeWriteResult => ({ kind: 'ok', id: response.id })),
        catchError((err: unknown) => of(toResult(err, true))),
      );
  }
}
