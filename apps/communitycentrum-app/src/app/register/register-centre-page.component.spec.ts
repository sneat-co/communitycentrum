import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SneatApiService } from '@sneat/api';
import { of, throwError } from 'rxjs';
import { RegisterCentrePageComponent } from './register-centre-page.component';

interface IPostCall {
  readonly endpoint: string;
  readonly body: Record<string, unknown>;
}

function setup(options?: {
  registerResponse?: unknown;
  registerFails?: boolean;
  manageable?: unknown;
  manageableFails?: boolean;
}) {
  const calls: IPostCall[] = [];
  const api = {
    post: (endpoint: string, body: Record<string, unknown>) => {
      calls.push({ endpoint, body });
      if (endpoint === 'spaces/list_manageable') {
        return options?.manageableFails
          ? throwError(() => new Error('nope'))
          : of(options?.manageable ?? { spaces: [] });
      }
      return options?.registerFails
        ? throwError(() => new Error('Slug already taken'))
        : of(options?.registerResponse ?? { spaceID: 'sp1', modules: ['communitycentrum'] });
    },
  };

  TestBed.configureTestingModule({
    imports: [RegisterCentrePageComponent],
    providers: [
      // Stub the destinations this page navigates to, so a successful
      // registration's real navigation resolves instead of raising NG04002.
      provideRouter([
        { path: 'space/:spaceType/:spaceID/dashboard', children: [] },
        { path: '**', children: [] },
      ]),
      { provide: SneatApiService, useValue: api },
    ],
  });

  const fixture = TestBed.createComponent(RegisterCentrePageComponent);
  fixture.detectChanges();
  return { fixture, calls, router: TestBed.inject(Router) };
}

describe('RegisterCentrePageComponent', () => {
  it('offers the centres the operator already manages', () => {
    const { fixture } = setup({
      manageable: {
        spaces: [{ spaceID: 'sp9', title: "St Mary's Village Hall", spaceType: 'company' }],
      },
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain("St Mary's Village Hall");
  });

  it('still lets you register when the existing-centres lookup fails', () => {
    // Listing is a convenience, not a precondition — a failure there must not
    // block an operator from registering their first centre.
    const { fixture } = setup({ manageableFails: true });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-button')).toBeTruthy();
  });

  it('registers with the extension id and no space type', () => {
    const { fixture, calls } = setup();
    const component = fixture.componentInstance as unknown as {
      title: string;
      slug: string;
      countryID: string;
      register(): void;
    };
    component.title = "St Mary's Village Hall";
    component.slug = 'st-marys-village-hall';
    component.countryID = 'ie';
    component.register();

    const register = calls.find((c) => c.endpoint === 'spaces/register_space');
    expect(register).toBeTruthy();
    expect(register?.body['extensionID']).toBe('communitycentrum');
    expect(register?.body['title']).toBe("St Mary's Village Hall");
    // Country is normalised for the API's ISO expectation.
    expect(register?.body['countryID']).toBe('IE');
    // The client must never name a space type: the server takes it from the
    // extension's registration profile.
    expect(register?.body['type']).toBeUndefined();
    // Idempotency key is present, so a resubmit replays rather than creating
    // a second centre.
    expect(register?.body['requestID']).toMatch(/^cc-centre-/);
  });

  it('resends the same requestID on a retry', () => {
    const { fixture, calls } = setup({ registerFails: true });
    const component = fixture.componentInstance as unknown as {
      title: string;
      register(): void;
    };
    component.title = 'Centre';
    component.register();
    component.register();

    const ids = calls
      .filter((c) => c.endpoint === 'spaces/register_space')
      .map((c) => c.body['requestID']);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
  });

  it('surfaces a failed registration instead of navigating', () => {
    const { fixture, router } = setup({ registerFails: true });
    const navigate = vi.spyOn(router, 'navigate');
    const component = fixture.componentInstance as unknown as {
      title: string;
      register(): void;
    };
    component.title = 'Centre';
    component.register();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Slug already taken');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('navigates to the new centre after registering', () => {
    const { fixture, router } = setup({
      registerResponse: { spaceID: 'sp42', modules: ['communitycentrum'], publicSlug: 'x' },
    });
    const navigate = vi.spyOn(router, 'navigate');
    const component = fixture.componentInstance as unknown as {
      title: string;
      register(): void;
    };
    component.title = 'Centre';
    component.register();

    expect(navigate).toHaveBeenCalledWith(
      ['space', 'company', 'sp42', 'dashboard'],
      { replaceUrl: true },
    );
  });
});
