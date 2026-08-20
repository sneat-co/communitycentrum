import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { CompetitionsPageComponent } from './competitions-page.component';

describe('CompetitionsPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [CompetitionsPageComponent],
      providers: [provideIonicAngular(), provideRouter([])],
    }),
  );

  it('renders the competitions roadmap placeholder', () => {
    const fixture = TestBed.createComponent(CompetitionsPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Coming soon');
    expect(host.textContent).toContain('Competios');
  });
});
