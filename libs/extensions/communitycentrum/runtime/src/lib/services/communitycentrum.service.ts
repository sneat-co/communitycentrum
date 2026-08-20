import { Injectable } from '@angular/core';
import {
  ICommunitycentrumSection,
  ICommunitycentrumService,
} from '@sneat/extension-communitycentrum-contract';
import { COMMUNITYCENTRUM_SECTIONS } from '../communitycentrum-sections';

// Concrete, always-on implementation of the communitycentrum contract. It is
// deliberately thin: NoticeBoard.cc composes existing Sneat extensions rather
// than owning domain logic, so for now the service only advertises the
// extension id and the community-centre navigation sections. The dashboard page
// consumes sections() to link out to the other sections.
@Injectable()
export class CommunitycentrumService implements ICommunitycentrumService {
  readonly extensionID = 'communitycentrum' as const;

  sections(): readonly ICommunitycentrumSection[] {
    return COMMUNITYCENTRUM_SECTIONS;
  }
}
