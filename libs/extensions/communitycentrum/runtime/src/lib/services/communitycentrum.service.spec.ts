import { CommunitycentrumService } from './communitycentrum.service';
import { COMMUNITYCENTRUM_SECTIONS } from '../communitycentrum-sections';

describe('CommunitycentrumService', () => {
  const service = new CommunitycentrumService();

  it('reports the extension id', () => {
    expect(service.extensionID).toBe('communitycentrum');
  });

  it('exposes the community-centre sections', () => {
    expect(service.sections()).toEqual(COMMUNITYCENTRUM_SECTIONS);
  });
});
