/**
 * English copy — the base locale. This is the current, hand-written NoticeBoard.cc
 * wording; the other locales are translated against it.
 *
 * The Copy contract makes a MISSING string a type error, but it cannot tell you a
 * translation has gone STALE. If you change a claim here, change it in pl/fr/de too.
 */
import type { Copy } from './types';

export const en: Copy = {
  common: {
    back: 'Back',
    capacity: 'Capacity',
    availability: 'Availability',
    today: 'Today',
    loading: 'Loading…',
    language: 'Language',
    space: 'Space',
    upToPeople: 'Up to {n} people',
    localeDatesNote: 'Dates and times are shown in your chosen language.',
  },

  nav: {
    dashboard: 'Dashboard',
    calendar: 'Calendar',
    rooms: 'Rooms',
    bookings: 'Bookings',
    contacts: 'Contacts',
    activities: 'Activities',
    competitions: 'Competitions',
  },

  rooms: {
    'main-hall': 'Main Hall',
    'sports-hall': 'Sports Hall',
    'meeting-room': 'Meeting Room',
    classroom: 'Classroom',
    kitchen: 'Kitchen',
    studio: 'Studio',
  },

  pages: {
    dashboard: {
      title: 'Dashboard',
      cardTitle: 'Your community centre',
      subtitle: 'NoticeBoard.cc',
      lead: 'Run your community centre in one place — calendar, rooms, bookings, people and community activities. Jump into a section below.',
    },

    calendar: {
      title: 'Calendar',
      cardTitle: 'Centre calendar',
      subtitle: 'Backed by Calendarius',
      lead: 'The community-centre schedule — classes, events and recurring happenings — using the Calendarius recurrence engine.',
      note: 'Creating and editing happenings is not available here yet — there is no happening form in NoticeBoard.cc. Dates and times are shown in your chosen language.',
      upcomingHeading: 'Upcoming',
      upcomingEmpty: 'No upcoming happenings.',
      recurringHeading: 'Weekly schedule',
      recurringEmpty: 'No recurring schedule yet.',
      error: 'Failed to load the calendar.',
    },

    rooms: {
      title: 'Rooms',
      cardTitle: 'Centre rooms',
      subtitle: 'Backed by Assetus',
      leadBefore: "The centre's bookable spaces, modelled as Assetus ",
      leadAfter: ' assets. Select a room to see its details.',
      note: 'Rooms are read here, not created — adding and editing rooms ships with the venue-asset work.',
      empty: 'No rooms registered yet.',
      emptyNote: 'Room setup ships with the venue-asset work — there is no provisioning button here yet.',
      error: 'Failed to load rooms.',
    },

    room: {
      fallbackTitle: 'Room',
      subtitle: 'Backed by Assetus',
      mappingLabel: 'Assetus mapping',
      note: 'Facilities, availability and bookings are scaffolded — they ship with the venue-asset and booking work.',
      notFound: 'Room not found.',
      error: 'Failed to load this room.',
    },

    bookings: {
      title: 'Bookings',
      cardTitle: 'Room bookings',
      subtitle: 'Planned: Bookius',
      lead: 'Let members reserve rooms and resources for a time slot.',
      note: 'The Bookius data model exists, but its backend endpoints are still stubs — bookings are not yet created. Tracked as a known gap. Slot times will be shown in your chosen language.',
      comingSoon: 'Coming soon',
    },

    contacts: {
      title: 'Contacts',
      cardTitle: 'People & organisations',
      subtitle: 'Backed by Contactus',
      lead: 'Members, staff, instructors and partner organisations of the centre — using the production Contactus extension.',
      note: 'Contactus roles are group-scoped (member / customer). A dedicated instructor / organisation partition would need customisation and is tracked as a known gap.',
      empty: 'No contacts yet.',
      error: 'Failed to load contacts.',
    },

    activities: {
      title: 'Activities',
      cardTitle: 'Community activities',
      subtitle: 'Planned: ToGethered',
      lead: 'Weekly timetable and regular groups.',
      note: "Backed by ToGethered's regularActivities and regularOccurrences model for the weekly timetable. ToGethered's regularNotices is a per-member notification-sent marker, not notice content — a real community notice board needs its own NoticeBoard-owned model, which is planned separately. The ToGethered UI is an early scaffold, so this section is a roadmap placeholder. Tracked as a known gap.",
      comingSoon: 'Coming soon',
      notices: {
        heading: 'Notice board',
        empty: 'No notices yet.',
        error: 'Failed to load notices.',
        pinnedBadge: 'Pinned',
        statusPublished: 'Published',
        statusArchived: 'Archived',
        postAction: 'Post a notice',
        signInToPost: 'Sign in to post a notice',
        editAction: 'Edit',
        archiveAction: 'Archive',
        restoreAction: 'Restore',
        cancelAction: 'Cancel',
        saveAction: 'Save',
        titleLabel: 'Title',
        bodyLabel: 'Body',
        pinToggleLabel: 'Pin this notice',
        pinUntilLabel: 'Pinned until',
        titleTooLong: 'Title must be at most {limit} characters.',
        bodyTooLong: 'Body must be at most {limit} characters.',
        titleRequired: 'Title is required.',
        writeUnavailable: "Notices aren't available for posting or editing at this centre yet.",
        forbidden: "Only the notice's author or centre staff can change it.",
        notFound: 'This notice no longer exists.',
        writeNetworkError: "Couldn't reach the server. Please try again.",
      },
    },

    competitions: {
      title: 'Competitions',
      cardTitle: 'Local competitions',
      subtitle: 'Planned: Competios',
      lead: 'Run and follow local competitions and tournaments at the centre.',
      note: 'Competios has a working UI, but it is a standalone app that is not yet a composable Sneat extension. This section is a roadmap placeholder until that library extraction lands. Tracked as a known gap.',
      comingSoon: 'Coming soon',
    },
  },
};
