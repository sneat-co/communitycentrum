import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { BookingsPageComponent } from './bookings-page.component';

describe('BookingsPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [BookingsPageComponent],
      providers: [provideIonicAngular(), provideRouter([])],
    }),
  );

  it('renders the bookings roadmap placeholder', () => {
    const fixture = TestBed.createComponent(BookingsPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Coming soon');
    expect(host.textContent).toContain('Bookius');
  });
});
