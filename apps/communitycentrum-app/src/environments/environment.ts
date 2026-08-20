import { appEnvironmentConfig } from '@sneat/app';
import { IEnvironmentConfig } from '@sneat/core';

// Single environment for template — fail-safe by construction. appEnvironmentConfig
// returns this production config on every deployed domain and the Firebase
// emulator config only on localhost (decided at runtime from the hostname). No
// environment.prod.ts / fileReplacements: a mis-built or mis-deployed bundle can
// never point real users at the emulator.
//
// Reuses the shared sneat production Firebase project (sneat-eur3-1) — template
// shares auth, spaces and Firestore with the rest of the sneat ecosystem.
export const communitycentrumAppEnvironmentConfig: IEnvironmentConfig =
  appEnvironmentConfig({
    production: true,
    agents: {},
    firebaseConfig: {
      projectId: 'sneat-eur3-1',
      appId: '1:588648831063:web:303af7e0c5f8a7b10d6b12',
      apiKey: 'AIzaSyCeQu1WC182yD0VHrRm4nHUxVf27fY-MLQ',
      // Same-origin auth domain. The app is now served under /app/, and the
      // Cloudflare Worker reverse-proxies Firebase's /__/auth/handler (the whole
      // /__/* subtree) to sneat-eur3-1.firebaseapp.com. So authDomain is this
      // origin itself (noticeboard.cc): signInWithRedirect stays first-party,
      // which fixes the cross-origin third-party-storage completion race that a
      // Firebase-hosted authDomain (e.g. auth.sneat.co) triggers on Safari/iOS.
      // Ops prerequisites (not code): noticeboard.cc/__/auth/handler must be in
      // the Google OAuth authorized redirect URIs, and noticeboard.cc must be a
      // Firebase authorized domain.
      authDomain: 'noticeboard.cc',
      messagingSenderId: '588648831063',
      measurementId: 'G-TYBDTV738R',
    },
    // Full-page redirect sign-in is the robust default for a freshly-deployed
    // domain. BaseAppComponent completes it via getRedirectResult().
    signInMethod: 'redirect',
  });
