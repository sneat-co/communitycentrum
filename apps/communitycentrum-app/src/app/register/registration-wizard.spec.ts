import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { SneatApiService } from '@sneat/api';
import { SneatAuthStateService } from '@sneat/auth-core';
import { ErrorLogger } from '@sneat/core';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { RegisterStartPageComponent } from './register-start-page.component';
import { RegisterSignInPageComponent } from './register-sign-in-page.component';
import {
  clearRegistrationDraft,
  loadRegistrationDraft,
  saveRegistrationDraft,
} from './registration-draft.service';

vi.mock(import('firebase/auth'), async (importOriginal) => ({
  ...(await importOriginal()),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
}));

interface IPostCall {
  readonly endpoint: string;
  readonly body: Record<string, unknown>;
}

// The shared country input (via @sneat/ui) injects the ErrorLogger token.
const errorLoggerProvider = {
  provide: ErrorLogger,
  useValue: { logError: (e: unknown) => e, logErrorHandler: () => (e: unknown) => e },
};

const wizardRoutes = [
  { path: 'register/start', children: [] },
  { path: 'register/sign-in', children: [] },
  { path: 'register/plan', children: [] },
  { path: 'register/welcome', children: [] },
  { path: 'space/:spaceType/:spaceID', children: [] },
  { path: '**', children: [] },
];

describe('RegisterStartPageComponent', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [RegisterStartPageComponent],
      providers: [provideRouter(wizardRoutes), errorLoggerProvider],
    });
  });

  it('is reachable without signing in and saves a draft with a stable requestID', () => {
    const fixture = TestBed.createComponent(RegisterStartPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance as unknown as {
      title: string;
      slug: string;
      countryID: string;
      continueToSignIn(): void;
    };
    component.title = "St Mary's Village Hall";
    component.slug = 'st-marys-village-hall';
    component.countryID = 'ie';
    component.continueToSignIn();

    const draft = loadRegistrationDraft();
    expect(draft?.title).toBe("St Mary's Village Hall");
    expect(draft?.countryID).toBe('IE');
    expect(draft?.requestID).toMatch(/^cc-centre-/);

    // Coming back to edit must keep the SAME requestID: it is what makes a
    // retry replay instead of registering a second centre.
    const again = TestBed.createComponent(RegisterStartPageComponent);
    (again.componentInstance as unknown as { continueToSignIn(): void; title: string }).title = 'Renamed';
    (again.componentInstance as unknown as { continueToSignIn(): void }).continueToSignIn();
    expect(loadRegistrationDraft()?.requestID).toBe(draft?.requestID);
  });
});

function setupSignIn(options?: {
  authenticated?: boolean;
  registerFails?: boolean;
  manageable?: unknown;
}) {
  sessionStorage.clear();
  saveRegistrationDraft({
    title: "St Mary's Village Hall",
    slug: 'st-marys-village-hall',
    countryID: 'IE',
    requestID: 'cc-centre-11111111-2222-3333-4444-555555555555',
  });

  const calls: IPostCall[] = [];
  const api = {
    post: (endpoint: string, body: Record<string, unknown>) => {
      calls.push({ endpoint, body });
      if (endpoint === 'spaces/list_manageable') {
        return of(options?.manageable ?? { spaces: [] });
      }
      if (endpoint === 'users/init_user_record') {
        return of({});
      }
      return options?.registerFails
        ? throwError(() => new Error('Slug already taken'))
        : of({ spaceID: 'sp1', modules: ['communitycentrum'], publicSlug: 'x' });
    },
  };
  const authState = {
    authStatus: new BehaviorSubject(options?.authenticated ? 'authenticated' : 'notAuthenticated'),
    authUser: new BehaviorSubject(
      options?.authenticated ? { displayName: 'Alex', email: 'a@b.c', uid: 'u1', providerId: 'firebase' } : undefined,
    ),
    signInWith: vi.fn().mockResolvedValue(undefined),
    fbAuth: {},
  };

  TestBed.configureTestingModule({
    imports: [RegisterSignInPageComponent],
    providers: [
      provideRouter(wizardRoutes),
      errorLoggerProvider,
      { provide: SneatApiService, useValue: api },
      { provide: SneatAuthStateService, useValue: authState },
    ],
  });
  const fixture = TestBed.createComponent(RegisterSignInPageComponent);
  fixture.detectChanges();
  return { fixture, calls, authState, router: TestBed.inject(Router) };
}

