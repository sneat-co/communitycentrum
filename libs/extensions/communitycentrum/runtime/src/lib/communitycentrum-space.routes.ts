import { Route } from '@angular/router';
import { SpaceComponentBaseParams } from '@sneat/space-components';
import { CommunitycentrumSpaceMenuComponent } from './space-menu/communitycentrum-space-menu.component';
import { communitycentrumRoutes } from './communitycentrum-routing';

export const communitycentrumSpaceRoutes: Route[] = [
  {
    path: '',
    providers: [SpaceComponentBaseParams],
    children: [
      {
        path: '',
        component: CommunitycentrumSpaceMenuComponent,
        outlet: 'menu',
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      ...communitycentrumRoutes,
    ],
  },
];
