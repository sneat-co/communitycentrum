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
    brand: 'NoticeBoard.cc',
    headline: 'Prowadź swoje centrum społecznościowe w',
    headlineAccent: 'jednym miejscu.',
    lede: 'NoticeBoard.cc łączy Twój kalendarz, sale i rezerwacje z ludźmi, organizacjami, zajęciami i lokalnymi zawodami, które napędzają Twoje centrum.',
    navCta: 'Zaloguj się',
    navCtaShort: 'Zaloguj się',
    ctaPrimary: 'Rozpocznij',
    ctaSecondary: 'Zobacz, jak to działa',
    microcopy: '🗓️ Kalendarz, sale i rezerwacje w jednym miejscu · 🔒 Dane należą do Twojego centrum · 🆓 Bezpłatnie na etapie wczesnego dostępu',
    seoTitle: 'NoticeBoard.cc — prowadź swoje centrum społecznościowe w jednym miejscu.',
    seoDescription:
      'NoticeBoard.cc łączy kalendarz, sale, rezerwacje, ludzi, zajęcia i lokalne zawody Twojego centrum społecznościowego w jednym miejscu.',
  },

  nav: [
    { label: 'Jak to działa', href: '#how-it-works' },
    { label: 'Funkcje', href: '#features' },
    { label: 'Cennik', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'Jak to działa',
    title: 'Od konfiguracji do pełnego sezonu',
    steps: [
      { icon: '🏢', title: 'Utwórz swoje centrum', text: 'Zarejestruj swoje centrum społecznościowe i zyskaj wspólną przestrzeń dla zespołu.' },
      { icon: '🗓️', title: 'Dodaj sale i kalendarz', text: 'Wprowadź swoje sale, studia i pokoje spotkań oraz zbierz wszystkie wydarzenia w jednym kalendarzu.' },
      { icon: '✅', title: 'Otwórz rezerwacje', text: 'Pozwól grupom i mieszkańcom zgłaszać zapotrzebowanie na salę lub termin.' },
      { icon: '🤝', title: 'Prowadź sezon', text: 'Trzymaj ludzi, zajęcia i lokalne zawody w jednym miejscu.' },
    ],
  },

  features: {
    eyebrow: 'Funkcje',
    title: 'Co możesz zrobić już dziś — i co nadchodzi',
    items: [
      {
        icon: '🗓️',
        title: 'Wspólny kalendarz',
        examples:
          'Wszystkie zajęcia, wydarzenia i rezerwacje sal w jednym kalendarzu widocznym dla całego centrum.',
        status: 'live',
        href: '/app/login',
        cta: 'Otwórz',
      },
      {
        icon: '🏛️',
        title: 'Sale',
        examples:
          'Wprowadź swoje sale, studia, pokoje spotkań i kuchnię — z pojemnością i wyposażeniem w jednym miejscu.',
        status: 'live',
        href: '/app/login',
        cta: 'Otwórz',
      },
      {
        icon: '👥',
        title: 'Ludzie i organizacje',
        examples:
          'Trzymaj razem członków, wolontariuszy, prowadzących zajęcia i lokalne grupy jako kontakty Twojego centrum.',
        status: 'live',
        href: '/app/login',
        cta: 'Otwórz',
      },
      {
        icon: '📋',
        title: 'Rezerwacje',
        examples:
          'Pozwól grupom i mieszkańcom zgłaszać zapotrzebowanie na salę lub termin i potwierdzaj rezerwacje bez zbędnej wymiany wiadomości.',
        status: 'soon',
      },
      {
        icon: '🎈',
        title: 'Zajęcia społecznościowe',
        examples:
          'Organizuj kluby, zajęcia i wydarzenia społecznościowe i informuj wszystkich na bieżąco.',
        status: 'soon',
      },
      {
        icon: '🏆',
        title: 'Lokalne zawody',
        examples:
          'Prowadź lokalne ligi i zawody w tym samym miejscu, w którym zarządzasz centrum.',
        status: 'soon',
      },
    ],
  },

  why: {
    eyebrow: 'Dlaczego NoticeBoard.cc',
    title: 'Jeden dom dla całego centrum',
    tiles: [
      { icon: '🗂️', title: 'Jedno miejsce zamiast pięciu arkuszy' },
      { icon: '🤝', title: 'Stworzone dla centrów społecznościowych' },
      { icon: '🔒', title: 'Dane należą do Twojego centrum' },
    ],
  },

  pricing: {
    eyebrow: 'Cennik',
    title: 'Bezpłatnie na etapie wczesnego dostępu',
    note: 'NoticeBoard.cc jest bezpłatny na etapie wczesnego dostępu. Zanim to się zmieni, wprowadzimy jasny, przyjazny dla społeczności cennik — bez niespodzianek.',
    cta: 'Rozpocznij',
  },

  ctaBand: {
    title: 'Gotowy, by prowadzić centrum w jednym miejscu?',
    text: 'Skonfiguruj swoje centrum społecznościowe w kilka minut — start jest bezpłatny.',
    cta: 'Rozpocznij',
  },

  footer: {
    tagline: 'Prowadź swoje centrum społecznościowe w jednym miejscu.',
    productTitle: 'Produkt',
    product: [
      { label: 'Jak to działa', href: '#how-it-works' },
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
