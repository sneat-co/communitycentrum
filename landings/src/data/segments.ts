/**
 * Per-segment landing pages — one per term this market actually searches.
 *
 * WHY THESE EXIST
 * ---------------
 * Every established competitor ranks through a dedicated page per venue type:
 * MIDAS has /village-hall-booking-system, Hallmaster
 * /where-its-used/community-centre-booking-system/, Bookteq
 * /community-centre-booking-system/. The homepage cannot rank for all three
 * terms at once, and "village hall" in particular is its own high-intent term
 * rather than a synonym for "community centre".
 *
 * THE RULE THAT MAKES OR BREAKS THEM
 * ----------------------------------
 * Each page must say genuinely different things. Three pages that differ only
 * in a swapped noun are doorway pages — Google has demoted that pattern for
 * over a decade, and it would earn us the penalty rather than the traffic. So
 * every segment below carries its OWN pain notes, its OWN rooms, its OWN FAQ
 * and its OWN photograph, because these venues really do differ:
 *
 *   - a village hall is run by volunteer trustees, and its diary retires when
 *     the booking secretary does;
 *   - a community centre has paid staff who need to not ask each other;
 *   - a church hall has TWO diaries, and a funeral booked at short notice
 *     outranks the badminton club.
 *
 * If a future segment cannot be given its own honest content, do not add it.
 *
 * ENGLISH ONLY, deliberately. The equivalent institution is a dom kultury or
 * świetlica in Poland, a salle des fêtes in France, a Bürgerhaus or
 * Dorfgemeinschaftshaus in Germany — those are different segments needing their
 * own copy, not translations of "village hall". They are the follow-up.
 */
import type { PhotoKey } from './photos';

export interface SegmentFaq {
  q: string;
  a: string;
}

export interface Segment {
  /** URL slug — the page is served at /{slug}/. Also the search term. */
  slug: string;
  seoTitle: string;
  seoDescription: string;
  /** Breadcrumb-ish eyebrow above the h1. */
  eyebrow: string;
  /**
   * The h1 in three parts, same device as the homepage: the venue term itself
   * is highlighted, which both keeps the .cc colour link and puts the search
   * term in the most prominent position on the page.
   */
  h1Before: string;
  h1Accent: string;
  h1After: string;
  lede: string;
  photo: PhotoKey;
  /** The one-line argument specific to this venue type. */
  hook: string;
  /** Pain notes tuned to THIS venue. No names, no speakers — see PainPoints. */
  notes: string[];
  /** Rooms this venue actually has, named the way it names them. */
  rooms: { photo: PhotoKey; name: string; detail: string }[];
  /**
   * Optional practical-topics section, rendered only when present. The village
   * hall and community centre pages set it, each with its own jobs, so the
   * three segment pages stay distinct. Live features only — see the features
   * list on the homepage.
   */
  capabilities?: {
    eyebrow: string;
    title: string;
    lede?: string;
    items: { title: string; text: string }[];
  };
  /**
   * Optional override of the shared "how it works" steps. Used when a page
   * must describe only what the live app can do today, without changing the
   * homepage or the other segment pages.
   */
  howItWorks?: {
    eyebrow: string;
    title: string;
    steps: { title: string; text: string }[];
  };
  /**
   * Optional override of the shared rooms gallery lede and note, for the same
   * reason as `howItWorks`.
   */
  roomsCopy?: {
    lede: string;
    note: string;
  };
  faq: SegmentFaq[];
}

const SHARED_FAQ: SegmentFaq[] = [
  {
    q: 'What does it cost?',
    a: 'US$15 a month, or US$99 a year, per centre — not per person, so your whole team and every trustee is included. There is a 30-day money-back guarantee on the monthly plan and 90 days on the annual one.',
  },
  {
    q: 'Can hirers book online themselves?',
    a: 'Not yet — that is the next thing we are building, and we would rather say so than imply otherwise. Today the shared calendar and rooms are live, so anyone on your team can answer “is it free?” without finding the person who knows. When online requests land, you will decide room by room whether a booking confirms straight away or comes to you to approve first.',
  },
  {
    q: 'Does it do invoicing?',
    a: 'No. Invoicing is a financial record with its own rules — sequential numbering, credit notes rather than edits, and VAT treatment that for hall hire depends on what is hired and to whom. We would rather not do it than do it badly, so today NoticeBoard.cc covers the diary and the rooms, and leaves the money to whatever your treasurer already uses.',
  },
];

