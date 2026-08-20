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
    brand: 'NoticeBoard.cc',
    headline: 'Verwalten Sie Ihr Gemeindezentrum an',
    headlineAccent: 'einem Ort.',
    lede: 'NoticeBoard.cc bringt Ihren Kalender, Ihre Räume und Buchungen zusammen mit den Menschen, Organisationen, Aktivitäten und lokalen Wettbewerben, die Ihr Zentrum am Laufen halten.',
    navCta: 'Anmelden',
    navCtaShort: 'Anmelden',
    ctaPrimary: 'Loslegen',
    ctaSecondary: 'So funktioniert’s',
    microcopy: '🗓️ Kalender, Räume und Buchungen an einem Ort · 🔒 Ihr Zentrum besitzt seine Daten · 🆓 Kostenlos im Early Access',
    seoTitle: 'NoticeBoard.cc — verwalten Sie Ihr Gemeindezentrum an einem Ort.',
    seoDescription:
      'NoticeBoard.cc bringt Kalender, Räume, Buchungen, Menschen, Aktivitäten und lokale Wettbewerbe Ihres Gemeindezentrums an einem Ort zusammen.',
  },

  nav: [
    { label: 'So funktioniert’s', href: '#how-it-works' },
    { label: 'Funktionen', href: '#features' },
    { label: 'Preise', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'So funktioniert’s',
    title: 'Von der Einrichtung bis zur ganzen Saison',
    steps: [
      { icon: '🏢', title: 'Zentrum anlegen', text: 'Registrieren Sie Ihr Gemeindezentrum und erhalten Sie einen gemeinsamen Bereich für Ihr Team.' },
      { icon: '🗓️', title: 'Räume & Kalender hinzufügen', text: 'Erfassen Sie Ihre Säle, Studios und Besprechungsräume und bringen Sie alle Termine in einen Kalender.' },
      { icon: '✅', title: 'Buchungen öffnen', text: 'Lassen Sie Gruppen und Bewohner einen Raum oder Termin anfragen.' },
      { icon: '🤝', title: 'Die Saison führen', text: 'Behalten Sie Menschen, Aktivitäten und lokale Wettbewerbe an einem Ort.' },
    ],
  },

  features: {
    eyebrow: 'Funktionen',
    title: 'Was heute schon möglich ist — und was noch kommt',
    items: [
      {
        icon: '🗓️',
        title: 'Gemeinsamer Kalender',
        examples:
          'Jeder Kurs, jede Veranstaltung und jede Saalbuchung in einem Kalender, den das ganze Zentrum sehen kann.',
        status: 'live',
        href: '/app/login',
        cta: 'Öffnen',
      },
      {
        icon: '🏛️',
        title: 'Räume',
        examples:
          'Erfassen Sie Ihre Säle, Studios, Besprechungsräume und Küche — mit Kapazität und Ausstattung an einem Ort.',
        status: 'live',
        href: '/app/login',
        cta: 'Öffnen',
      },
      {
        icon: '👥',
        title: 'Menschen & Organisationen',
        examples:
          'Führen Sie Mitglieder, Ehrenamtliche, Kursleiter und lokale Gruppen als Kontakte Ihres Zentrums zusammen.',
        status: 'live',
        href: '/app/login',
        cta: 'Öffnen',
      },
      {
        icon: '📋',
        title: 'Buchungen',
        examples:
          'Lassen Sie Gruppen und Bewohner einen Raum oder Termin anfragen und bestätigen Sie Buchungen ohne langes Hin und Her.',
        status: 'soon',
      },
      {
        icon: '🎈',
        title: 'Gemeinschaftsaktivitäten',
        examples:
          'Organisieren Sie Clubs, Kurse und Gemeinschaftsaktivitäten und halten Sie alle auf dem Laufenden.',
        status: 'soon',
      },
      {
        icon: '🏆',
        title: 'Lokale Wettbewerbe',
        examples:
          'Führen Sie lokale Ligen und Wettbewerbe an demselben Ort, an dem Sie Ihr Zentrum verwalten.',
        status: 'soon',
      },
    ],
  },

  why: {
    eyebrow: 'Warum NoticeBoard.cc',
    title: 'Ein Zuhause für das ganze Zentrum',
    tiles: [
      { icon: '🗂️', title: 'Ein Ort statt fünf Tabellen' },
      { icon: '🤝', title: 'Gemacht für Gemeindezentren' },
      { icon: '🔒', title: 'Ihr Zentrum besitzt seine Daten' },
    ],
  },

  pricing: {
    eyebrow: 'Preise',
    title: 'Kostenlos im Early Access',
    note: 'NoticeBoard.cc ist kostenlos, solange wir im Early Access sind. Bevor sich das ändert, führen wir eine klare, gemeinschaftsfreundliche Preisgestaltung ein — ohne Überraschungen.',
    cta: 'Loslegen',
  },

  ctaBand: {
    title: 'Bereit, Ihr Zentrum an einem Ort zu verwalten?',
    text: 'Richten Sie Ihr Gemeindezentrum in wenigen Minuten ein — der Einstieg ist kostenlos.',
    cta: 'Loslegen',
  },

  footer: {
    tagline: 'Verwalten Sie Ihr Gemeindezentrum an einem Ort.',
    productTitle: 'Produkt',
    product: [
      { label: 'So funktioniert’s', href: '#how-it-works' },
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
