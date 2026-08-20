import { NgModule } from '@angular/core';
import {
  ICommunitycentrumAppStateService,
  CommunitycentrumAppStateService,
} from './communitycentrum-app-state.service';

// Provides the template UI-state service. The concrete ListService is no longer
// provided here — it is bound to the COMMUNITYCENTRUM_SERVICE contract token by
// provideCommunitycentrum() at app bootstrap (the app is the composition root).
@NgModule({
  providers: [
    {
      provide: ICommunitycentrumAppStateService,
      useClass: CommunitycentrumAppStateService,
    },
  ],
})
export class CommunitycentrumCoreServicesModule {}
