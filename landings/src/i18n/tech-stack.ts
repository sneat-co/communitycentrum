import type { LangCode } from './languages';

interface TechStackCopy {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  intro: string;
  siteTitle: string;
  siteText: string;
  productTitle: string;
  productText: string;
  toolsTitle: string;
  toolsText: string;
  related: string;
  relatedText: string;
  home: string;
  back: string;
  footerLabel: string;
}

export const techStackCopy: Record<LangCode, TechStackCopy> = {
  en: {
    title: 'How NoticeBoard is built | NoticeBoard.cc',
    description: 'How NoticeBoard.cc uses Astro, Sneat spaces and shared calendar, contact and room tools for community centres.',
    eyebrow: 'About NoticeBoard',
    h1: 'The tools behind a centre’s day',
    intro: 'A tech stack is the set of tools used to build and run a product. NoticeBoard.cc helps community centres keep rooms, activities and the people who run them in one shared picture.',
    siteTitle: 'This website',
    siteText: 'Astro and the shared Sneat site components build the public pages in four languages. Cloudflare serves the finished pages as static assets, so each centre can explain its work through a fast, shareable website.',
    productTitle: 'The product',
    productText: 'The staff app uses Angular and Ionic, with a thin Go backend for centre-specific work. Each centre is a Sneat space; its rooms, calendar and contacts connect through shared extension contracts instead of separate copies of those records.',
    toolsTitle: 'Our tools used here',
    toolsText: 'Sneat supplies the space and app foundation. NoticeBoard consumes Contactius for people, Calendarius for schedules and Assetus for rooms.',
    related: 'Related projects:',
    relatedText: 'GameTable applies a similar place-centred approach to game stores and clubs.',
    home: 'Home',
    back: '← Back to NoticeBoard',
    footerLabel: 'Tech stack',
  },
  pl: {
    title: 'Jak zbudowano NoticeBoard | NoticeBoard.cc',
    description: 'Jak NoticeBoard.cc łączy Astro, przestrzenie Sneat oraz wspólne narzędzia do kalendarza, kontaktów i pomieszczeń.',
    eyebrow: 'O NoticeBoard',
    h1: 'Narzędzia na co dzień centrum',
    intro: 'Stos technologiczny to zestaw narzędzi użytych do stworzenia i uruchomienia produktu. NoticeBoard.cc pomaga centrom społecznościowym łączyć informacje o salach, zajęciach i osobach, które je organizują.',
    siteTitle: 'Ta witryna',
    siteText: 'Astro i wspólne komponenty witryn Sneat tworzą publiczne strony w czterech językach. Cloudflare udostępnia gotowe strony jako statyczne pliki, dzięki czemu informacje o centrum łatwo otworzyć i udostępnić.',
    productTitle: 'Produkt',
    productText: 'Aplikacja dla personelu korzysta z Angulara i Ionic, a niewielki backend w Go obsługuje funkcje centrum. Każde centrum jest przestrzenią Sneat; sale, kalendarz i kontakty są połączone przez wspólne kontrakty rozszerzeń.',
    toolsTitle: 'Nasze narzędzia użyte tutaj',
    toolsText: 'Sneat zapewnia model przestrzeni i podstawę aplikacji. NoticeBoard używa Contactius do danych osób, Calendarius do harmonogramów i Assetus do pomieszczeń.',
    related: 'Powiązane projekty:',
    relatedText: 'GameTable stosuje podobne podejście do sklepów z grami i klubów.',
    home: 'Strona główna',
    back: '← Wróć do NoticeBoard',
    footerLabel: 'Technologie',
  },
  fr: {
    title: 'Comment NoticeBoard est construit | NoticeBoard.cc',
    description: 'Comment NoticeBoard.cc associe Astro, les espaces Sneat et des outils partagés pour les calendriers, contacts et salles.',
    eyebrow: 'À propos de NoticeBoard',
    h1: 'Les outils derrière la vie du centre',
    intro: 'Une pile technique est l’ensemble des outils utilisés pour créer et faire fonctionner un produit. NoticeBoard.cc aide les centres communautaires à relier les salles, les activités et les personnes qui les organisent.',
    siteTitle: 'Ce site web',
    siteText: 'Astro et les composants de site partagés de Sneat créent les pages publiques en quatre langues. Cloudflare sert ces pages comme fichiers statiques, faciles à ouvrir et à partager.',
    productTitle: 'Le produit',
    productText: 'L’application de l’équipe utilise Angular et Ionic, avec un petit backend Go pour les besoins propres au centre. Chaque centre est un espace Sneat ; ses salles, son calendrier et ses contacts restent reliés par des contrats d’extension partagés.',
    toolsTitle: 'Nos outils utilisés ici',
    toolsText: 'Sneat fournit le modèle d’espace et la base de l’application. NoticeBoard utilise Contactius pour les personnes, Calendarius pour les horaires et Assetus pour les salles.',
    related: 'Projets liés :',
    relatedText: 'GameTable applique une approche centrée sur le lieu aux boutiques de jeux et aux clubs.',
    home: 'Accueil',
    back: '← Retour à NoticeBoard',
    footerLabel: 'Technologies',
  },
  de: {
    title: 'So ist NoticeBoard gebaut | NoticeBoard.cc',
    description: 'Wie NoticeBoard.cc Astro, Sneat-Spaces und gemeinsame Werkzeuge für Kalender, Kontakte und Räume verbindet.',
    eyebrow: 'Über NoticeBoard',
    h1: 'Die Werkzeuge hinter dem Alltag im Zentrum',
    intro: 'Ein Tech-Stack ist die Sammlung von Werkzeugen, mit denen ein Produkt gebaut und betrieben wird. NoticeBoard.cc hilft Gemeindezentren, Räume, Aktivitäten und die Menschen dahinter zusammenzuführen.',
    siteTitle: 'Diese Website',
    siteText: 'Astro und gemeinsame Sneat-Site-Komponenten erstellen die öffentlichen Seiten in vier Sprachen. Cloudflare liefert die fertigen Seiten als statische Dateien aus, damit Informationen zum Zentrum schnell erreichbar und teilbar sind.',
    productTitle: 'Das Produkt',
    productText: 'Die Mitarbeiter-App verwendet Angular und Ionic; ein schlankes Go-Backend übernimmt zentrumsspezifische Aufgaben. Jedes Zentrum ist ein Sneat-Space. Räume, Kalender und Kontakte werden über gemeinsame Erweiterungsverträge verbunden.',
    toolsTitle: 'Unsere hier verwendeten Werkzeuge',
    toolsText: 'Sneat stellt das Space-Modell und die App-Grundlage bereit. NoticeBoard nutzt Contactius für Personen, Calendarius für Termine und Assetus für Räume.',
    related: 'Verwandte Projekte:',
    relatedText: 'GameTable setzt einen ähnlichen ortsbezogenen Ansatz für Spieleläden und Clubs ein.',
    home: 'Startseite',
    back: '← Zurück zu NoticeBoard',
    footerLabel: 'Tech-Stack',
  },
};
