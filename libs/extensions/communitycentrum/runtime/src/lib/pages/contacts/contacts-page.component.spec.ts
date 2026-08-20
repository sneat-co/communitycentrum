import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { ContactsPageComponent } from './contacts-page.component';

describe('ContactsPageComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [ContactsPageComponent],
      providers: [provideIonicAngular(), provideRouter([])],
    }),
  );

  it('renders the contacts section and names its backing extension', () => {
    const fixture = TestBed.createComponent(ContactsPageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Contactus');
  });
});
