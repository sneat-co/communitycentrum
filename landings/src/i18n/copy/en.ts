/**
 * English copy — the base locale.
 *
 * Keep in step with pl.ts, fr.ts and de.ts: the Copy contract makes a missing
 * string a type error, but it cannot tell you a translation has gone stale.
 * If you change a claim here, change it there.
 *
 * Honesty note: the feature cards mark what is usable today ('live') vs. what
 * is on the roadmap ('soon'). Calendar, Rooms and Contacts are wired; Bookings,
 * Community activities and Local competitions are still coming — say so.
 */
import type { Copy } from './types';

export const en: Copy = {
  site: {
    brand: 'NoticeBoard.cc',
    headline: 'Run your community centre in',
    headlineAccent: 'one place.',
    lede: 'NoticeBoard.cc brings your calendar, rooms and bookings together with the people, organisations, activities and local competitions that keep your centre running.',
    navCta: 'Sign in',
    navCtaShort: 'Sign in',
    ctaPrimary: 'Get started',
    ctaSecondary: 'See how it works',
    microcopy: '🗓️ Calendar, rooms & bookings in one place · 🔒 Your centre owns its data · 🆓 Free while in early access',
    seoTitle: 'NoticeBoard.cc — run your community centre in one place.',
    seoDescription:
      "NoticeBoard.cc brings your community centre's calendar, rooms, bookings, people, activities and local competitions together in one place.",
  },

  nav: [
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'How it works',
    title: 'From set-up to a full season',
    steps: [
      { icon: '🏢', title: 'Create your centre', text: 'Register your community centre and get a shared space for your team.' },
      { icon: '🗓️', title: 'Add rooms & calendar', text: 'List your halls, studios and meeting rooms, and put every event on one calendar.' },
      { icon: '✅', title: 'Open bookings', text: 'Let groups and residents request a room or a slot.' },
      { icon: '🤝', title: 'Run the season', text: 'Keep people, activities and local competitions in one place.' },
    ],
  },

  features: {
    eyebrow: 'Features',
    title: 'What you can do today — and what’s coming',
    items: [
      {
        icon: '🗓️',
        title: 'Shared calendar',
        examples:
          'Every class, event and hall booking on one calendar the whole centre can see.',
        status: 'live',
        href: '/app/login',
        cta: 'Open',
      },
      {
        icon: '🏛️',
        title: 'Rooms',
        examples:
          'List your halls, studios, meeting rooms and kitchen — with capacity and facilities in one place.',
        status: 'live',
        href: '/app/login',
        cta: 'Open',
      },
      {
        icon: '👥',
        title: 'People & organisations',
        examples:
          'Keep members, volunteers, tutors and local groups together as your centre’s contacts.',
        status: 'live',
        href: '/app/login',
        cta: 'Open',
      },
      {
        icon: '📋',
        title: 'Bookings',
        examples:
          'Let groups and residents request a room or a slot, and confirm bookings without the back-and-forth.',
        status: 'soon',
      },
      {
        icon: '🎈',
        title: 'Community activities',
        examples:
          'Organise clubs, classes and community activities, and keep everyone in the loop.',
        status: 'soon',
      },
      {
        icon: '🏆',
        title: 'Local competitions',
        examples:
          'Run local leagues and competitions from the same place you run the centre.',
        status: 'soon',
      },
    ],
  },

  why: {
    eyebrow: 'Why NoticeBoard.cc',
    title: 'One home for the whole centre',
    tiles: [
      { icon: '🗂️', title: 'One place, not five spreadsheets' },
      { icon: '🤝', title: 'Built for community centres' },
      { icon: '🔒', title: 'Your centre owns its data' },
    ],
  },

  pricing: {
    eyebrow: 'Pricing',
    title: 'Free while we’re in early access',
    note: 'NoticeBoard.cc is free to use while we’re in early access. We’ll add clear, community-friendly pricing before that changes — no surprises.',
    cta: 'Get started',
  },

  ctaBand: {
    title: 'Ready to run your centre in one place?',
    text: 'Set up your community centre in minutes — it’s free to start.',
    cta: 'Get started',
  },

  footer: {
    tagline: 'Run your community centre in one place.',
    productTitle: 'Product',
    product: [
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Features', href: '#features' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Sign in', href: '/app/login' },
    ],
    moreTitle: 'More',
    more: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
    legal: { before: 'built on the ', link: 'Sneat platform', after: '.' },
  },

  privacyPage: {
    seoTitle: 'Privacy — NoticeBoard.cc',
    seoDescription:
      "How NoticeBoard.cc handles your community centre's information: privacy-first, your centre owns its data.",
    eyebrow: 'Privacy',
    title: 'Your centre’s information, handled with care',
    lede: 'NoticeBoard.cc is where a community centre keeps its calendar, rooms, bookings and people. Here is how we handle that information.',
    sections: [
      {
        title: 'Your centre owns its data',
        body: 'The information you add belongs to your centre — you can review, update and remove it at any time, and it is never sold.',
      },
      {
        title: 'Privacy-first by design',
        body: 'We collect only what is needed to run your centre: sign-in details, and the calendar, rooms, bookings and contacts you choose to add.',
      },
    ],
    early: {
      title: 'This is an early page',
      body: 'NoticeBoard.cc is in active development. This page will grow into a full privacy policy as it launches. Questions in the meantime? Reach us via the',
      linkLabel: 'Sneat platform',
    },
    back: '← Back to home',
  },

  termsPage: {
    seoTitle: 'Terms — NoticeBoard.cc',
    seoDescription:
      'The rules of the road for using NoticeBoard.cc: what you agree to, and what we owe you.',
    eyebrow: 'Terms',
    title: 'The rules of the road',
    lede: 'The plain-English deal for using NoticeBoard.cc to run your community centre — what you are agreeing to, and what we owe you back.',
    updated: 'Last updated: 20 August 2026',
    sections: [
      {
        title: 'What this is, and what it is not',
        body: 'NoticeBoard.cc is a tool for running a community centre — its calendar, rooms, bookings and people. It is not the organiser of your events, and not a party to any booking or arrangement between your centre and the groups it hosts.',
      },
      {
        title: 'Your account',
        body: 'You sign in with your Sneat account. Keep your sign-in details to yourself — you’re responsible for what happens under your account, and you can leave whenever you like and take your data with you.',
      },
      {
        title: 'Fair use',
        body: 'Don’t use it for anything illegal, and don’t abuse it. Misusing the service, or using it to harm others, can get an account suspended.',
      },
      {
        title: 'No warranties, and things change',
        body: 'It’s provided as-is. It can be wrong or unavailable, features may change, and we’ll flag material changes to these terms rather than quietly swapping the page.',
      },
    ],
    early: {
      title: 'This is an early page',
      body: 'NoticeBoard.cc is in active development, and these terms will grow into a fuller agreement as it launches. They deliberately carry no legal entity, jurisdiction or liability clauses yet — those need a real entity and a lawyer, not a template. Questions in the meantime? Reach us via the',
      linkLabel: 'Sneat platform',
    },
    back: '← Back to home',
  },

  langLabel: 'Language',

  a11y: {
    skipToContent: 'Skip to content',
    primaryNav: 'Primary',
    brandHome: 'NoticeBoard.cc home',
    productNav: 'Product',
    moreNav: 'More',
  },
};
