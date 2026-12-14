// Main entry point for communitycentrum.app
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import localeFr from '@angular/common/locales/fr';
import localePl from '@angular/common/locales/pl';
import { LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withRouterConfig } from '@angular/router';
import {
  getStandardSneatProviders,
  provideAppInfo,
  provideRolesByType,
} from '@sneat/app';
import type { SneatApp } from '@sneat/core';
import { authRoutes } from '@sneat/auth-ui';
import { provideContactus } from '@sneat/extension-contactus';
import {
  initialLocaleTag,
  provideCommunitycentrum,
} from '@sneat/extension-communitycentrum';
import { App } from './app/app';
import { appRoutes } from './app/app.routes';
import { communitycentrumAppEnvironmentConfig } from './environments/environment';
import { registerIonicons } from './register-ionicons';

// Angular resolves LOCALE_ID ONCE at bootstrap (a DatePipe/DecimalPipe cannot
// change locale at runtime), so register the extra locales' data and seed
// LOCALE_ID from the same rule the language service uses (localStorage →
// navigator → 'en'). Runtime language switching for NoticeBoard.cc's own UI is
// handled by the Intl-based LocaleFormatService instead.
registerLocaleData(localePl);
registerLocaleData(localeFr);
registerLocaleData(localeDe);

bootstrapApplication(App, {
  providers: [
    // @sneat/app@0.26.4's getStandardSneatProviders() does not yet wire
    // zoneless change detection itself, so this app opts in explicitly.
    // No zone.js polyfill is loaded (see project.json's build.polyfills: []),
    // so this is required, not just an optimization.
    provideZonelessChangeDetection(),
    ...getStandardSneatProviders(communitycentrumAppEnvironmentConfig),
    // Bind the template contract token (COMMUNITYCENTRUM_SERVICE) to its concrete
    // implementation. The app is the composition root and may wire the runtime.
    ...provideContactus(),
    ...provideCommunitycentrum(),
    { provide: LOCALE_ID, useFactory: initialLocaleTag },
    // `as SneatApp`: the template's placeholder appId isn't in @sneat/core's
    // SneatApp union yet. Remove the cast once @sneat/core allows any string
    // (or once the renamed app's id is registered).
    provideAppInfo({ appId: 'communitycentrum' as SneatApp, appTitle: 'NoticeBoard.cc' }),
    // A canceled Back during sign-in must keep the original history entry.
    provideRouter([...appRoutes, ...authRoutes], withRouterConfig({
      canceledNavigationResolution: 'computed',
    })),
    provideRolesByType(undefined),
  ],
}).catch((err) => console.error(err));

registerIonicons();
