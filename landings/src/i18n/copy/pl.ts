/**
 * Polish copy.
 *
 * Two rules worth keeping:
 *  - Translate the prose, not the wayfinding. `site.brand` is a brand name and
 *    stays Latin (NoticeBoard.cc). Menu labels that match the app stay as the
 *    app shows them until the app itself is localised.
 *  - Polish runs longer than English. `site.navCtaShort` exists for exactly
 *    this reason; check the header at 360px before you ship a long one.
 */
import type { Copy } from './types';

export const pl: Copy = {
  site: {
    brand: 'NoticeBoard',
    tld: '.cc',
    headlineBefore: 'Prowadź swoje',
    headlineAccent: 'centrum społecznościowe',
    headlineAfter: 'nie będąc jego kalendarzem.',
    lede: 'Wynajem sal utrzymuje centrum przy życiu — a dziś każde „czy sala jest wolna?” musi przejść przez jedną osobę. NoticeBoard.cc zbiera Twoje sale i cały grafik w jednym kalendarzu dla całego zespołu, więc odpowiedź jest na ekranie, a nie w czyjejś głowie.',
    navCta: 'Zaloguj się',
    navCtaShort: 'Zaloguj',
    ctaPrimary: 'Rozpocznij',
    ctaSecondary: 'Zobacz, jak to działa',
    microcopy: 'Jeden wspólny kalendarz, już działa · Dane należą do Twojego centrum · 30 dni gwarancji zwrotu pieniędzy',
    seoTitle: 'NoticeBoard.cc — prowadź swoje centrum społecznościowe, nie będąc jego kalendarzem.',
    seoDescription:
      'Wynajem sal utrzymuje centrum, ale każde „czy jest wolna?” przechodzi przez jedną osobę. NoticeBoard.cc zbiera Twoje sale i cały grafik w jednym kalendarzu dla całego zespołu.',
  },

  nav: [
    { label: 'Jak to działa', href: '#how-it-works' },
    { label: 'Sale', href: '#rooms' },
    { label: 'Funkcje', href: '#features' },
    { label: 'Cennik', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'Rozwiązanie',
    title: 'Wyjmij terminarz z głowy jednej osoby',
    steps: [
      { title: 'Wpisz swoje sale raz', text: 'Sale, studia, pokoje spotkań i kuchnia — z pojemnością i wyposażeniem, na jednej liście, z której korzysta wszystko inne.' },
      { title: 'Każdy wynajem w jednym kalendarzu', text: 'Zajęcia, kluby, jednorazowe wynajmy i własne wydarzenia w jednym widoku dla całego zespołu.' },
      { title: '„Czy wolne?” przestaje wymagać Ciebie', text: 'Odpowie każdy z zespołu i każdy zobaczy luki warte zapełnienia — bez szukania osoby, która wie.' },
      { title: 'Wkrótce: niech społeczność pyta sama', text: 'Grupy same zgłaszają termin, a mieszkańcy widzą, co się dzieje, bez dzwonienia. Dla każdej sali decydujesz, czy rezerwacja potwierdza się od razu, czy trafia najpierw do Ciebie.' },
    ],
  },

  pain: {
    eyebrow: 'Problem',
    title: 'Brzmi znajomo?',
    notes: [
      '„Czy sala jest wolna 14-go?” — „Muszę sprawdzić i oddzwonić.”',
      '„W planie na ścianie joga. W terminarzu badminton.”',
      '„Przykro mi, ta sala została już komuś obiecana.”',
      '„Sala stała pusta we wtorek. Znowu.”',
      '„Może w poniedziałek? Osoby z terminarzem nie ma w tym tygodniu.”',
      '„Ile kosztuje sala i czy sobota jest wolna?” — pytanie po raz czwarty w tym tygodniu.',
      '„Rozstawiliśmy dwadzieścia krzeseł. Przyszło sześć osób.”',
      '„Przyszłabym — nie wiedziałam, że to się odbywa.”',
    ],
    conclusion: 'Żaden z tych problemów nie dotyczy budynku. To jeden problem: o tym, co dzieje się w Twoim centrum, wie zawsze tylko jedna osoba naraz. Godzina bez odpowiedzi to przychód, którego centrum nie zarobiło — a sala przygotowana na dwadzieścia osób, w której siedzą dwie, to wieczór, który ominął społeczność.',
  },

  week: {
    eyebrow: 'Jeden wspólny tydzień',
    title: 'Ten tydzień w centrum',
    rows: [
      { day: 'Pon', time: '09:30', what: 'Gimnastyka na siedząco', room: 'Sala główna' },
      { day: 'Wt', time: '18:00', what: 'Klub badmintona', room: 'Sala sportowa' },
      { day: 'Śr', time: '10:00', what: 'Grupa maluchów', room: 'Studio' },
      { day: 'Czw', time: '19:30', what: 'Rada osiedla', room: 'Pokój spotkań' },
      { day: 'Sob', time: '09:00', what: 'Targ rolniczy', room: 'Sala główna', highlight: true },
    ],
    roomLabel: 'Sala',
    note: 'To przykładowy tydzień, a nie tydzień prawdziwego centrum — ale taki jest zamysł: każda rezerwacja, każde zajęcia i każda sala w jednym miejscu, widoczne dla całego zespołu.',
  },

  rooms: {
    eyebrow: 'Sale',
    title: 'Wszystkie wynajmowane sale na jednej liście',
    lede: 'Wprowadź swoje sale, studia i pokoje spotkań wraz z pojemnością i wyposażeniem — a kalendarz i rezerwacje będą korzystać z tej samej listy.',
    items: [
      { photo: 'mainHall', name: 'Sala główna', detail: 'Największa przestrzeń — targi, spotkania, występy.' },
      { photo: 'sportsHall', name: 'Sala sportowa', detail: 'Korty, kluby i mecze ligowe.' },
      { photo: 'studio', name: 'Studio', detail: 'Joga, taniec i wszystko, co wymaga sprężystej podłogi.' },
      { photo: 'meetingRoom', name: 'Pokój spotkań', detail: 'Komisje, korepetycje i małe grupy.' },
      { photo: 'classroom', name: 'Sala zajęciowa', detail: 'Rękodzieło, kursy i zajęcia dla dzieci.' },
      { photo: 'kitchen', name: 'Kuchnia', detail: 'Wspólne posiłki, catering i dyżury wolontariuszy.' },
    ],
    note: 'Te sześć typów sal zostaje utworzonych przy zakładaniu centrum. Zmień im nazwy, usuń je lub dodaj własne.',
  },

  bands: {
    one: 'Sala jest zajęta sześć wieczorów w tygodniu. Jej grafik nie powinien istnieć tylko w czyjejś głowie.',
    two: 'Dwadzieścia krzeseł. Przyszły dwie osoby. Nie dlatego, że nikt nie chciał — dlatego, że nikt nie wiedział.',
  },

  features: {
    eyebrow: 'Funkcje',
    title: 'Co możesz zrobić już dziś — i co nadchodzi',
    items: [
      {
        icon: 'calendar',
        title: 'Wspólny kalendarz',
        examples:
          'Wszystkie zajęcia, wydarzenia i rezerwacje sal w jednym kalendarzu widocznym dla całego centrum.',
        status: 'live',
        href: '/app/login',
        cta: 'Otwórz',
      },
      {
        icon: 'rooms',
        title: 'Sale',
        examples:
          'Wprowadź swoje sale, studia, pokoje spotkań i kuchnię — z pojemnością i wyposażeniem w jednym miejscu.',
        status: 'live',
        href: '/app/login',
        cta: 'Otwórz',
      },
      {
        icon: 'people',
        title: 'Ludzie i organizacje',
        examples:
          'Trzymaj razem członków, wolontariuszy, prowadzących zajęcia i lokalne grupy jako kontakty Twojego centrum.',
        status: 'live',
        href: '/app/login',
        cta: 'Otwórz',
      },
      {
        icon: 'bookings',
        title: 'Rezerwacje',
        examples:
          'Pozwól grupom i mieszkańcom zgłaszać zapotrzebowanie na salę lub termin i potwierdzaj rezerwacje bez zbędnej wymiany wiadomości.',
        status: 'soon',
      },
      {
        icon: 'activities',
        title: 'Zajęcia społecznościowe',
        examples:
          'Organizuj kluby, zajęcia i wydarzenia społecznościowe i informuj wszystkich na bieżąco.',
        status: 'soon',
      },
      {
        icon: 'trophy',
        title: 'Lokalne zawody',
        examples:
          'Prowadź lokalne ligi i zawody w tym samym miejscu, w którym zarządzasz centrum.',
        status: 'soon',
      },
    ],
    liveLabel: 'Dostępne',
    soonLabel: 'Wkrótce',
    roadmapLabel: 'W planach',
  },

  why: {
    eyebrow: 'Co się zmienia',
    title: 'Co się zmienia, gdy terminarz jest wspólny',
    tiles: [
      { icon: 'calendar', title: 'Mniej pustych terminów' },
      { icon: 'people', title: 'Mniej telefonów do odbierania' },
      { icon: 'community', title: 'Odpowiedzi bez pytania' },
    ],
  },

  pricing: {
    eyebrow: 'Cennik',
    title: 'Jedna cena za całe centrum',
    note: 'Wszystkie funkcje, cały zespół, jedna subskrypcja — NoticeBoard.cc rozlicza się za centrum, a nie za osobę. W większości centrów jeden dodatkowy wynajem sali miesięcznie pokrywa to z nawiązką.',
    tiers: [
      {
        id: 'monthly',
        name: 'Miesięcznie',
        price: '15 $/mies.',
        priceNote: 'Rozliczane co miesiąc',
        features: [
          'Wszystko, co oferuje NoticeBoard.cc',
          'Cały zespół, bez opłat za osobę',
          '30 dni gwarancji zwrotu pieniędzy',
        ],
        ctaLabel: 'Rozpocznij',
      },
      {
        id: 'yearly',
        name: 'Rocznie',
        price: '99 $/rok',
        priceNote: 'To 8,25 $ miesięcznie',
        features: [
          'Wszystko, co oferuje NoticeBoard.cc',
          'Cały zespół, bez opłat za osobę',
          '90 dni gwarancji zwrotu pieniędzy',
        ],
        badge: 'Oszczędzasz 81 $ rocznie',
        featured: true,
        ctaLabel: 'Rozpocznij',
      },
    ],
  },
  ctaBand: {
    title: 'Gotowy, by prowadzić centrum w jednym miejscu?',
    text: 'Skonfiguruj swoje centrum w kilka minut — z 30-dniową gwarancją zwrotu pieniędzy.',
    cta: 'Rozpocznij',
  },

  footer: {
    tagline: 'Wyjmij terminarz z głowy jednej osoby.',
    productTitle: 'Produkt',
    product: [
      { label: 'Jak to działa', href: '#how-it-works' },
      { label: 'Sale', href: '#rooms' },
      { label: 'Funkcje', href: '#features' },
      { label: 'Cennik', href: '#pricing' },
      { label: 'Zaloguj się', href: '/app/login' },
    ],
    moreTitle: 'Więcej',
    more: [
      { label: 'Prywatność', href: '/privacy' },
      { label: 'Regulamin', href: '/terms' },
    ],
    legal: { before: 'zbudowane na ', link: 'platformie Sneat', after: '.' },
  },

  privacyPage: {
    seoTitle: 'Prywatność — NoticeBoard.cc',
    seoDescription:
      'Jak NoticeBoard.cc obchodzi się z informacjami Twojego centrum społecznościowego: prywatność przede wszystkim, dane należą do Twojego centrum.',
    eyebrow: 'Prywatność',
    title: 'Informacje Twojego centrum — traktowane z troską',
    lede: 'NoticeBoard.cc to miejsce, w którym centrum społecznościowe przechowuje kalendarz, sale, rezerwacje i ludzi. Oto jak obchodzimy się z tymi informacjami.',
    sections: [
      {
        title: 'Dane należą do Twojego centrum',
        body: 'Informacje, które dodajesz, należą do Twojego centrum — możesz je w każdej chwili przejrzeć, zaktualizować i usunąć, a my nigdy ich nie sprzedajemy.',
      },
      {
        title: 'Prywatność zaprojektowana od podstaw',
        body: 'Zbieramy tylko to, co potrzebne do prowadzenia Twojego centrum: dane logowania oraz kalendarz, sale, rezerwacje i kontakty, które sam(a) zdecydujesz się dodać.',
      },
    ],
    early: {
      title: 'To wczesna wersja strony',
      body: 'NoticeBoard.cc jest aktywnie rozwijany. Ta strona rozwinie się w pełną politykę prywatności wraz z premierą. Masz pytania w międzyczasie? Skontaktuj się z nami przez',
      linkLabel: 'platformę Sneat',
    },
    back: '← Powrót do strony głównej',
  },

  termsPage: {
    seoTitle: 'Regulamin — NoticeBoard.cc',
    seoDescription:
      'Zasady korzystania z NoticeBoard.cc: na co się zgadzasz i co jesteśmy Ci winni.',
    eyebrow: 'Regulamin',
    title: 'Zasady gry',
    lede: 'Zrozumiała umowa dotycząca korzystania z NoticeBoard.cc do prowadzenia centrum społecznościowego — na co się zgadzasz i co my zobowiązujemy się zapewnić w zamian.',
    updated: 'Ostatnia aktualizacja: 20 sierpnia 2026',
    sections: [
      {
        title: 'Czym to jest, a czym nie jest',
        body: 'NoticeBoard.cc to narzędzie do prowadzenia centrum społecznościowego — jego kalendarza, sal, rezerwacji i ludzi. Nie jest organizatorem Twoich wydarzeń ani stroną żadnej rezerwacji czy ustalenia między Twoim centrum a grupami, które ono gości.',
      },
      {
        title: 'Twoje konto',
        body: 'Logujesz się przy użyciu swojego konta Sneat. Zachowaj dane logowania dla siebie — odpowiadasz za to, co dzieje się na Twoim koncie, i możesz je zamknąć w dowolnym momencie, zabierając swoje dane ze sobą.',
      },
      {
        title: 'Uczciwe korzystanie',
        body: 'Nie używaj usługi do niczego niezgodnego z prawem i nie nadużywaj jej. Nadużycie usługi lub wykorzystanie jej do wyrządzania krzywdy innym może skutkować zawieszeniem konta.',
      },
      {
        title: 'Bez gwarancji, i wszystko się zmienia',
        body: 'Usługa jest dostarczana w stanie „takim, jaki jest”. Może zawierać błędy lub być niedostępna, funkcje mogą się zmieniać, a o istotnych zmianach tego regulaminu poinformujemy zamiast po cichu podmieniać stronę.',
      },
    ],
    early: {
      title: 'To wczesna wersja strony',
      body: 'NoticeBoard.cc jest aktywnie rozwijany, a ten regulamin rozwinie się w pełniejszą umowę wraz z premierą. Celowo nie zawiera on jeszcze zapisów o podmiocie prawnym, jurysdykcji ani odpowiedzialności — do tego potrzebna jest prawdziwa firma i prawnik, a nie szablon. Masz pytania w międzyczasie? Skontaktuj się z nami przez',
      linkLabel: 'platformę Sneat',
    },
    back: '← Powrót do strony głównej',
  },

  langLabel: 'Język',

  a11y: {
    skipToContent: 'Przejdź do treści',
    primaryNav: 'Główna',
    brandHome: 'NoticeBoard.cc — strona główna',
    productNav: 'Produkt',
    moreNav: 'Więcej',
  },
};
