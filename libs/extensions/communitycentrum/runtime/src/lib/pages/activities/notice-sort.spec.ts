import { Timestamp } from 'firebase/firestore';
import type { INoticeDbo, INoticeListItem } from '../../services/notice';
import { sortNotices } from './notice-sort';

function notice(
  id: string,
  overrides: Omit<Partial<INoticeDbo>, 'createdAt' | 'pinnedUntil'> & { createdAt: Date; pinnedUntil?: Date },
): INoticeListItem {
  return {
    id,
    title: `Notice ${id}`,
    body: '',
    authorID: 'u1',
    status: 'published',
    ...overrides,
    createdAt: Timestamp.fromDate(overrides.createdAt),
    pinnedUntil: overrides.pinnedUntil ? Timestamp.fromDate(overrides.pinnedUntil) : undefined,
  };
}

describe('sortNotices', () => {
  const now = new Date('2026-09-02T12:00:00Z');

  it('sorts newest first when nothing is pinned', () => {
    const oldest = notice('a', { createdAt: new Date('2026-09-01T00:00:00Z') });
    const newest = notice('b', { createdAt: new Date('2026-09-02T00:00:00Z') });
    const middle = notice('c', { createdAt: new Date('2026-09-01T12:00:00Z') });

    expect(sortNotices([oldest, newest, middle], now).map((n) => n.id)).toEqual(['b', 'c', 'a']);
  });

  it('a notice pinned one hour into the future sorts first, ahead of a newer unpinned notice', () => {
    const pinned = notice('pinned', {
      createdAt: new Date('2026-09-01T00:00:00Z'),
      pinnedUntil: new Date('2026-09-02T13:00:00Z'), // 1h ahead of `now`
    });
    const newerUnpinned = notice('newer', { createdAt: new Date('2026-09-02T11:00:00Z') });

    expect(sortNotices([newerUnpinned, pinned], now).map((n) => n.id)).toEqual(['pinned', 'newer']);
  });

  it('the SAME input, evaluated with a `now` past the pin instant, sorts the notice back into plain reverse-chronological position — no write involved', () => {
    const pinned = notice('pinned', {
      createdAt: new Date('2026-09-01T00:00:00Z'),
      pinnedUntil: new Date('2026-09-02T13:00:00Z'),
    });
    const newerUnpinned = notice('newer', { createdAt: new Date('2026-09-02T11:00:00Z') });
    const nowAfterPinElapses = new Date('2026-09-02T14:00:00Z'); // 1h AFTER the pin

    expect(sortNotices([newerUnpinned, pinned], nowAfterPinElapses).map((n) => n.id)).toEqual([
      'newer',
      'pinned',
    ]);
  });

  it('breaks a same-second createdAt tie deterministically by id', () => {
    const sameInstant = new Date('2026-09-02T10:00:00Z');
    const b = notice('b', { createdAt: sameInstant });
    const a = notice('a', { createdAt: sameInstant });

    expect(sortNotices([b, a], now).map((n) => n.id)).toEqual(['a', 'b']);
    // Order-independent of input order — re-run reversed and expect the same result.
    expect(sortNotices([a, b], now).map((n) => n.id)).toEqual(['a', 'b']);
  });

  it('does not mutate the input array', () => {
    const list = [
      notice('a', { createdAt: new Date('2026-09-01T00:00:00Z') }),
      notice('b', { createdAt: new Date('2026-09-02T00:00:00Z') }),
    ];
    const original = [...list];
    sortNotices(list, now);
    expect(list).toEqual(original);
  });
});
