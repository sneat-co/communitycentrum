/**
 * German copy. Translated against en.ts.
 *
 * "Backed by <Extension>" is rendered as "Basiert auf …"; roadmap subtitles use
 * "Geplant: …". Extension and brand names are kept as-is.
 */
import type { Copy } from './types';

export const de: Copy = {
  common: {
    back: 'Zurück',
    capacity: 'Kapazität',
    availability: 'Verfügbarkeit',
    today: 'Heute',
    loading: 'Wird geladen…',
    language: 'Sprache',
    space: 'Bereich',
    upToPeople: 'Bis zu {n} Personen',
    localeDatesNote: 'Datum und Uhrzeit werden in der gewählten Sprache angezeigt.',
  },

  nav: {
    dashboard: 'Übersicht',
    calendar: 'Kalender',
    rooms: 'Räume',
    bookings: 'Buchungen',
    contacts: 'Kontakte',
    activities: 'Aktivitäten',
    competitions: 'Wettbewerbe',
  },

  rooms: {
    'main-hall': 'Große Halle',
    'sports-hall': 'Sporthalle',
    'meeting-room': 'Besprechungsraum',
    classroom: 'Unterrichtsraum',
    kitchen: 'Küche',
    studio: 'Studio',
  },

  pages: {
    dashboard: {
      title: 'Übersicht',
      cardTitle: 'Ihr Gemeinschaftszentrum',
      subtitle: 'NoticeBoard.cc',
      lead: 'Verwalten Sie Ihr Gemeinschaftszentrum an einem Ort — Kalender, Räume, Buchungen, Personen und Gemeinschaftsaktivitäten. Wählen Sie unten einen Bereich.',
    },

    calendar: {
      title: 'Kalender',
      cardTitle: 'Zentrumskalender',
      subtitle: 'Basiert auf Calendarius',
      lead: 'Der Zeitplan des Gemeinschaftszentrums — Kurse, Veranstaltungen und wiederkehrende Termine — mit der Wiederholungs-Engine von Calendarius.',
      note: 'Die Einbindung der Terminliste und des Editors von Calendarius wartet auf die Anbindung seines Vertragsdienstes an NoticeBoard.cc. Datum und Uhrzeit werden in der gewählten Sprache angezeigt.',
    },

    rooms: {
      title: 'Räume',
      cardTitle: 'Räume des Zentrums',
      subtitle: 'Basiert auf Assetus',
      leadBefore: 'Die buchbaren Räume des Zentrums, modelliert als Assetus-Ressourcen ',
      leadAfter: '. Wählen Sie einen Raum, um die Details zu sehen.',
      note: 'Die folgenden Räume sind Beispieldaten; echte Räume werden aus Assetus geladen, sobald dessen Ressourcendienst angebunden ist.',
    },

    room: {
      fallbackTitle: 'Raum',
      subtitle: 'Basiert auf Assetus',
      mappingLabel: 'Assetus-Zuordnung',
      note: 'Ausstattung, Verfügbarkeit und Buchungen erscheinen, sobald dieser Raum eine echte Assetus-Ressource mit einem Calendarius-Kalender ist. Uhrzeiten werden in der gewählten Sprache angezeigt.',
      notFound: 'Raum nicht gefunden.',
    },

    bookings: {
      title: 'Buchungen',
      cardTitle: 'Raumbuchungen',
      subtitle: 'Geplant: Bookius',
      lead: 'Lassen Sie Mitglieder Räume und Ressourcen für einen Zeitraum reservieren.',
      note: 'Das Datenmodell von Bookius existiert, aber seine Backend-Endpunkte sind noch Platzhalter — es werden noch keine Buchungen erstellt. Als bekannte Lücke erfasst. Die Uhrzeiten der Zeitfenster werden in der gewählten Sprache angezeigt.',
      comingSoon: 'Demnächst',
    },

    contacts: {
      title: 'Kontakte',
      cardTitle: 'Personen und Organisationen',
      subtitle: 'Basiert auf Contactus',
      lead: 'Mitglieder, Personal, Kursleiter und Partnerorganisationen des Zentrums — mit der produktiven Contactus-Erweiterung.',
      note: 'Contactus-Rollen sind gruppenbezogen (Mitglied / Kunde). Eine eigene Aufteilung nach Kursleitern / Organisationen würde eine Anpassung erfordern und ist als bekannte Lücke erfasst.',
    },

    activities: {
      title: 'Aktivitäten',
      cardTitle: 'Gemeinschaftsaktivitäten',
      subtitle: 'Geplant: ToGethered',
      lead: 'Wochenplan, feste Gruppen und das Schwarze Brett der Gemeinschaft.',
      note: 'Nutzt das Modell regularActivities, regularOccurrences und regularNotices von ToGethered. Die ToGethered-Oberfläche ist ein früher Entwurf, daher ist dieser Bereich ein Platzhalter im Fahrplan. Als bekannte Lücke erfasst.',
      comingSoon: 'Demnächst',
    },

    competitions: {
      title: 'Wettbewerbe',
      cardTitle: 'Lokale Wettbewerbe',
      subtitle: 'Geplant: Competios',
      lead: 'Organisieren und verfolgen Sie lokale Wettbewerbe und Turniere im Zentrum.',
      note: 'Competios hat eine funktionierende Oberfläche, ist aber eine eigenständige Anwendung und noch keine komponierbare Sneat-Erweiterung. Dieser Bereich ist ein Platzhalter im Fahrplan, bis diese Bibliothek extrahiert ist. Als bekannte Lücke erfasst.',
      comingSoon: 'Demnächst',
    },
  },
};
