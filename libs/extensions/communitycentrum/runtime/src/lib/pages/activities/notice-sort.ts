import type { INoticeListItem } from '../../services/notice';

// Pure, framework-free ordering for the notice board — no Firestore/Angular
// here, following the calendar-grouping.ts / calendar-singles.ts precedent,
// so the pin-elapses behaviour is provable without a live clock or a
// component. This is the "sort" half of "fetch-and-sort, not a compound
// query" (Task 8, REQ:list-query-strategy): the Firestore query itself
// carries no orderBy (notices.service.ts), and ALL ordering happens here, in
// memory, after the fetch.

/** Whether a notice's pin is still active at `now` — a `pinnedUntil` that has
 * already elapsed sorts as an ordinary (unpinned) notice, with no write. */
function isPinnedAt(notice: INoticeListItem, now: Date): boolean {
  return !!notice.pinnedUntil && notice.pinnedUntil.toMillis() > now.getTime();
}

/**
 * Orders notices pinned-first (while `pinnedUntil` is still in the future at
 * `now`), then newest-first by `createdAt` within each group. `now` is a
 * parameter, not `Date.now()`, so a pin elapsing is provable as a pure
 * before/after comparison rather than a timing-dependent test. Ties on
 * `createdAt` (same second) fall back to `id` for a deterministic order.
 */
export function sortNotices(
  notices: readonly INoticeListItem[],
  now: Date,
): readonly INoticeListItem[] {
  return [...notices].sort((a, b) => {
    const pinnedDiff = Number(isPinnedAt(b, now)) - Number(isPinnedAt(a, now));
    if (pinnedDiff !== 0) {
      return pinnedDiff;
    }
    const createdDiff = b.createdAt.toMillis() - a.createdAt.toMillis();
    if (createdDiff !== 0) {
      return createdDiff;
    }
    return a.id.localeCompare(b.id);
  });
}
