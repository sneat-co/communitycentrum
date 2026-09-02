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
      note: 'Termine können hier noch nicht angelegt oder bearbeitet werden — NoticeBoard.cc hat kein Termin-Formular. Datum und Uhrzeit werden in der gewählten Sprache angezeigt.',
      upcomingHeading: 'Anstehend',
      upcomingEmpty: 'Keine anstehenden Termine.',
      recurringHeading: 'Wochenplan',
      recurringEmpty: 'Noch kein wiederkehrender Zeitplan.',
      error: 'Kalender konnte nicht geladen werden.',
    },

    rooms: {
      title: 'Räume',
      cardTitle: 'Räume des Zentrums',
      subtitle: 'Basiert auf Assetus',
      leadBefore: 'Die buchbaren Räume des Zentrums, modelliert als Assetus-Ressourcen ',
      leadAfter: '. Wählen Sie einen Raum, um die Details zu sehen.',
      note: 'Räume werden hier nur angezeigt, nicht angelegt — das Hinzufügen und Bearbeiten von Räumen kommt mit der Arbeit an der Objekt-Ressource.',
      empty: 'Noch keine Räume erfasst.',
      emptyNote: 'Die Raumeinrichtung kommt mit der Arbeit an der Objekt-Ressource — hier gibt es noch keine Schaltfläche zum Anlegen.',
      error: 'Räume konnten nicht geladen werden.',
    },

    room: {
      fallbackTitle: 'Raum',
      subtitle: 'Basiert auf Assetus',
      mappingLabel: 'Assetus-Zuordnung',
      note: 'Ausstattung, Verfügbarkeit und Buchungen sind noch ein Entwurf — sie kommen mit der Arbeit an der Objekt-Ressource und den Buchungen.',
      notFound: 'Raum nicht gefunden.',
      error: 'Dieser Raum konnte nicht geladen werden.',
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
      empty: 'Noch keine Kontakte.',
      error: 'Kontakte konnten nicht geladen werden.',
    },

    activities: {
      title: 'Aktivitäten',
      cardTitle: 'Gemeinschaftsaktivitäten',
      subtitle: 'Geplant: ToGethered',
      lead: 'Wochenplan und feste Gruppen.',
      note: 'Basiert auf dem Modell regularActivities und regularOccurrences von ToGethered für den Wochenplan. Das regularNotices von ToGethered ist lediglich ein Marker dafür, dass einem Mitglied eine Benachrichtigung gesendet wurde, kein Ankündigungsinhalt — ein echtes Schwarzes Brett braucht ein eigenes, von NoticeBoard verwaltetes Modell, das separat geplant ist. Die ToGethered-Oberfläche ist ein früher Entwurf, daher ist dieser Bereich ein Platzhalter im Fahrplan. Als bekannte Lücke erfasst.',
      comingSoon: 'Demnächst',
      notices: {
        heading: 'Schwarzes Brett',
        empty: 'Noch keine Ankündigungen.',
        error: 'Ankündigungen konnten nicht geladen werden.',
        pinnedBadge: 'Angeheftet',
        statusPublished: 'Veröffentlicht',
        statusArchived: 'Archiviert',
        postAction: 'Ankündigung veröffentlichen',
        signInToPost: 'Anmelden, um eine Ankündigung zu veröffentlichen',
        editAction: 'Bearbeiten',
        archiveAction: 'Archivieren',
        restoreAction: 'Wiederherstellen',
        cancelAction: 'Abbrechen',
        saveAction: 'Speichern',
        titleLabel: 'Titel',
        bodyLabel: 'Text',
        pinToggleLabel: 'Diese Ankündigung anheften',
        pinUntilLabel: 'Angeheftet bis',
        titleTooLong: 'Der Titel darf höchstens {limit} Zeichen lang sein.',
        bodyTooLong: 'Der Text darf höchstens {limit} Zeichen lang sein.',
        titleRequired: 'Titel ist erforderlich.',
        writeUnavailable: 'Ankündigungen können für dieses Zentrum noch nicht veröffentlicht oder bearbeitet werden.',
        forbidden: 'Nur der Autor oder das Personal des Zentrums kann diese Ankündigung ändern.',
        notFound: 'Diese Ankündigung existiert nicht mehr.',
        writeNetworkError: 'Server konnte nicht erreicht werden. Bitte versuchen Sie es erneut.',
      },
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
