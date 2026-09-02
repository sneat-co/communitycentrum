/**
 * Polish copy. Translated against en.ts.
 *
 * Term choices worth noting: "Contacts" → "Kontakty" (people), not the Sneat Go
 * set's "Łączność" (which reads as "connectivity"); "Rooms" → "Sale" (halls);
 * "Activities" → "Zajęcia" (community classes); "Competitions" → "Zawody".
 */
import type { Copy } from './types';

export const pl: Copy = {
  common: {
    back: 'Wstecz',
    capacity: 'Pojemność',
    availability: 'Dostępność',
    today: 'Dzisiaj',
    loading: 'Ładowanie…',
    language: 'Język',
    space: 'Przestrzeń',
    upToPeople: 'Do {n} osób',
    localeDatesNote: 'Daty i godziny są wyświetlane w wybranym języku.',
  },

  nav: {
    dashboard: 'Panel',
    calendar: 'Kalendarz',
    rooms: 'Sale',
    bookings: 'Rezerwacje',
    contacts: 'Kontakty',
    activities: 'Zajęcia',
    competitions: 'Zawody',
  },

  rooms: {
    'main-hall': 'Sala główna',
    'sports-hall': 'Sala sportowa',
    'meeting-room': 'Sala konferencyjna',
    classroom: 'Sala lekcyjna',
    kitchen: 'Kuchnia',
    studio: 'Studio',
  },

  pages: {
    dashboard: {
      title: 'Panel',
      cardTitle: 'Twoje centrum społecznościowe',
      subtitle: 'NoticeBoard.cc',
      lead: 'Prowadź swoje centrum społecznościowe w jednym miejscu — kalendarz, sale, rezerwacje, osoby i zajęcia społecznościowe. Przejdź do sekcji poniżej.',
    },

    calendar: {
      title: 'Kalendarz',
      cardTitle: 'Kalendarz centrum',
      subtitle: 'Oparte na Calendarius',
      lead: 'Harmonogram centrum społecznościowego — zajęcia, wydarzenia i cykliczne spotkania — z wykorzystaniem silnika powtarzalności Calendarius.',
      note: 'Tworzenie i edytowanie wydarzeń nie jest tu jeszcze dostępne — NoticeBoard.cc nie ma formularza wydarzenia. Daty i godziny są wyświetlane w wybranym języku.',
      upcomingHeading: 'Nadchodzące',
      upcomingEmpty: 'Brak nadchodzących wydarzeń.',
      recurringHeading: 'Harmonogram tygodniowy',
      recurringEmpty: 'Brak jeszcze cyklicznego harmonogramu.',
      error: 'Nie udało się wczytać kalendarza.',
    },

    rooms: {
      title: 'Sale',
      cardTitle: 'Sale centrum',
      subtitle: 'Oparte na Assetus',
      leadBefore: 'Sale centrum dostępne do rezerwacji, modelowane jako zasoby Assetus ',
      leadAfter: '. Wybierz salę, aby zobaczyć szczegóły.',
      note: 'Sale są tu tylko odczytywane, nie tworzone — dodawanie i edycja sal zostaną wprowadzone razem z obsługą zasobu obiektu.',
      empty: 'Nie zarejestrowano jeszcze żadnych sal.',
      emptyNote: 'Konfiguracja sal zostanie wprowadzona razem z obsługą zasobu obiektu — nie ma tu jeszcze przycisku dodawania.',
      error: 'Nie udało się wczytać sal.',
    },

    room: {
      fallbackTitle: 'Sala',
      subtitle: 'Oparte na Assetus',
      mappingLabel: 'Mapowanie Assetus',
      note: 'Wyposażenie, dostępność i rezerwacje są na razie szkicem — pojawią się razem z obsługą zasobu obiektu i rezerwacji.',
      notFound: 'Nie znaleziono sali.',
      error: 'Nie udało się wczytać tej sali.',
    },

    bookings: {
      title: 'Rezerwacje',
      cardTitle: 'Rezerwacje sal',
      subtitle: 'Planowane: Bookius',
      lead: 'Pozwól członkom rezerwować sale i zasoby na wybrany przedział czasu.',
      note: 'Model danych Bookius istnieje, ale jego punkty końcowe backendu to wciąż zaślepki — rezerwacje nie są jeszcze tworzone. Odnotowane jako znana luka. Godziny przedziałów będą wyświetlane w wybranym języku.',
      comingSoon: 'Wkrótce',
    },

    contacts: {
      title: 'Kontakty',
      cardTitle: 'Osoby i organizacje',
      subtitle: 'Oparte na Contactus',
      lead: 'Członkowie, personel, instruktorzy i organizacje partnerskie centrum — z wykorzystaniem produkcyjnego rozszerzenia Contactus.',
      note: 'Role w Contactus są przypisane do grup (członek / klient). Osobny podział na instruktorów / organizacje wymagałby dostosowania i jest odnotowany jako znana luka.',
      empty: 'Brak kontaktów.',
      error: 'Nie udało się wczytać kontaktów.',
    },

    activities: {
      title: 'Zajęcia',
      cardTitle: 'Zajęcia społecznościowe',
      subtitle: 'Planowane: ToGethered',
      lead: 'Tygodniowy harmonogram i stałe grupy.',
      note: 'Oparte na modelu regularActivities i regularOccurrences z ToGethered na potrzeby tygodniowego harmonogramu. regularNotices z ToGethered to znacznik wysłania powiadomienia dla danego członka, a nie treść ogłoszenia — prawdziwa społecznościowa tablica ogłoszeń wymaga własnego modelu należącego do NoticeBoard, planowanego osobno. Interfejs ToGethered to wczesny szkielet, więc ta sekcja to element planu rozwoju. Odnotowane jako znana luka.',
      comingSoon: 'Wkrótce',
      notices: {
        heading: 'Tablica ogłoszeń',
        empty: 'Brak ogłoszeń.',
        error: 'Nie udało się wczytać ogłoszeń.',
        pinnedBadge: 'Przypięte',
        statusPublished: 'Opublikowane',
        statusArchived: 'Zarchiwizowane',
        postAction: 'Dodaj ogłoszenie',
        signInToPost: 'Zaloguj się, aby dodać ogłoszenie',
        editAction: 'Edytuj',
        archiveAction: 'Archiwizuj',
        restoreAction: 'Przywróć',
        cancelAction: 'Anuluj',
        saveAction: 'Zapisz',
        titleLabel: 'Tytuł',
        bodyLabel: 'Treść',
        pinToggleLabel: 'Przypnij to ogłoszenie',
        pinUntilLabel: 'Przypięte do',
        titleTooLong: 'Tytuł może mieć maksymalnie {limit} znaków.',
        bodyTooLong: 'Treść może mieć maksymalnie {limit} znaków.',
        titleRequired: 'Tytuł jest wymagany.',
        writeUnavailable: 'Dodawanie i edytowanie ogłoszeń nie jest jeszcze dostępne dla tego centrum.',
        forbidden: 'Tylko autor ogłoszenia lub personel centrum może je zmienić.',
        notFound: 'To ogłoszenie już nie istnieje.',
        writeNetworkError: 'Nie udało się połączyć z serwerem. Spróbuj ponownie.',
      },
    },

    competitions: {
      title: 'Zawody',
      cardTitle: 'Lokalne zawody',
      subtitle: 'Planowane: Competios',
      lead: 'Organizuj i śledź lokalne zawody i turnieje w centrum.',
      note: 'Competios ma działający interfejs, ale jest samodzielną aplikacją, która nie jest jeszcze komponowalnym rozszerzeniem Sneat. Ta sekcja to element planu rozwoju do czasu wyodrębnienia tej biblioteki. Odnotowane jako znana luka.',
      comingSoon: 'Wkrótce',
    },
  },
};
