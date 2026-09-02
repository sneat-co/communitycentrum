import { TestBed } from '@angular/core/testing';
import { Firestore } from 'firebase/firestore';
import { Timestamp } from 'firebase/firestore';
import { SneatApiService } from '@sneat/api';
import { of } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { NOTICE_FIELD_STATUS, NOTICE_STATUS_ARCHIVED, NOTICE_STATUS_PUBLISHED } from './notice';
import { NoticesService } from './notices.service';

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  // Object.assign, not `{ ...actual }`: the real module's ESM namespace
  // object is not always safely spreadable through this repo's transform
  // pipeline (observed: "__spreadValues is not a function").
  return Object.assign({}, actual, { collection: vi.fn().mockReturnValue({}) });
});

describe('NoticesService', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [
        NoticesService,
        { provide: Firestore, useValue: { type: 'Firestore', toJSON: () => ({}) } },
        { provide: SneatApiService, useValue: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } },
      ],
    }),
  );

  it('is created', () => {
    expect(TestBed.inject(NoticesService)).toBeTruthy();
  });

  // Task 8 acceptance: the composed Firestore query carries EXACTLY one
  // filter (on the shared NOTICE_FIELD_STATUS constant) and ZERO orderBy
  // constraints — asserted on the constructed query args, not by inspection.
  // This is the regression guard for REQ:list-query-strategy /
  // ac:notice-list-is-fetch-and-sort-not-a-compound-query.
  describe('watchPublishedNotices', () => {
    it('queries with exactly one equality filter on NOTICE_FIELD_STATUS == published and no orderBy', async () => {
      const service = TestBed.inject(NoticesService);
      vi.spyOn(service, 'watchModuleSpaceItems').mockReturnValue(of([]));

      await firstValueFrom(service.watchPublishedNotices('space-1'));

      expect(service.watchModuleSpaceItems).toHaveBeenCalledTimes(1);
      const [spaceIDArg, queryArgs] = (service.watchModuleSpaceItems as ReturnType<typeof vi.fn>).mock
        .calls[0] as [string, { filter: unknown[]; orderBy?: unknown }];
      expect(spaceIDArg).toBe('space-1');
      expect(queryArgs.filter).toEqual([{ field: NOTICE_FIELD_STATUS, operator: '==', value: NOTICE_STATUS_PUBLISHED }]);
      expect(queryArgs.orderBy).toBeUndefined();
      expect(Object.keys(queryArgs).includes('orderBy')).toBe(false);
    });

    it('flattens id + dbo into a single INoticeListItem per notice', async () => {
      const service = TestBed.inject(NoticesService);
      const createdAt = Timestamp.fromDate(new Date('2026-09-01T00:00:00Z'));
      vi.spyOn(service, 'watchModuleSpaceItems').mockReturnValue(
        of([
          {
            id: 'n1',
            brief: { title: 'Hall closed Friday', body: '', authorID: 'u1', createdAt, status: 'published' },
            dbo: { title: 'Hall closed Friday', body: '', authorID: 'u1', createdAt, status: 'published' },
          },
        ]),
      );

      const result = await firstValueFrom(service.watchPublishedNotices('space-1'));

      expect(result).toEqual([
        { id: 'n1', title: 'Hall closed Friday', body: '', authorID: 'u1', createdAt, status: 'published' },
      ]);
    });
  });

  describe('watchArchivedNotices', () => {
    it('queries with exactly one equality filter on NOTICE_FIELD_STATUS == archived and no orderBy', async () => {
      const service = TestBed.inject(NoticesService);
      vi.spyOn(service, 'watchModuleSpaceItems').mockReturnValue(of([]));

      await firstValueFrom(service.watchArchivedNotices('space-1'));

      const [, queryArgs] = (service.watchModuleSpaceItems as ReturnType<typeof vi.fn>).mock.calls[0] as [
        string,
        { filter: unknown[]; orderBy?: unknown },
      ];
      expect(queryArgs.filter).toEqual([{ field: NOTICE_FIELD_STATUS, operator: '==', value: NOTICE_STATUS_ARCHIVED }]);
      expect(queryArgs.orderBy).toBeUndefined();
    });
  });
});
