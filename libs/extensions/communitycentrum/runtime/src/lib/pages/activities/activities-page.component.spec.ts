import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { ActivitiesPageComponent } from './activities-page.component';

describe('ActivitiesPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [ActivitiesPageComponent],
      providers: [provideIonicAngular(), provideRouter([])],
    }),
  );

  it('renders the activities roadmap placeholder', () => {
    const fixture = TestBed.createComponent(ActivitiesPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Coming soon');
    expect(host.textContent).toContain('ToGethered');
  });
});
