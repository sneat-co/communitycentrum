import { communitycentrumRoutes } from './communitycentrum-routing';

describe('communitycentrumRoutes', () => {
  it('exposes the lists overview route', () => {
    expect(communitycentrumRoutes.some((r) => r.path === 'lists')).toBe(true);
  });

  it('exposes the list detail route with listType + listID params', () => {
    expect(
      communitycentrumRoutes.some((r) => r.path === 'list/:listType/:listID'),
    ).toBe(true);
  });

  it('lazy-loads every route via loadComponent', () => {
    for (const route of communitycentrumRoutes) {
      expect(typeof route.loadComponent).toBe('function');
    }
  });
});
