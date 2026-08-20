import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { CalendarPageComponent } from './calendar-page.component';

describe('CalendarPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [CalendarPageComponent],
      providers: [provideIonicAngular(), provideRouter([])],
    }),
  );

  it('renders the calendar section and names its backing extension', () => {
    const fixture = TestBed.createComponent(CalendarPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Calendarius');
  });
});
