import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { provideCommunitycentrum } from '../../provide-communitycentrum';
import { DashboardPageComponent } from './dashboard-page.component';

// Rendered through the router (at a real space route) so the relative "../<section>"
// links resolve against a proper ActivatedRoute.
describe('DashboardPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([
          {
            path: 'space/:spaceType/:spaceID',
            children: [
              { path: 'dashboard', component: DashboardPageComponent },
            ],
          },
        ]),
        ...provideCommunitycentrum(),
      ],
    }),
  );

  it('renders the dashboard with links to the six other sections', async () => {
    const harness = await RouterTestingHarness.create(
      '/space/community-center/s1/dashboard',
    );
    const host = harness.routeNativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('NoticeBoard.cc');
    // One link per section except the dashboard itself.
    expect(host.querySelectorAll('ion-list ion-item').length).toBe(6);
  });
});
