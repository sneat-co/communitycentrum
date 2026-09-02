import { Injectable, Injector, inject } from '@angular/core';
import { Firestore as AngularFirestore } from 'firebase/firestore';
import { SneatApiService } from '@sneat/api';
import { ModuleSpaceItemService } from '@sneat/space-services';
import { Observable, map } from 'rxjs';
import { INoticeDbo, INoticeListItem, NOTICE_FIELD_STATUS, NOTICE_STATUS_ARCHIVED, NOTICE_STATUS_PUBLISHED } from './notice';

/**
 * Reads a centre's notices straight off Firestore — `ModuleSpaceItemService`,
 * the same platform primitive `EventiusEventService`/`ContactService` use
 * (`eventius/frontend/.../eventius-event.service.ts`,
 * `contactus/frontend/.../contact-service.ts`), which builds exactly the
 * `spaces/{spaceID}/ext/communitycentrum/notices` subcollection path
 * (`space-item.service.ts:208-225`) and is member-gated by the shared
 * recursive `spaces/{space}/{document=**}` rule — no new rule, no new read
 * endpoint (REQ:client-read-no-endpoint).
 *
 * Q1/Q2 in the plan's Firestore table: each watch method passes EXACTLY ONE
 * equality filter (on the shared `NOTICE_FIELD_STATUS` constant, never a
 * retyped `'status'` literal) and NO `orderBy` — `IQueryArgs` accepts one,
 * this call site must not use it (Task 7 preflight: a lone equality clause is
 * served by Firestore's automatic single-field index, so no composite index
 * is declared or needed). All pin-first/reverse-chronological ordering
 * happens afterwards, in memory, via `sortNotices()` (notice-sort.ts) —
 * mirroring `eventius/backend/eventius/store_dalgo.go`'s own
 * fetch-then-`sort.Slice` precedent on the Go side.
 */
@Injectable({ providedIn: 'root' })
export class NoticesService extends ModuleSpaceItemService<INoticeDbo, INoticeDbo> {
  constructor() {
    const afs = inject(AngularFirestore);
    const sneatApiService = inject(SneatApiService);
    const injector = inject(Injector);
    // moduleID 'communitycentrum' == backend/const4communitycentrum.ExtensionID;
    // collectionName 'notices' == the subcollection Task 2's
    // dal4communitycentrum store writes to.
    super(injector, 'communitycentrum', 'notices', afs, sneatApiService);
  }

  /** The board's default render: notices with `status == 'published'` — the
   * client half of AC:archiving-hides-but-does-not-delete (the server keeps
   * the archived document; this filter is what makes it disappear from the
   * default list). */
  watchPublishedNotices(spaceID: string): Observable<INoticeListItem[]> {
    return this.watchNoticesByStatus(spaceID, NOTICE_STATUS_PUBLISHED);
  }

  /** The archived list — same query shape, different filter value (Q2). Used
   * by a "restore an archived notice" surface. */
  watchArchivedNotices(spaceID: string): Observable<INoticeListItem[]> {
    return this.watchNoticesByStatus(spaceID, NOTICE_STATUS_ARCHIVED);
  }

  private watchNoticesByStatus(spaceID: string, status: string): Observable<INoticeListItem[]> {
    return this.watchModuleSpaceItems<INoticeDbo>(spaceID, {
      filter: [{ field: NOTICE_FIELD_STATUS, operator: '==', value: status }],
    }).pipe(map((items) => items.map((item): INoticeListItem => ({ id: item.id, ...item.dbo }))));
  }
}
