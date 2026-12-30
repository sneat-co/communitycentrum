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
    headlineAfter: 'without being its calendar.',
    lede: 'Hall hire is what keeps a centre running — and right now every “is it free?” has to go through one person. NoticeBoard.cc puts your rooms and your whole timetable on one calendar the team shares, so the answer is on a screen instead of in someone’s head.',
    navCta: 'Sign in',
    navCtaShort: 'Sign in',
    ctaPrimary: 'Get started',
    ctaSecondary: 'See how it works',
    microcopy: 'One shared calendar, live today · Your centre owns its data · 30-day money-back guarantee',
    seoTitle:
      'Community centre & village hall booking system — NoticeBoard.cc',
    seoDescription:
      'A booking system and shared calendar for community centres and village halls — so “is the hall free?” stops going through one person. $15 a month per centre.',
  },

  nav: [
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Rooms', href: '#rooms' },
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'The remedy',
    title: 'Get the diary out of one person’s head',
    steps: [
      { title: 'List your rooms once', text: 'Halls, studios, meeting rooms and the kitchen — with capacity and facilities, in one list everything else works from.' },
      { title: 'Put every hire on one calendar', text: 'Classes, clubs, one-off hires and your own events, in a single view the whole team can see.' },
      { title: '“Is it free?” stops needing you', text: 'Anyone on the team can answer — and anyone can see the gaps worth filling — without finding the person who knows.' },
      { title: 'Next: let the community ask', text: 'Groups request a slot themselves, and residents can see what’s on without ringing. You decide room by room whether it confirms straight away or comes to you first.' },
    ],
  },

  pain: {
    eyebrow: 'The problem',
    title: 'Sound familiar?',
    notes: [
      '“Is the hall free on the 14th?” — “I’ll have to check and call you back.”',
      '“The wall planner says yoga. The diary says badminton.”',
      '“Sorry, that room was already promised to someone else.”',
      '“The hall sat empty on Tuesday. Again.”',
      '“Can you try Monday? Whoever has the diary is off this week.”',
      '“What does the hall cost, and is Saturday free?” — asked for the fourth time this week.',
      '“We put twenty chairs out. Six people came.”',
      '“I’d have come — I didn’t know it was on.”',
    ],
    conclusion: 'None of these is a building problem. They are one problem: what is on at your centre is only ever known to one person at a time. An unanswered hour is income the centre never earned — and a hall set for twenty with two people in it is a night the community missed.',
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
    two: 'Twenty chairs out. Two people came. Not because nobody wanted to — because nobody knew.',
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
    eyebrow: 'What changes',
    title: 'What changes when the diary is shared',
    tiles: [
      { icon: 'calendar', title: 'Fewer empty slots' },
      { icon: 'people', title: 'Fewer calls to field' },
      { icon: 'community', title: 'Answers without asking' },
    ],
  },

  pricing: {
    eyebrow: 'Pricing',
    title: 'One price for the whole centre',
    note: 'Every feature, every member of your team, one subscription — NoticeBoard.cc is priced per centre, not per seat. For most centres, a single extra hall hire a month more than covers it.',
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
    tagline: 'Get the diary out of one person’s head.',
    productTitle: 'Product',
    product: [
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Rooms', href: '#rooms' },
      { label: 'For village halls', href: '/village-hall-booking-system/' },
      { label: 'For community centres', href: '/community-centre-booking-system/' },
      { label: 'For church halls', href: '/church-hall-booking-system/' },
      { label: 'Compare with Hallmaster', href: '/noticeboard-vs-hallmaster/' },
      { label: 'Features', href: '#features' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Sign in', href: '/app/login' },
    ],
    moreTitle: 'More',
    more: [
      { label: 'Privacy', href: '/privacy/' },
      { label: 'Terms', href: '/terms/' },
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
