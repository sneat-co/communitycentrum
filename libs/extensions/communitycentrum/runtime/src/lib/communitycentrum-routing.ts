import { Route } from '@angular/router';

// The community-centre section routes, mounted under
// /space/:spaceType/:spaceID/ by communitycentrumSpaceRoutes. One lazy route per
// navigation section (see communitycentrum-sections.ts), plus the room detail
// route. Every page is a standalone component, loaded via loadComponent.
export const communitycentrumRoutes: Route[] = [
  {
    path: 'dashboard',
    data: { title: 'Dashboard' },
    loadComponent: () =>
      import('./pages/dashboard/dashboard-page.component').then(
        (m) => m.DashboardPageComponent,
      ),
  },
  {
    path: 'calendar',
    data: { title: 'Calendar' },
    loadComponent: () =>
      import('./pages/calendar/calendar-page.component').then(
        (m) => m.CalendarPageComponent,
      ),
  },
  {
    path: 'rooms',
    data: { title: 'Rooms' },
    loadComponent: () =>
      import('./pages/rooms/rooms-page.component').then(
        (m) => m.RoomsPageComponent,
      ),
  },
  {
    path: 'rooms/:roomID',
    data: { title: 'Room' },
    loadComponent: () =>
      import('./pages/rooms/room/room-page.component').then(
        (m) => m.RoomPageComponent,
      ),
  },
  {
    path: 'bookings',
    data: { title: 'Bookings' },
    loadComponent: () =>
      import('./pages/bookings/bookings-page.component').then(
        (m) => m.BookingsPageComponent,
      ),
  },
  {
    path: 'contacts',
    data: { title: 'Contacts' },
    loadComponent: () =>
      import('./pages/contacts/contacts-page.component').then(
        (m) => m.ContactsPageComponent,
      ),
  },
  {
    path: 'activities',
    data: { title: 'Activities' },
    loadComponent: () =>
      import('./pages/activities/activities-page.component').then(
        (m) => m.ActivitiesPageComponent,
      ),
  },
  {
    path: 'competitions',
    data: { title: 'Competitions' },
    loadComponent: () =>
      import('./pages/competitions/competitions-page.component').then(
        (m) => m.CompetitionsPageComponent,
      ),
  },
];
