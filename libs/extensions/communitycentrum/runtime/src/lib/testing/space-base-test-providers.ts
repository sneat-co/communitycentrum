import { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AnalyticsService, APP_INFO, ErrorLogger, LOGGER_FACTORY } from '@sneat/core';
import { SneatUserService } from '@sneat/auth-core';
import { SpaceService } from '@sneat/space-services';
import { BehaviorSubject, Observable, of } from 'rxjs';

/**
 * Minimal fakes for the DI surface every `SpaceBaseComponent` subclass needs
 * (via `SpaceComponentBaseParams` and `SpaceBaseComponent` itself), so a page
 * spec can exercise rendering LOGIC without touching real Firestore, HTTP
 * auth, or analytics. This fakes only the shared Sneat platform plumbing
 * (space/user/error-logging/nav services) — never an extension's own data;
 * that stays the hard rule ("never mock an extension backend").
 *
 * `SpaceService` in particular is faked rather than constructed for real: the
 * real class opens a live Firestore `onSnapshot` listener from its
 * constructor, which would make component specs flaky/slow and depend on
 * network access. `SneatUserService` is faked for the same reason.
 */

/** A route param map, given as a plain object for readability in specs. */
export type FakeRouteParams = Record<string, string>;

/**
 * A minimal `ActivatedRoute` double: a reactive `paramMap$` (so
 * `SpaceBaseComponent.ngOnInit()`'s `trackRouteParamMap` picks it up) plus a
 * matching `snapshot.paramMap`. Call `params$.next({...})` to simulate a
 * route-param change (e.g. navigating between rooms) within a test.
 */
export function fakeActivatedRoute(initialParams: FakeRouteParams): {
  route: Pick<ActivatedRoute, 'paramMap' | 'snapshot' | 'data'>;
  params$: BehaviorSubject<FakeRouteParams>;
} {
  const params$ = new BehaviorSubject<FakeRouteParams>(initialParams);
  const paramMap$ = params$.asObservable().pipe();
  return {
    params$,
    route: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      paramMap: paramMap$.pipe(mapToParamMap) as any,
      snapshot: { paramMap: convertToParamMap(params$.value) } as ActivatedRoute['snapshot'],
      data: of({}),
    },
  };
}

function mapToParamMap(source: Observable<FakeRouteParams>) {
  return new Observable((subscriber) =>
    source.subscribe({
      next: (params) => subscriber.next(convertToParamMap(params)),
      error: (err) => subscriber.error(err),
      complete: () => subscriber.complete(),
    }),
  );
}

/** A `SpaceService.watchSpace()` double that always resolves to one fixed space. */
export function fakeSpaceService(spaceID: string, spaceType = 'company'): Partial<SpaceService> {
  return {
    watchSpace: () =>
      of({
        id: spaceID,
        type: spaceType,
        brief: { title: 'Test Centre', type: spaceType },
      }) as ReturnType<SpaceService['watchSpace']>,
  };
}

/** A `SneatUserService` double: a signed-in user, matching the shape space-route-di.spec.ts uses. */
export function fakeUserService(userID = 'u1'): Partial<SneatUserService> {
  const userState$ = new BehaviorSubject<unknown>({
    status: 'authenticated',
    user: { uid: userID, isAnonymous: false, emailVerified: true, providerData: [] },
    record: { title: 'Test User', spaces: {} },
  });
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    userState: userState$ as any,
    currentUserID: userID,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    userChanged: userState$ as any,
  };
}

/**
 * The provider set a `SpaceBaseComponent` subclass needs beyond what its own
 * `imports: [SpaceServiceModule, ...]` and route-level
 * `providers: [SpaceComponentBaseParams]` supply. Spread into
 * `TestBed.configureTestingModule({ providers: [...] })` alongside
 * `provideIonicAngular()` and `provideRouter([])`.
 *
 * `SpaceService` is NOT included here: it is provided by the component's own
 * `SpaceServiceModule` import (a child-injector provider), which shadows a
 * same-token entry in this root providers array — a plain `providers:` entry
 * is silently ignored and the REAL `SpaceService` gets constructed instead
 * (its own real-Firestore chain then fails DI, since that chain isn't faked
 * here). Call {@link overrideSpaceService} instead, which uses
 * `TestBed.overrideProvider` to replace it wherever it is declared.
 */
export function spaceBaseTestProviders(): Provider[] {
  return [
    { provide: ErrorLogger, useValue: { logError: () => undefined, logErrorHandler: () => () => undefined } },
    {
      provide: LOGGER_FACTORY,
      useValue: {
        getLogger: () => ({
          debug: () => undefined,
          info: () => undefined,
          warn: () => undefined,
          error: () => undefined,
        }),
      },
    },
    { provide: APP_INFO, useValue: { appId: 'communitycentrum', appTitle: 'NoticeBoard.cc' } },
    { provide: AnalyticsService, useValue: { logEvent: () => undefined, identify: () => undefined, loggedOut: () => undefined, setCurrentScreen: () => undefined } },
    { provide: SneatUserService, useValue: fakeUserService() },
  ];
}

/**
 * Replaces `SpaceService` with a fixed-space fake, wherever it is actually
 * declared (including inside a component's own `SpaceServiceModule` import).
 * Call after `TestBed.configureTestingModule(...)` and before
 * `TestBed.createComponent(...)`.
 */
export function overrideSpaceService(spaceID: string, spaceType = 'company'): void {
  TestBed.overrideProvider(SpaceService, { useValue: fakeSpaceService(spaceID, spaceType) });
}
