import { ICommunitycentrumSection } from '@sneat/extension-communitycentrum-contract';

// Single source of truth for the NoticeBoard.cc community-centre navigation.
// Both the space side-menu and the dashboard render from this list, and the
// route table (communitycentrum-routing.ts) mounts one page per segment, so the
// three stay in lock-step.
//
// `title` is now only an English FALLBACK: the menu and dashboard render the
// localised label via CommunitycentrumLanguageService.navLabel(segment), keyed
// on `segment` (which matches the Copy `nav` keys). `segment` + `icon` remain the
// structural data.
export const COMMUNITYCENTRUM_SECTIONS: readonly ICommunitycentrumSection[] = [
  { segment: 'dashboard', title: 'Dashboard', icon: 'home' },
  { segment: 'calendar', title: 'Calendar', icon: 'calendar' },
  { segment: 'rooms', title: 'Rooms', icon: 'albums' },
  { segment: 'bookings', title: 'Bookings', icon: 'checkmark-done' },
  { segment: 'contacts', title: 'Contacts', icon: 'people' },
  { segment: 'activities', title: 'Activities', icon: 'flash' },
  { segment: 'competitions', title: 'Competitions', icon: 'trophy' },
];
