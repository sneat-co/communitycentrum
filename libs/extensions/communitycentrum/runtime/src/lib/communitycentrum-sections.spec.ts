import { COMMUNITYCENTRUM_SECTIONS } from './communitycentrum-sections';

describe('COMMUNITYCENTRUM_SECTIONS', () => {
  it('defines the seven community-centre sections', () => {
    expect(COMMUNITYCENTRUM_SECTIONS.map((s) => s.segment)).toEqual([
      'dashboard',
      'calendar',
      'rooms',
      'bookings',
      'contacts',
      'activities',
      'competitions',
    ]);
  });

  it('gives every section a title and an icon', () => {
    for (const section of COMMUNITYCENTRUM_SECTIONS) {
      expect(section.title).toBeTruthy();
      expect(section.icon).toBeTruthy();
    }
  });

  it('uses unique segments', () => {
    const segments = COMMUNITYCENTRUM_SECTIONS.map((s) => s.segment);
    expect(new Set(segments).size).toBe(segments.length);
  });
});
