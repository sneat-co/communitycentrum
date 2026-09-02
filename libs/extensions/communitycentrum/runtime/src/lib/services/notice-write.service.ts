import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import { Observable, catchError, map, of } from 'rxjs';
import { NoticeStatus } from './notice';

/**
 * A write attempt's outcome. Never thrown as an exception the caller must
 * catch — a plain discriminated result, because "the write route is not
 * mounted yet" is an ordinary, EXPECTED outcome during the window this
 * Feature ships in (spec/plans/notices-v1.md's release-chain table), not an
 * exceptional one.
 */
export type NoticeWriteResult =
  | { readonly kind: 'ok'; readonly id: string }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'error'; readonly message: string };

interface INoticeWriteResponse {
  readonly id: string;
}

/**
 * The write route is not reachable yet — Task 6's checkpoint (the
 * `communitycentrum/backend` pin bump + `sneat-go` deploy) has not landed.
 * `docs/defects/sneat-go-notfound-cors.md` records exactly what a browser
 * sees for an unregistered sneat-go route TODAY: the CORS preflight itself
 * fails against the unset `router.NotFound` handler, so `fetch()` rejects
 * with an opaque, network-error-shaped `TypeError` — Angular's HttpClient
 * surfaces that as an `HttpErrorResponse` with `status === 0`,
 * INDISTINGUISHABLE from a real network/CORS failure. Once sneat-go PR #1037
 * lands (independent of this repo, not this PR's to merge), the same
 * situation instead answers a CORS-safe 404. Both are "unavailable" from this
 * client's point of view — neither is evidence of a cause this UI can name,
 * which is exactly why the message it shows never guesses one
 * (REQ:honest-unavailable-until-mounted).
 */
function isRouteUnavailable(err: unknown): boolean {
  return err instanceof HttpErrorResponse && (err.status === 0 || err.status === 404);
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
 * and changing status are restricted to the notice's AUTHOR or centre STAFF
 * (server-enforced on a companion backend branch, `notices-author-staff`,
 * not yet merged at the time this client ships). A 403 from one of those two
 * calls is classified as `'forbidden'` so the UI shows its OWN fixed,
 * honest denial message rather than echoing whatever text that not-yet-landed
 * backend branch happens to return — this client cannot read code that isn't
 * merged. `createNotice`'s 403 stays a plain `'error'` with the server's real
 * message: "any member may create" (the founder's own words), so a 403 there
 * can only be the pre-existing not-a-member/module-disabled refusal
 * (`facade.ErrUnauthorized` via `RequireCentreMember`), which IS safe and
 * meaningful to show verbatim.
 */
function toResult(err: unknown, treatForbiddenAsAuthorOrStaffOnly = false): NoticeWriteResult {
  if (isRouteUnavailable(err)) {
    return { kind: 'unavailable' };
  }
  if (treatForbiddenAsAuthorOrStaffOnly && err instanceof HttpErrorResponse && err.status === 403) {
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
 * a failed write reports `'unavailable'` or `'error'` and the caller (the
 * composer/board) must not synthesize an optimistic row
 * (REQ:honest-unavailable-until-mounted, Task 10).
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
