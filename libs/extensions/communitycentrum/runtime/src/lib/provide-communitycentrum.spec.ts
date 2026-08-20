import { COMMUNITYCENTRUM_SERVICE } from '@sneat/extension-communitycentrum-contract';
import { CommunitycentrumService } from './services';
import { provideCommunitycentrum } from './provide-communitycentrum';

describe('provideCommunitycentrum', () => {
  it('provides CommunitycentrumService and binds it to COMMUNITYCENTRUM_SERVICE', () => {
    const providers = provideCommunitycentrum();
    expect(providers).toContain(CommunitycentrumService);
    expect(providers).toContainEqual({
      provide: COMMUNITYCENTRUM_SERVICE,
      useExisting: CommunitycentrumService,
    });
  });
});
