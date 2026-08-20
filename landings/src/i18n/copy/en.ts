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
    brand: 'NoticeBoard',
    tld: '.cc',
    headlineBefore: 'Run your',
    headlineAccent: 'community centre',
    headlineAfter: 'in one place.',
    lede: 'NoticeBoard.cc brings your calendar, rooms and bookings together with the people, organisations, activities and local competitions that keep your centre running.',
    navCta: 'Sign in',
    navCtaShort: 'Sign in',
    ctaPrimary: 'Get started',
    ctaSecondary: 'See how it works',
    microcopy: 'Calendar, rooms & bookings in one place · Your centre owns its data · 30-day money-back guarantee',
    seoTitle: 'NoticeBoard.cc — run your community centre in one place.',
    seoDescription:
      "NoticeBoard.cc brings your community centre's calendar, rooms, bookings, people, activities and local competitions together in one place.",
  },

  nav: [
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Rooms', href: '#rooms' },
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'How it works',
    title: 'From set-up to a full season',
    steps: [
      { title: 'Create your centre', text: 'Register your community centre and get a shared space for your team.' },
      { title: 'Add rooms & calendar', text: 'List your halls, studios and meeting rooms, and put every event on one calendar.' },
      { title: 'Open bookings', text: 'Let groups and residents request a room or a slot.' },
      { title: 'Run the season', text: 'Keep people, activities and local competitions in one place.' },
    ],
  },

  week: {
    eyebrow: 'One shared week',
    title: 'This week at the centre',
    rows: [
      { day: 'Mon', time: '09:30', what: 'Seated exercise', room: 'Main Hall' },
      { day: 'Tue', time: '18:00', what: 'Badminton club', room: 'Sports Hall' },
      { day: 'Wed', time: '10:00', what: 'Toddler group', room: 'Studio' },
      { day: 'Thu', time: '19:30', what: 'Parish council', room: 'Meeting Room' },
      { day: 'Sat', time: '09:00', what: 'Farmers’ market', room: 'Main Hall', highlight: true },
    ],
    roomLabel: 'Room',
    note: 'An example week, not a real centre’s — but this is the shape: every booking, every class and every hall in one place your whole team can see.',
  },

  rooms: {
    eyebrow: 'Rooms',
    title: 'Every room you hire out, in one list',
    lede: 'List your halls, studios and meeting rooms with their capacity and facilities — then let the calendar and bookings work off the same list.',
    items: [
      { photo: 'mainHall', name: 'Main Hall', detail: 'Your biggest space — markets, socials, performances.' },
      { photo: 'sportsHall', name: 'Sports Hall', detail: 'Courts, clubs and league fixtures.' },
      { photo: 'studio', name: 'Studio', detail: 'Yoga, dance and anything that needs a sprung floor.' },
      { photo: 'meetingRoom', name: 'Meeting Room', detail: 'Committees, tutorials and small groups.' },
      { photo: 'classroom', name: 'Classroom', detail: 'Craft, courses and children’s activities.' },
      { photo: 'kitchen', name: 'Kitchen', detail: 'Community meals, catering and volunteer sessions.' },
    ],
    note: 'These six room types are set up for you when you create a centre. Rename them, remove them, or add your own.',
  },

  bands: {
    one: 'A hall is busy six nights a week. Its timetable shouldn’t live in one person’s head.',
    two: 'The people who run a centre already know what’s on. Everyone else has to ask.',
  },

  features: {
    eyebrow: 'Features',
    title: 'What you can do today — and what’s coming',
    items: [
      {
        icon: 'calendar',
        title: 'Shared calendar',
        examples:
          'Every class, event and hall booking on one calendar the whole centre can see.',
        status: 'live',
        href: '/app/login',
        cta: 'Open',
      },
      {
        icon: 'rooms',
        title: 'Rooms',
        examples:
          'List your halls, studios, meeting rooms and kitchen — with capacity and facilities in one place.',
        status: 'live',
        href: '/app/login',
        cta: 'Open',
      },
      {
        icon: 'people',
        title: 'People & organisations',
        examples:
          'Keep members, volunteers, tutors and local groups together as your centre’s contacts.',
        status: 'live',
        href: '/app/login',
        cta: 'Open',
      },
      {
        icon: 'bookings',
        title: 'Bookings',
        examples:
          'Let groups and residents request a room or a slot, and confirm bookings without the back-and-forth.',
        status: 'soon',
      },
      {
        icon: 'activities',
        title: 'Community activities',
        examples:
          'Organise clubs, classes and community activities, and keep everyone in the loop.',
        status: 'soon',
      },
      {
        icon: 'trophy',
        title: 'Local competitions',
        examples:
          'Run local leagues and competitions from the same place you run the centre.',
        status: 'soon',
      },
    ],
    liveLabel: 'Live now',
    soonLabel: 'Coming soon',
    roadmapLabel: 'On the roadmap',
  },

  why: {
    eyebrow: 'Why NoticeBoard.cc',
    title: 'One home for the whole centre',
    tiles: [
      { icon: 'stack', title: 'One place, not five spreadsheets' },
      { icon: 'community', title: 'Built for community centres' },
      { icon: 'lock', title: 'Your centre owns its data' },
    ],
  },

  pricing: {
    eyebrow: 'Pricing',
    title: 'One price for the whole centre',
    note: 'Every feature, every member of your team, one subscription — NoticeBoard.cc is priced per centre, not per seat.',
    tiers: [
      {
        id: 'monthly',
        name: 'Monthly',
        price: '$15/mo',
        priceNote: 'Billed monthly',
        features: [
          'Everything in NoticeBoard.cc',
          'Your whole team, no per-seat charge',
          '30-day money-back guarantee',
        ],
        ctaLabel: 'Get started',
      },
      {
        id: 'yearly',
        name: 'Yearly',
        price: '$99/yr',
        priceNote: 'Works out at $8.25 a month',
        features: [
          'Everything in NoticeBoard.cc',
          'Your whole team, no per-seat charge',
          '90-day money-back guarantee',
        ],
        badge: 'Save $81 a year',
        featured: true,
        ctaLabel: 'Get started',
      },
    ],
  },
  ctaBand: {
    title: 'Ready to run your centre in one place?',
    text: 'Set up your community centre in minutes — with a 30-day money-back guarantee.',
    cta: 'Get started',
  },

  footer: {
    tagline: 'Run your community centre in one place.',
    productTitle: 'Product',
    product: [
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Rooms', href: '#rooms' },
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