export const segments: Segment[] = [
  {
    slug: 'village-hall-booking-system',
    seoTitle: 'Village hall booking system & software — NoticeBoard.cc',
    seoDescription:
      'Village hall booking software for village hall hire management: one shared diary for trustees and keyholders. $15/month per hall, whole committee included.',
    eyebrow: 'For village halls',
    h1Before: 'A',
    h1Accent: 'village hall',
    h1After: 'booking system that outlives its booking secretary',
    lede:
      'A village hall booking system keeps the hall’s diary, rooms and hirer contacts in one shared place, so any trustee can see what is booked. Most village halls are run by volunteers, and the diary usually lives with one of them. That works right up until the week they are away — or the year they stand down.',
    photo: 'mainHall',
    hook: 'Your booking secretary is a volunteer. The hall’s diary should not retire when they do.',
    notes: [
      '“Only Pat knows what’s booked, and Pat is on holiday.”',
      '“The diary is a paper book in the kitchen drawer.”',
      '“We lost a year of bookings when the last secretary stood down.”',
      '“Committee meets monthly — so a clash waits a month to be spotted.”',
      '“The hall sat empty every Tuesday all winter.”',
      '“Is it term-time only, or did they mean every week?”',
    ],
    rooms: [
      { photo: 'mainHall', name: 'Main Hall', detail: 'Socials, markets, parish meetings and the odd wedding reception.' },
      { photo: 'meetingRoom', name: 'Committee Room', detail: 'The small room for trustees, tutorials and clubs.' },
      { photo: 'kitchen', name: 'Kitchen', detail: 'Hired with the hall, or on its own for community meals.' },
    ],
    capabilities: {
      eyebrow: 'Village hall hire management',
      title: 'What the committee gets on day one',
      lede:
        'Four everyday jobs a village hall committee shares out between volunteers, and how NoticeBoard.cc handles each of them today.',
      items: [
        {
          title: 'One shared diary for the whole committee',
          text: 'Trustees, the booking secretary and the keyholders all look at the same live calendar. Nobody has to pass a paper book or a spreadsheet around, or ring the one person who keeps it.',
        },
        {
          title: 'Every room and facility in one place',
          text: 'The Main Hall, the Committee Room and the Kitchen are listed once, with capacity and facilities, and every hire sits on the calendar against its room. A regular club and a one-off party wanting the same space on the same evening are easy to spot side by side.',
        },
        {
          title: 'Hirers and contacts kept with the hall',
          text: 'Club organisers, parish contacts and regular hirers are kept as the hall’s own contacts, next to the rooms and the calendar, so anyone on the committee can find who booked what and answer “is it free?” on the spot.',
        },
        {
          title: 'Handovers without lost bookings, at one flat price',
          text: 'When a booking secretary stands down, the diary stays in the hall’s own space for whoever takes over. It costs US$15 a month or US$99 a year per hall, with every trustee included and no per-person fees.',
        },
      ],
    },
    faq: [
      {
        q: 'We are a charity run entirely by volunteers. Is this overkill?',
        a: 'It is built for exactly that. Everything is per hall rather than per person, so adding every trustee costs nothing, and the point of the shared calendar is that no single volunteer has to be reachable for the hall to answer a question.',
      },
      {
        q: 'What happens when our booking secretary stands down?',
        a: 'Nothing. The diary is in the hall’s own space rather than in a personal notebook or inbox, so the next person inherits it complete instead of rebuilding it from memory.',
      },
      {
        q: 'How do we move from a paper diary or a spreadsheet to village hall booking software?',
        a: 'Start by listing the hall’s rooms, then add the regular clubs and the hires already agreed, with their dates and rooms, to the shared calendar. From then on the diary lives in the hall’s own space, and every trustee and keyholder can check it instead of asking whoever keeps the book.',
      },
      {
        q: 'Can we manage the Main Hall, the Committee Room and the Kitchen in one place?',
        a: 'Yes. Each space is listed with its capacity and facilities, and each hire goes on the shared calendar against the room it uses. A tutorial in the Committee Room and a wedding reception in the Main Hall show up side by side, so the committee can see at a glance which rooms are taken.',
      },
      {
        q: 'Can volunteer trustees and keyholders all share the hire management without extra fees?',
        a: 'Yes. NoticeBoard.cc is priced per hall, not per person, so every trustee, the booking secretary and the keyholders can be included for US$15 a month or US$99 a year. Adding another volunteer does not change the price.',
      },
      {
        q: 'What happens to the hall’s data if the committee decides to leave?',
        a: 'The hall owns its data. The terms say you can leave whenever you like and take your data with you, and there is a 30-day money-back guarantee on the monthly plan and 90 days on the annual plan.',
      },
      ...SHARED_FAQ,
    ],
  },
  {
    slug: 'community-centre-booking-system',
    seoTitle: 'Community centre booking system — NoticeBoard.cc',
    seoDescription:
      'Community centre booking system for staffed centres: one shared calendar, the room list and contacts. US$15 a month per centre, whole team included.',
    eyebrow: 'For community centres',
    h1Before: 'A',
    h1Accent: 'community centre',
    h1After: 'booking system your whole team can answer from',
    lede:
      'A community centre booking system is the shared diary of which rooms are in use and when, so reception, the manager and the caretaker can all see what is on. A neighbourhood centre booking system is the same tool under the name many councils and residents use. Community centre room booking is matching a club, class or one-off hire to a hall, studio or meeting room. Community centre venue management is keeping that diary, the room list and the centre’s people in one place the whole team can open. In the United States people often call this a community center booking system.',
    photo: 'hero',
    hook: 'Three people answer the phone. They should not have to ask each other.',
    notes: [
      '“Reception said yes. The manager had already promised it.”',
      '“Which of the three rooms is the badminton club actually in?”',
      '“The caretaker knows. The caretaker finishes at four.”',
      '“We hire out six rooms and track them in four places.”',
      '“The studio was free all Thursday and nobody knew.”',
      '“Half the regulars book by text, the rest by email.”',
    ],
    rooms: [
      { photo: 'mainHall', name: 'Main Hall', detail: 'Your biggest space — markets, socials, performances.' },
      { photo: 'sportsHall', name: 'Sports Hall', detail: 'Courts, clubs and league fixtures.' },
      { photo: 'studio', name: 'Studio', detail: 'Yoga, dance and anything needing a sprung floor.' },
      { photo: 'meetingRoom', name: 'Meeting Room', detail: 'Committees, tutorials and small groups.' },
      { photo: 'classroom', name: 'Classroom', detail: 'Craft, courses and children’s activities.' },
      { photo: 'kitchen', name: 'Kitchen', detail: 'Community meals, catering and volunteer sessions.' },
    ],
    howItWorks: {
      eyebrow: 'The remedy',
      title: 'Get the diary out of one person’s head',
      steps: [
        {
          title: 'Open the centre’s rooms',
          text: 'Halls, studios, meeting rooms and the kitchen registered for the centre sit in one list. Anyone on the staff can open a room and see its name and details.',
        },
        {
          title: 'Check the shared calendar',
          text: 'Upcoming events and the weekly schedule sit on one calendar the whole team can open, so a class, a club night and a one-off hire are visible in the same place.',
        },
        {
          title: '“Is it free?” stops needing one person',
          text: 'Reception, the manager and the caretaker can all look at the same diary, without finding whoever usually keeps it.',
        },
        {
          title: 'Keep people with the centre',
          text: 'Members, staff, tutors and partner organisations stay in the centre’s own contacts, next to the rooms and the calendar.',
        },
      ],
    },
    roomsCopy: {
      lede: 'A community centre usually hires more than one space. These are the kinds of rooms a busy centre runs side by side.',
      note: 'The photographs show typical community-centre rooms. In the app, staff open the centre’s own room list.',
    },
    capabilities: {
      eyebrow: 'Community centre venue management',
      title: 'What the staff can see on day one',
      lede:
        'Four everyday jobs at a staffed centre, and how NoticeBoard.cc handles each of them today.',
      items: [
        {
          title: 'One shared calendar for the whole staff',
          text: 'Reception, the manager and the caretaker all look at the same live calendar: upcoming events and the weekly schedule. Nobody has to ring the one person who keeps the diary to answer “is the hall free?”.',
        },
        {
          title: 'The centre’s rooms in one list',
          text: 'Rooms registered for the centre appear together. Open a room to see its name and details. The Main Hall, Sports Hall, Studio, Meeting Room, Classroom and Kitchen are the kinds of spaces a community centre typically hires, and the whole team can see the same list.',
        },
        {
          title: 'People and organisations kept with the centre',
          text: 'Members, staff, tutors and partner organisations sit in the centre’s contacts, next to the rooms and the calendar, so the person on reception can see who the centre already knows.',
        },
        {
          title: 'One flat price for the whole team',
          text: 'It costs US$15 a month or US$99 a year per centre, with reception, the caretaker, the manager and every trustee included and no per-person fees. There is a 30-day money-back guarantee on the monthly plan and 90 days on the annual plan.',
        },
      ],
    },
    faq: [
      {
        q: 'We have several staff. Do we pay per person?',
        a: 'No. Pricing is per centre, so reception, the caretaker, the manager and every trustee can all be on it for the same price. Charging per seat would work against the point of a shared diary.',
      },
      {
        q: 'Is a neighbourhood centre booking system the same thing?',
        a: 'Yes. A neighbourhood centre and a community centre are the same kind of local venue under two names. This community centre booking system is for that venue: one shared calendar, the centre’s rooms and the centre’s contacts, open to the whole staff.',
      },
      {
        q: 'Can reception and the manager both see which rooms are booked?',
        a: 'Yes. Anyone signed in as a member of the centre can open the shared calendar and the room list. Reception can check what is on without asking the manager, and the manager can check without asking reception.',
      },
      {
        q: 'What does community centre venue management cover today?',
        a: 'Today NoticeBoard.cc shows the centre’s shared calendar, its room list and its people and organisations. Staff sign in and read the same diary, rooms and contacts. Pricing is US$15 a month or US$99 a year per centre.',
      },
      {
        q: 'What does it cost?',
        a: 'US$15 a month, or US$99 a year, per centre — not per person, so your whole team and every trustee is included. There is a 30-day money-back guarantee on the monthly plan and 90 days on the annual one.',
      },
      {
        q: 'What happens to the centre’s data if we decide to leave?',
        a: 'The centre owns its data. The terms say you can leave whenever you like and take your data with you, and there is a 30-day money-back guarantee on the monthly plan and 90 days on the annual plan.',
      },
    ],
  },
  {
    slug: 'church-hall-booking-system',
    seoTitle: 'Church hall booking system — NoticeBoard.cc',
    seoDescription:
      'A booking system and shared calendar for church halls — one diary for services, church groups and outside hirers. $15 a month per hall, whole PCC included.',
    eyebrow: 'For church halls',
    h1Before: 'A',
    h1Accent: 'church hall',
    h1After: 'booking system that keeps one diary, not two',
    lede:
      'A church hall is booked against two calendars at once: the church’s own life, and the groups who hire the hall. They are usually kept in different books, by different people.',
    photo: 'aroundTheTable',
    hook: 'The church diary and the hall diary are different books. That is how a funeral ends up double-booked.',
    notes: [
      '“The funeral was booked on Tuesday. So was the toddler group.”',
      '“The church diary is in the office. The hall diary is in the vestry.”',
      '“The wedding party needs the hall — who tells the Brownies?”',
      '“Half our hirers are church groups and half are not.”',
      '“The PCC wants to know what the hall actually earned.”',
      '“Nobody outside the congregation knows the hall can be hired.”',
    ],
    rooms: [
      { photo: 'mainHall', name: 'Church Hall', detail: 'Groups, parties, lunches and after-service gatherings.' },
      { photo: 'meetingRoom', name: 'Meeting Room', detail: 'PCC, study groups and small meetings.' },
      { photo: 'kitchen', name: 'Kitchen', detail: 'Serving for hall events and church catering.' },
    ],
    faq: [
      {
        q: 'Can we keep church bookings and hall lettings in one place?',
        a: 'That is the point of it. Services, church groups and outside hirers all land on the same calendar, so a short-notice funeral is visible to whoever takes the next booking enquiry instead of being discovered on the day.',
      },
      {
        q: 'Can we treat church groups differently from outside hirers?',
        a: 'You can record them separately as contacts, which is what most halls need first. Different price bands per hirer type are not built yet — today the calendar and rooms are the live part.',
      },
      ...SHARED_FAQ,
    ],
  },
];

export const segmentBySlug = (slug: string): Segment | undefined =>
  segments.find((s) => s.slug === slug);
