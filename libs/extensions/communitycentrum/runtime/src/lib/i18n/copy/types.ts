/**
 * The contract every locale must satisfy to render NoticeBoard.cc's OWN UI.
 *
 * SCOPE — this covers only strings NoticeBoard.cc owns: the seven navigation
 * sections, the six seed room names, and the page scaffolding (titles, leads and
 * "coming soon" notes) for each section page plus the room-detail page. It does
 * NOT cover the composed extensions (Calendarius / Contactus / Assetus / Bookius
 * / ToGethered / Competios) — those own their own surfaces and currently have no
 * i18n of their own. That is a documented gap, not this file's job.
 *
 * Keep the SHAPE stable across locales. Adding a field here forces every locale
 * module to supply it; the type-checker is the only thing standing between you
 * and a half-translated screen. Deleting a field means removing it here and from
 * all four locale modules in the same change.
 *
 * A note on names that are NOT translated: brand strings (`NoticeBoard.cc`), the
 * backing-extension names (`Calendarius`, `Assetus`, …) and the technical Assetus
 * `dwelling` subtype identifier are system/brand values and stay in English in
 * every locale — translating them would be wrong, not merely unnecessary.
 */

/** The seven community-centre navigation sections. Matches route segments. */
export type Section =
  | 'dashboard'
  | 'calendar'
  | 'rooms'
  | 'bookings'
  | 'contacts'
  | 'activities'
  | 'competitions';

/** The six seed rooms (see pages/rooms/rooms.ts). Matches room ids. */
export type RoomId =
  | 'main-hall'
  | 'sports-hall'
  | 'meeting-room'
  | 'classroom'
  | 'kitchen'
  | 'studio';

/**
 * A section page that is still a scaffold: a toolbar title, a card title and
 * subtitle, a lead paragraph, and a `note` explaining what is pending. Pages
 * whose feature is on the roadmap also carry a `comingSoon` badge label.
 */
export interface ScaffoldPageCopy {
  /** Toolbar title. */
  title: string;
  /** Card header title. */
  cardTitle: string;
  /** Card subtitle — usually "Backed by <Extension>" (extension name kept as-is). */
  subtitle: string;
  /** The lead paragraph describing the section. */
  lead: string;
  /** The honesty note under the lead: what is wired vs. pending. */
  note: string;
  /** Badge text for roadmap sections; omitted for live ones. */
  comingSoon?: string;
}

export interface Copy {
  /** Small shared words reused across pages. */
  common: {
    back: string;
    capacity: string;
    availability: string;
    today: string;
    loading: string;
    /** Language-switcher label. */
    language: string;
    /** Space-selector label. */
    space: string;
    /** Capacity template; `{n}` is replaced with a locale-formatted number. */
    upToPeople: string;
    /** Reassurance that dates/times follow the chosen language. */
    localeDatesNote: string;
  };

  /** Side-menu / dashboard labels, one per section. */
  nav: Record<Section, string>;

  /** The six seed room names. */
  rooms: Record<RoomId, string>;

  pages: {
    dashboard: {
      title: string;
      cardTitle: string;
      /** Brand line — NoticeBoard.cc, not translated. */
      subtitle: string;
      lead: string;
    };

    calendar: ScaffoldPageCopy;

    rooms: {
      title: string;
      cardTitle: string;
      subtitle: string;
      /** Lead prose. `{code}` marks where the `dwelling` code chip is rendered. */
      leadBefore: string;
      leadAfter: string;
      note: string;
    };

    room: {
      /** Toolbar fallback when the room id is unknown. */
      fallbackTitle: string;
      subtitle: string;
      /** Label for the Assetus mapping row (the value itself stays technical). */
      mappingLabel: string;
      note: string;
      notFound: string;
    };

    bookings: ScaffoldPageCopy;
    contacts: ScaffoldPageCopy;
    activities: ScaffoldPageCopy;
    competitions: ScaffoldPageCopy;
  };
}
