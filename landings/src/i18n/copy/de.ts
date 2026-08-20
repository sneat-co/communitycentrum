/**
 * German copy.
 *
 * Two rules worth keeping:
 *  - Translate the prose, not the wayfinding. `site.brand` is a brand name and
 *    stays Latin (NoticeBoard.cc). Menu labels that match the app stay as the
 *    app shows them until the app itself is localised.
 *  - German runs longer than English, sometimes markedly so. `site.navCtaShort`
 *    exists for exactly this reason; check the header at 360px before you ship
 *    a long one.
 */
import type { Copy } from './types';

export const de: Copy = {
  site: {
    brand: 'NoticeBoard',
    tld: '.cc',
    headlineBefore: 'Führen Sie Ihr',
    headlineAccent: 'Gemeindezentrum',
    headlineAfter: 'ohne sein Kalender zu sein.',
    lede: 'Die Saalvermietung trägt das Zentrum — und heute muss jedes „Ist der Saal frei?“ über eine einzige Person laufen. NoticeBoard.cc bringt Ihre Räume und den ganzen Belegungsplan in einen Kalender für das ganze Team: Die Antwort steht auf dem Bildschirm, nicht im Kopf einer Person.',
    navCta: 'Anmelden',
    navCtaShort: 'Anmelden',
    ctaPrimary: 'Loslegen',
    ctaSecondary: 'So funktioniert’s',
    microcopy: 'Ein gemeinsamer Kalender, schon verfügbar · Ihr Zentrum besitzt seine Daten · 30 Tage Geld-zurück-Garantie',
    seoTitle: 'NoticeBoard.cc — führen Sie Ihr Gemeindezentrum, ohne sein Kalender zu sein.',
    seoDescription:
      'Die Saalvermietung trägt das Zentrum, aber jedes „Ist frei?“ läuft über eine einzige Person. NoticeBoard.cc bringt Ihre Räume und den ganzen Belegungsplan in einen Kalender für das ganze Team.',
  },

  nav: [
    { label: 'So funktioniert’s', href: '#how-it-works' },
    { label: 'Räume', href: '#rooms' },
    { label: 'Funktionen', href: '#features' },
    { label: 'Preise', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'Die Lösung',
    title: 'Holen Sie den Belegungsplan aus einem Kopf heraus',
    steps: [
      { title: 'Räume einmal erfassen', text: 'Säle, Studios, Besprechungsräume und Küche — mit Kapazität und Ausstattung, in einer Liste, auf der alles andere aufbaut.' },
      { title: 'Jede Vermietung in einem Kalender', text: 'Kurse, Vereine, einzelne Vermietungen und eigene Veranstaltungen in einer Ansicht für das ganze Team.' },
      { title: '„Ist frei?“ braucht Sie nicht mehr', text: 'Alle im Team können antworten und sehen die Lücken, die sich lohnen — ohne die eine Person zu suchen, die es weiß.' },
      { title: 'Demnächst: die Gemeinde fragt selbst', text: 'Gruppen fragen einen Termin selbst an, und Anwohner sehen ohne Anruf, was los ist. Sie entscheiden pro Raum, ob eine Buchung sofort bestätigt wird oder erst zu Ihnen kommt.' },
    ],
  },

  pain: {
    eyebrow: 'Das Problem',
    title: 'Kommt Ihnen das bekannt vor?',
    notes: [
      '„Ist der Saal am 14. frei?“ — „Ich muss nachsehen und rufe zurück.“',
      '„Im Wandplan steht Yoga. Im Kalenderbuch Badminton.“',
      '„Tut mir leid, der Raum ist schon jemand anderem zugesagt.“',
      '„Der Saal stand am Dienstag leer. Schon wieder.“',
      '„Versuchen Sie es Montag? Wer das Kalenderbuch hat, ist diese Woche nicht da.“',
      '„Was kostet der Saal, und ist Samstag frei?“ — diese Woche zum vierten Mal.',
      '„Wir hatten zwanzig Stühle aufgestellt. Sechs Leute kamen.“',
      '„Ich wäre gekommen — ich wusste nicht, dass es stattfindet.“',
    ],
    conclusion: 'Nichts davon ist ein Problem des Gebäudes. Es ist ein einziges Problem: Was in Ihrem Zentrum los ist, weiß immer nur eine Person auf einmal. Eine Stunde ohne Antwort sind Einnahmen, die dem Zentrum entgangen sind — und ein Saal, für zwanzig gedeckt und mit zweien besetzt, ist ein Abend, den die Gemeinde verpasst hat.',
  },

  week: {
    eyebrow: 'Eine gemeinsame Woche',
    title: 'Diese Woche im Zentrum',
    rows: [
      { day: 'Mo', time: '09:30', what: 'Sitzgymnastik', room: 'Großer Saal' },
      { day: 'Di', time: '18:00', what: 'Badmintonclub', room: 'Sporthalle' },
      { day: 'Mi', time: '10:00', what: 'Krabbelgruppe', room: 'Studio' },
      { day: 'Do', time: '19:30', what: 'Ortsbeirat', room: 'Besprechungsraum' },
      { day: 'Sa', time: '09:00', what: 'Bauernmarkt', room: 'Großer Saal', highlight: true },
    ],
    roomLabel: 'Raum',
    note: 'Eine Beispielwoche, nicht die eines echten Zentrums — aber so ist es gedacht: jede Buchung, jeder Kurs und jeder Saal an einem Ort, sichtbar für das ganze Team.',
  },

  rooms: {
    eyebrow: 'Räume',
    title: 'Alle Räume, die Sie vermieten, in einer Liste',
    lede: 'Erfassen Sie Ihre Säle, Studios und Besprechungsräume samt Kapazität und Ausstattung — Kalender und Buchungen arbeiten dann mit derselben Liste.',
    items: [
      { photo: 'mainHall', name: 'Großer Saal', detail: 'Ihr größter Raum — Märkte, Feste, Aufführungen.' },
      { photo: 'sportsHall', name: 'Sporthalle', detail: 'Felder, Vereine und Ligaspiele.' },
      { photo: 'studio', name: 'Studio', detail: 'Yoga, Tanz und alles mit Schwingboden.' },
      { photo: 'meetingRoom', name: 'Besprechungsraum', detail: 'Ausschüsse, Kurse und kleine Gruppen.' },
      { photo: 'classroom', name: 'Kursraum', detail: 'Basteln, Kurse und Kinderangebote.' },
      { photo: 'kitchen', name: 'Küche', detail: 'Gemeinsame Mahlzeiten, Catering und Ehrenamtsdienste.' },
    ],
    note: 'Diese sechs Raumtypen werden beim Anlegen eines Zentrums für Sie erstellt. Benennen Sie sie um, löschen Sie sie oder ergänzen Sie eigene.',
  },

  bands: {
    one: 'Ein Saal ist an sechs Abenden pro Woche belegt. Sein Belegungsplan sollte nicht nur in einem Kopf existieren.',
    two: 'Zwanzig Stühle aufgestellt. Zwei Leute kamen. Nicht weil niemand wollte — weil niemand es wusste.',
  },

  features: {
    eyebrow: 'Funktionen',
    title: 'Was heute schon möglich ist — und was noch kommt',
    items: [
      {
        icon: 'calendar',
        title: 'Gemeinsamer Kalender',
        examples:
          'Jeder Kurs, jede Veranstaltung und jede Saalbuchung in einem Kalender, den das ganze Zentrum sehen kann.',
        status: 'live',
        href: '/app/login',
        cta: 'Öffnen',
      },
      {
        icon: 'rooms',
        title: 'Räume',
        examples:
          'Erfassen Sie Ihre Säle, Studios, Besprechungsräume und Küche — mit Kapazität und Ausstattung an einem Ort.',
        status: 'live',
        href: '/app/login',
        cta: 'Öffnen',
      },
      {
        icon: 'people',
        title: 'Menschen & Organisationen',
        examples:
          'Führen Sie Mitglieder, Ehrenamtliche, Kursleiter und lokale Gruppen als Kontakte Ihres Zentrums zusammen.',
        status: 'live',
        href: '/app/login',
        cta: 'Öffnen',
      },
      {
        icon: 'bookings',
        title: 'Buchungen',
        examples:
          'Lassen Sie Gruppen und Bewohner einen Raum oder Termin anfragen und bestätigen Sie Buchungen ohne langes Hin und Her.',
        status: 'soon',
      },
      {
        icon: 'activities',
        title: 'Gemeinschaftsaktivitäten',
        examples:
          'Organisieren Sie Clubs, Kurse und Gemeinschaftsaktivitäten und halten Sie alle auf dem Laufenden.',
        status: 'soon',
      },
      {
        icon: 'trophy',
        title: 'Lokale Wettbewerbe',
        examples:
          'Führen Sie lokale Ligen und Wettbewerbe an demselben Ort, an dem Sie Ihr Zentrum verwalten.',
        status: 'soon',
      },
    ],
    liveLabel: 'Verfügbar',
    soonLabel: 'Demnächst',
    roadmapLabel: 'Geplant',
  },

  why: {
    eyebrow: 'Was sich ändert',
    title: 'Was sich ändert, wenn der Plan geteilt wird',
    tiles: [
      { icon: 'calendar', title: 'Weniger leere Termine' },
      { icon: 'people', title: 'Weniger Anrufe' },
      { icon: 'community', title: 'Antworten ohne zu fragen' },
    ],
  },

  pricing: {
    eyebrow: 'Preise',
    title: 'Ein Preis für das ganze Zentrum',
    note: 'Alle Funktionen, Ihr ganzes Team, ein Abonnement — NoticeBoard.cc wird pro Zentrum abgerechnet, nicht pro Person. Für die meisten Zentren deckt eine einzige zusätzliche Saalvermietung im Monat das mehr als ab.',
    tiers: [
      {
        id: 'monthly',
        name: 'Monatlich',
        price: '15 $/Mon.',
        priceNote: 'Monatliche Abrechnung',
        features: [
          'Alles von NoticeBoard.cc',
          'Ihr ganzes Team, ohne Gebühr pro Person',
          '30 Tage Geld-zurück-Garantie',
        ],
        ctaLabel: 'Loslegen',
      },
      {
        id: 'yearly',
        name: 'Jährlich',
        price: '99 $/Jahr',
        priceNote: 'Entspricht 8,25 $ pro Monat',
        features: [
          'Alles von NoticeBoard.cc',
          'Ihr ganzes Team, ohne Gebühr pro Person',
          '90 Tage Geld-zurück-Garantie',
        ],
        badge: '81 $ pro Jahr sparen',
        featured: true,
        ctaLabel: 'Loslegen',
      },
    ],
  },
  ctaBand: {
    title: 'Bereit, Ihr Zentrum an einem Ort zu verwalten?',
    text: 'Richten Sie Ihr Gemeindezentrum in wenigen Minuten ein — mit 30 Tagen Geld-zurück-Garantie.',
    cta: 'Loslegen',
  },

  footer: {
    tagline: 'Holen Sie den Belegungsplan aus einem Kopf heraus.',
    productTitle: 'Produkt',
    product: [
      { label: 'So funktioniert’s', href: '#how-it-works' },
      { label: 'Räume', href: '#rooms' },
      { label: 'Funktionen', href: '#features' },
      { label: 'Preise', href: '#pricing' },
      { label: 'Anmelden', href: '/app/login' },
    ],
    moreTitle: 'Mehr',
    more: [
      { label: 'Datenschutz', href: '/privacy' },
      { label: 'Bedingungen', href: '/terms' },
    ],
    legal: { before: 'basiert auf der ', link: 'Sneat-Plattform', after: '.' },
  },

  privacyPage: {
    seoTitle: 'Datenschutz — NoticeBoard.cc',
    seoDescription:
      'Wie NoticeBoard.cc mit den Informationen Ihres Gemeindezentrums umgeht: Datenschutz zuerst, Ihr Zentrum besitzt seine Daten.',
    eyebrow: 'Datenschutz',
    title: 'Die Informationen Ihres Zentrums — sorgfältig behandelt',
    lede: 'NoticeBoard.cc ist der Ort, an dem ein Gemeindezentrum seinen Kalender, seine Räume, Buchungen und Menschen verwaltet. So gehen wir mit diesen Informationen um.',
    sections: [
      {
        title: 'Ihr Zentrum besitzt seine Daten',
        body: 'Die Informationen, die Sie hinzufügen, gehören Ihrem Zentrum — Sie können sie jederzeit einsehen, aktualisieren und entfernen, und sie werden niemals verkauft.',
      },
      {
        title: 'Datenschutz von Anfang an',
        body: 'Wir erheben nur das, was zum Betrieb Ihres Zentrums nötig ist: Anmeldedaten sowie den Kalender, die Räume, Buchungen und Kontakte, die Sie selbst hinzufügen.',
      },
    ],
    early: {
      title: 'Dies ist eine frühe Version der Seite',
      body: 'NoticeBoard.cc befindet sich in aktiver Entwicklung. Diese Seite wird sich bis zum Launch zu einer vollständigen Datenschutzerklärung entwickeln. Fragen in der Zwischenzeit? Erreichen Sie uns über die',
      linkLabel: 'Sneat-Plattform',
    },
    back: '← Zurück zur Startseite',
  },

  termsPage: {
    seoTitle: 'Bedingungen — NoticeBoard.cc',
    seoDescription:
      'Die Spielregeln für die Nutzung von NoticeBoard.cc: was Sie zusagen und was wir Ihnen schulden.',
    eyebrow: 'Bedingungen',
    title: 'Die Spielregeln',
    lede: 'Die klar formulierte Vereinbarung für die Nutzung von NoticeBoard.cc zur Verwaltung Ihres Gemeindezentrums — was Sie zusagen und was wir Ihnen im Gegenzug schulden.',
    updated: 'Zuletzt aktualisiert: 20. August 2026',
    sections: [
      {
        title: 'Was das ist, und was es nicht ist',
        body: 'NoticeBoard.cc ist ein Werkzeug zur Verwaltung eines Gemeindezentrums — seines Kalenders, seiner Räume, Buchungen und Menschen. Es ist nicht der Veranstalter Ihrer Events und keine Partei einer Buchung oder Vereinbarung zwischen Ihrem Zentrum und den Gruppen, die es beherbergt.',
      },
      {
        title: 'Ihr Konto',
        body: 'Sie melden sich mit Ihrem Sneat-Konto an. Behalten Sie Ihre Anmeldedaten für sich — Sie sind für das verantwortlich, was unter Ihrem Konto geschieht, und Sie können jederzeit gehen und Ihre Daten mitnehmen.',
      },
      {
        title: 'Faire Nutzung',
        body: 'Nutzen Sie es nicht für etwas Illegales und missbrauchen Sie es nicht. Missbrauch des Dienstes oder seine Nutzung, um anderen zu schaden, kann zur Sperrung eines Kontos führen.',
      },
      {
        title: 'Keine Garantien, und Dinge ändern sich',
        body: 'Es wird wie besehen bereitgestellt. Es kann fehlerhaft oder nicht verfügbar sein, Funktionen können sich ändern, und wesentliche Änderungen dieser Bedingungen kündigen wir an, statt die Seite still zu ersetzen.',
      },
    ],
    early: {
      title: 'Dies ist eine frühe Version der Seite',
      body: 'NoticeBoard.cc befindet sich in aktiver Entwicklung, und diese Bedingungen werden sich bis zum Launch zu einer umfassenderen Vereinbarung entwickeln. Sie enthalten bewusst noch keine Angaben zu Rechtsträger, Gerichtsstand oder Haftung — dafür braucht es eine echte Rechtsperson und einen Anwalt, keine Vorlage. Fragen in der Zwischenzeit? Erreichen Sie uns über die',
      linkLabel: 'Sneat-Plattform',
    },
    back: '← Zurück zur Startseite',
  },

  langLabel: 'Sprache',

  a11y: {
    skipToContent: 'Zum Inhalt springen',
    primaryNav: 'Hauptnavigation',
    brandHome: 'NoticeBoard.cc — Startseite',
    productNav: 'Produkt',
    moreNav: 'Mehr',
  },
};
