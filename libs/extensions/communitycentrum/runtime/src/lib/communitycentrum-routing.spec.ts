import { communitycentrumRoutes } from './communitycentrum-routing';
import { COMMUNITYCENTRUM_SECTIONS } from './communitycentrum-sections';

describe('communitycentrumRoutes', () => {
  it('exposes one route per navigation section', () => {
    for (const section of COMMUNITYCENTRUM_SECTIONS) {
      expect(communitycentrumRoutes.some((r) => r.path === section.segment)).toBe(
        true,
      );
    }
  });

  it('exposes the room detail route with a roomID param', () => {
    expect(communitycentrumRoutes.some((r) => r.path === 'rooms/:roomID')).toBe(
      true,
    );
  });

  it('lazy-loads every route via loadComponent', () => {
    for (const route of communitycentrumRoutes) {
      expect(typeof route.loadComponent).toBe('function');
    }
  });

  it('gives every route a title', () => {
    for (const route of communitycentrumRoutes) {
      expect(route.data?.['title']).toBeTruthy();
    }
  });
});
