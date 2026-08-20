import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { RoomsPageComponent } from './rooms-page.component';

describe('RoomsPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [RoomsPageComponent],
      providers: [provideIonicAngular(), provideRouter([])],
    }),
  );

  it('lists the six seed rooms', () => {
    const fixture = TestBed.createComponent(RoomsPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('ion-list ion-item').length).toBe(6);
    expect(host.textContent).toContain('Main Hall');
    expect(host.textContent).toContain('Assetus');
  });
});
