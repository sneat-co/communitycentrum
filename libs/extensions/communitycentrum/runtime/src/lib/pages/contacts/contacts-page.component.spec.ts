import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { CONTACTUS_SPACE_SERVICE, IContactusSpaceService } from '@sneat/extension-contactus-contract';
import { of, throwError } from 'rxjs';
import {
  fakeActivatedRoute,
  overrideSpaceService,
  spaceBaseTestProviders,
} from '../../testing/space-base-test-providers';
import { ContactsPageComponent } from './contacts-page.component';

describe('ContactsPageComponent', () => {
  function configure(watchContactBriefs: IContactusSpaceService['watchContactBriefs']) {
    const { route } = fakeActivatedRoute({ spaceType: 'company', spaceID: 'space-1' });
    TestBed.configureTestingModule({
      imports: [ContactsPageComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        ...spaceBaseTestProviders(),
        { provide: ActivatedRoute, useValue: route },
        {
          provide: CONTACTUS_SPACE_SERVICE,
          useValue: { watchContactBriefs, watchSpaceModuleRecord: () => of({ id: 'space-1' }) },
        },
      ],
    });
    overrideSpaceService('space-1');
  }

  it('renders the contacts section and names its backing extension', async () => {
    configure(() => of([]));
    const fixture = TestBed.createComponent(ContactsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-content')).toBeTruthy();
    expect(host.textContent).toContain('Contactus');
  });

  it('lists real contact briefs from CONTACTUS_SPACE_SERVICE', async () => {
    configure(() =>
      of([
        { id: 'c1', brief: { type: 'person', title: 'Jo Bloggs' } },
        { id: 'c2', brief: { type: 'person', names: { firstName: 'Ann', lastName: 'Lee' } } },
      ]),
    );
    const fixture = TestBed.createComponent(ContactsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Jo Bloggs');
  });

  it('shows an honest empty state when the centre has no contacts yet', async () => {
    configure(() => of([]));
    const fixture = TestBed.createComponent(ContactsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('No contacts yet');
  });

  it('shows an error message when the Contactus read fails', async () => {
    configure(() => throwError(() => new Error('boom')));
    const fixture = TestBed.createComponent(ContactsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Failed to load contacts');
  });
});