describe('RegisterSignInPageComponent', () => {
  afterEach(() => clearRegistrationDraft());

  it('previews the draft while asking an anonymous visitor to sign in', () => {
    const { fixture, calls } = setupSignIn({ authenticated: false });
    const host = fixture.nativeElement as HTMLElement;
    // Their data stays on screen through sign-in — the point of the step.
    expect(host.textContent).toContain("St Mary's Village Hall");
    const signIn = host.querySelector('sneat-sign-in');
    expect(signIn?.getAttribute('providers')).toBe('google.com');
    expect(signIn?.hasAttribute('email')).toBe(true);
    expect(signIn?.getAttribute('initial-mode') ?? 'sign-in').toBe('sign-in');
    expect(host.querySelector('ion-input')).toBeNull();
    // No create call and no listing before authentication.
    expect(calls).toHaveLength(0);
  });

  it('passes sign-in and signup to the host without creating the draft space', async () => {
    const { fixture, calls, authState } = setupSignIn();
    const host = fixture.nativeElement as HTMLElement;
    const actions = host.querySelector('sneat-sign-in')?.actions;
    const signal = new AbortController().signal;
    const draft = loadRegistrationDraft();
    expect(draft).toBeDefined();

    await actions?.signInWithEmail?.('visitor@example.test', 'test-password', signal);
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      authState.fbAuth, 'visitor@example.test', 'test-password',
    );
    await actions?.signUpWithEmail?.('visitor@example.test', 'test-password', signal);
    expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
      authState.fbAuth, 'visitor@example.test', 'test-password',
    );
    await actions?.signInWithProvider?.('google.com', signal);
    expect(authState.signInWith).toHaveBeenCalledWith('google.com');

    authState.authUser.next({ displayName: 'Visitor', email: 'visitor@example.test', uid: 'u2', providerId: 'google.com' });
    authState.authStatus.next('authenticated');
    fixture.detectChanges();

    expect(host.querySelector('sneat-sign-in')).toBeNull();
    expect(host.textContent).toContain(`Create ${draft?.title}`);
    expect(loadRegistrationDraft()).toEqual(draft);
    expect(calls.map(({ endpoint }) => endpoint)).toEqual(['spaces/list_manageable']);
  });

  it('offers existing centres and a create button once signed in', () => {
    const { fixture } = setupSignIn({
      authenticated: true,
      manageable: { spaces: [{ spaceID: 'sp9', title: 'Old Hall', spaceType: 'company' }] },
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Old Hall');
    expect(host.textContent).toContain("Create St Mary's Village Hall");
  });

  it('creates with the draft requestID, no space type, and moves to the plan step', () => {
    const { fixture, calls, router } = setupSignIn({ authenticated: true });
    const navigate = vi.spyOn(router, 'navigate');
    (fixture.componentInstance as unknown as { create(): void }).create();

    // A brand-new account's users/{uid} record must exist before
    // register_space — the wizard creates it explicitly, in order.
    const endpoints = calls.map((c) => c.endpoint);
    expect(endpoints.indexOf('users/init_user_record')).toBeGreaterThanOrEqual(0);
    expect(endpoints.indexOf('users/init_user_record')).toBeLessThan(
      endpoints.indexOf('spaces/register_space'),
    );
    // Firebase reports providerId "firebase" for an account with several linked
    // providers, which init_user_record rejects with 400. The wizard must not
    // forward it (the server derives the provider from the verified token).
    const initUserRecord = calls.find((c) => c.endpoint === 'users/init_user_record');
    expect(initUserRecord?.body).not.toHaveProperty('authProvider');
    expect(initUserRecord?.body['email']).toBe('a@b.c');
    const register = calls.find((c) => c.endpoint === 'spaces/register_space');
    expect(register?.body['extensionID']).toBe('communitycentrum');
    expect(register?.body['requestID']).toBe('cc-centre-11111111-2222-3333-4444-555555555555');
    expect(register?.body['type']).toBeUndefined();
    expect(navigate).toHaveBeenCalledWith(['/register/plan'], { replaceUrl: true });
  });

  it('surfaces a failed create instead of navigating', () => {
    const { fixture, router } = setupSignIn({ authenticated: true, registerFails: true });
    const navigate = vi.spyOn(router, 'navigate');
    (fixture.componentInstance as unknown as { create(): void }).create();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Slug already taken');
    expect(navigate).not.toHaveBeenCalledWith(['/register/plan'], { replaceUrl: true });
  });
});
