import { COMMUNITYCENTRUM_SERVICE } from '@sneat/extension-communitycentrum-contract';
import { ListService } from './services';
import { provideCommunitycentrum } from './provide-communitycentrum';

describe('provideCommunitycentrum', () => {
  it('provides ListService and binds it to COMMUNITYCENTRUM_SERVICE', () => {
    const providers = provideCommunitycentrum();
    expect(providers).toContain(ListService);
    expect(providers).toContainEqual({
      provide: COMMUNITYCENTRUM_SERVICE,
      useExisting: ListService,
    });
  });
});
