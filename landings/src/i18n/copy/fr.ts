/**
 * French copy.
 *
 * Two rules worth keeping:
 *  - Translate the prose, not the wayfinding. `site.brand` is a brand name and
 *    stays Latin (NoticeBoard.cc). Menu labels that match the app stay as the
 *    app shows them until the app itself is localised.
 *  - French runs longer than English. `site.navCtaShort` exists for exactly
 *    this reason; check the header at 360px before you ship a long one.
 */
import type { Copy } from './types';

export const fr: Copy = {
  site: {
    brand: 'NoticeBoard',
    tld: '.cc',
    headlineBefore: 'Gérez votre',
    headlineAccent: 'centre communautaire',
    headlineAfter: 'en un seul endroit.',
    lede: 'NoticeBoard.cc réunit votre calendrier, vos salles et vos réservations avec les personnes, organisations, activités et compétitions locales qui font vivre votre centre.',
    navCta: 'Se connecter',
    navCtaShort: 'Connexion',
    ctaPrimary: 'Commencer',
    ctaSecondary: 'Voir comment ça marche',
    microcopy: 'Calendrier, salles et réservations réunis · Vos données appartiennent à votre centre · Garantie satisfait ou remboursé 30 jours',
    seoTitle: 'NoticeBoard.cc — gérez votre centre communautaire en un seul endroit.',
    seoDescription:
      'NoticeBoard.cc réunit le calendrier, les salles, les réservations, les personnes, les activités et les compétitions locales de votre centre communautaire en un seul endroit.',
  },

  nav: [
    { label: 'Comment ça marche', href: '#how-it-works' },
    { label: 'Salles', href: '#rooms' },
    { label: 'Fonctionnalités', href: '#features' },
    { label: 'Tarifs', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'Comment ça marche',
    title: 'De la mise en place à une saison complète',
    steps: [
      { title: 'Créez votre centre', text: 'Enregistrez votre centre communautaire et obtenez un espace partagé pour votre équipe.' },
      { title: 'Ajoutez vos salles et votre calendrier', text: 'Répertoriez vos salles, studios et salles de réunion, et regroupez tous les événements dans un seul calendrier.' },
      { title: 'Ouvrez les réservations', text: 'Permettez aux groupes et aux habitants de demander une salle ou un créneau.' },
      { title: 'Faites vivre la saison', text: 'Gardez les personnes, les activités et les compétitions locales en un seul endroit.' },
    ],
  },

  week: {
    eyebrow: 'Une semaine partagée',
    title: 'Cette semaine au centre',
    rows: [
      { day: 'Lun', time: '09:30', what: 'Gym sur chaise', room: 'Grande salle' },
      { day: 'Mar', time: '18:00', what: 'Club de badminton', room: 'Salle de sport' },
      { day: 'Mer', time: '10:00', what: 'Groupe petite enfance', room: 'Studio' },
      { day: 'Jeu', time: '19:30', what: 'Conseil de quartier', room: 'Salle de réunion' },
      { day: 'Sam', time: '09:00', what: 'Marché de producteurs', room: 'Grande salle', highlight: true },
    ],
    roomLabel: 'Salle',
    note: 'Une semaine d’exemple, pas celle d’un vrai centre — mais c’est bien l’idée : chaque réservation, chaque cours et chaque salle au même endroit, visibles par toute l’équipe.',
  },

  rooms: {
    eyebrow: 'Salles',
    title: 'Toutes vos salles à louer, sur une seule liste',
    lede: 'Répertoriez vos salles, studios et salles de réunion avec leur capacité et leurs équipements — le calendrier et les réservations s’appuient ensuite sur cette même liste.',
    items: [
      { photo: 'mainHall', name: 'Grande salle', detail: 'Votre plus grand espace — marchés, fêtes, spectacles.' },
      { photo: 'sportsHall', name: 'Salle de sport', detail: 'Terrains, clubs et rencontres de championnat.' },
      { photo: 'studio', name: 'Studio', detail: 'Yoga, danse et tout ce qui demande un plancher souple.' },
      { photo: 'meetingRoom', name: 'Salle de réunion', detail: 'Commissions, cours particuliers et petits groupes.' },
      { photo: 'classroom', name: 'Salle d’activités', detail: 'Loisirs créatifs, cours et activités pour enfants.' },
      { photo: 'kitchen', name: 'Cuisine', detail: 'Repas partagés, traiteur et permanences de bénévoles.' },
    ],
    note: 'Ces six types de salles sont créés pour vous à l’ouverture d’un centre. Renommez-les, supprimez-les ou ajoutez les vôtres.',
  },

  bands: {
    one: 'Une salle est occupée six soirs par semaine. Son planning ne devrait pas tenir dans la tête d’une seule personne.',
    two: 'Ceux qui font tourner le centre savent déjà ce qui s’y passe. Tous les autres doivent demander.',
  },

  features: {
    eyebrow: 'Fonctionnalités',
    title: 'Ce que vous pouvez faire dès aujourd’hui — et ce qui arrive',
    items: [
      {
        icon: 'calendar',
        title: 'Calendrier partagé',
        examples:
          'Chaque cours, événement et réservation de salle sur un seul calendrier visible par tout le centre.',
        status: 'live',
        href: '/app/login',
        cta: 'Ouvrir',
      },
      {
        icon: 'rooms',
        title: 'Salles',
        examples:
          'Répertoriez vos salles, studios, salles de réunion et cuisine — avec capacité et équipements réunis en un seul endroit.',
        status: 'live',
        href: '/app/login',
        cta: 'Ouvrir',
      },
      {
        icon: 'people',
        title: 'Personnes et organisations',
        examples:
          'Regroupez membres, bénévoles, animateurs et associations locales en tant que contacts de votre centre.',
        status: 'live',
        href: '/app/login',
        cta: 'Ouvrir',
      },
      {
        icon: 'bookings',
        title: 'Réservations',
        examples:
          'Permettez aux groupes et aux habitants de demander une salle ou un créneau, et confirmez les réservations sans allers-retours interminables.',
        status: 'soon',
      },
      {
        icon: 'activities',
        title: 'Activités communautaires',
        examples:
          'Organisez clubs, cours et activités communautaires, et tenez tout le monde informé.',
        status: 'soon',
      },
      {
        icon: 'trophy',
        title: 'Compétitions locales',
        examples:
          'Organisez des ligues et compétitions locales depuis l’endroit même où vous gérez votre centre.',
        status: 'soon',
      },
    ],
    liveLabel: 'Disponible',
    soonLabel: 'Bientôt',
    roadmapLabel: 'Au programme',
  },

  why: {
    eyebrow: 'Pourquoi NoticeBoard.cc',
    title: 'Un seul foyer pour tout le centre',
    tiles: [
      { icon: 'stack', title: 'Un seul endroit, pas cinq tableurs' },
      { icon: 'community', title: 'Conçu pour les centres communautaires' },
      { icon: 'lock', title: 'Vos données appartiennent à votre centre' },
    ],
  },

  pricing: {
    eyebrow: 'Tarifs',
    title: 'Un seul tarif pour tout le centre',
    note: 'Toutes les fonctionnalités, toute votre équipe, un seul abonnement — NoticeBoard.cc se facture par centre, pas par utilisateur.',
    tiers: [
      {
        id: 'monthly',
        name: 'Mensuel',
        price: '15 $/mois',
        priceNote: 'Facturé chaque mois',
        features: [
          'Tout NoticeBoard.cc',
          'Toute votre équipe, sans frais par utilisateur',
          'Garantie satisfait ou remboursé 30 jours',
        ],
        ctaLabel: 'Commencer',
      },
      {
        id: 'yearly',
        name: 'Annuel',
        price: '99 $/an',
        priceNote: 'Soit 8,25 $ par mois',
        features: [
          'Tout NoticeBoard.cc',
          'Toute votre équipe, sans frais par utilisateur',
          'Garantie satisfait ou remboursé 90 jours',
        ],
        badge: 'Économisez 81 $ par an',
        featured: true,
        ctaLabel: 'Commencer',
      },
    ],
  },
  ctaBand: {
    title: 'Prêt à gérer votre centre en un seul endroit ?',
    text: 'Mettez votre centre en place en quelques minutes — avec une garantie satisfait ou remboursé de 30 jours.',
    cta: 'Commencer',
  },

  footer: {
    tagline: 'Gérez votre centre communautaire en un seul endroit.',
    productTitle: 'Produit',
    product: [
      { label: 'Comment ça marche', href: '#how-it-works' },
      { label: 'Salles', href: '#rooms' },
      { label: 'Fonctionnalités', href: '#features' },
      { label: 'Tarifs', href: '#pricing' },
      { label: 'Se connecter', href: '/app/login' },
    ],
    moreTitle: 'Plus',
    more: [
      { label: 'Confidentialité', href: '/privacy' },
      { label: 'Conditions', href: '/terms' },
    ],
    legal: { before: 'construit sur la ', link: 'plateforme Sneat', after: '.' },
  },

  privacyPage: {
    seoTitle: 'Confidentialité — NoticeBoard.cc',
    seoDescription:
      'Comment NoticeBoard.cc traite les informations de votre centre communautaire : confidentialité avant tout, vos données appartiennent à votre centre.',
    eyebrow: 'Confidentialité',
    title: 'Les informations de votre centre, traitées avec soin',
    lede: 'NoticeBoard.cc est l’endroit où un centre communautaire conserve son calendrier, ses salles, ses réservations et ses personnes. Voici comment nous traitons ces informations.',
    sections: [
      {
        title: 'Vos données appartiennent à votre centre',
        body: 'Les informations que vous ajoutez appartiennent à votre centre — vous pouvez les consulter, les modifier et les supprimer à tout moment, et elles ne sont jamais vendues.',
      },
      {
        title: 'Confidentialité dès la conception',
        body: 'Nous ne collectons que ce qui est nécessaire pour faire fonctionner votre centre : vos identifiants de connexion, ainsi que le calendrier, les salles, les réservations et les contacts que vous choisissez d’ajouter.',
      },
    ],
    early: {
      title: 'Ceci est une page provisoire',
      body: 'NoticeBoard.cc est en développement actif. Cette page deviendra une politique de confidentialité complète d’ici son lancement. Des questions en attendant ? Contactez-nous via la',
      linkLabel: 'plateforme Sneat',
    },
    back: '← Retour à l’accueil',
  },

  termsPage: {
    seoTitle: 'Conditions — NoticeBoard.cc',
    seoDescription:
      'Les règles d’utilisation de NoticeBoard.cc : ce que vous acceptez, et ce que nous vous devons.',
    eyebrow: 'Conditions',
    title: 'Les règles du jeu',
    lede: 'L’accord en langage clair pour utiliser NoticeBoard.cc afin de gérer votre centre communautaire — ce que vous acceptez, et ce que nous vous devons en retour.',
    updated: 'Dernière mise à jour : 20 août 2026',
    sections: [
      {
        title: 'Ce que c’est, et ce que ce n’est pas',
        body: 'NoticeBoard.cc est un outil pour gérer un centre communautaire — son calendrier, ses salles, ses réservations et ses personnes. Ce n’est pas l’organisateur de vos événements, ni une partie à une quelconque réservation ou arrangement entre votre centre et les groupes qu’il accueille.',
      },
      {
        title: 'Votre compte',
        body: 'Vous vous connectez avec votre compte Sneat. Gardez vos identifiants de connexion pour vous-même — vous êtes responsable de ce qui se passe sous votre compte, et vous pouvez partir quand vous le souhaitez en emportant vos données avec vous.',
      },
      {
        title: 'Usage loyal',
        body: 'Ne l’utilisez pas à des fins illégales, et n’en abusez pas. Un usage abusif du service, ou son utilisation pour nuire à autrui, peut entraîner la suspension d’un compte.',
      },
      {
        title: 'Aucune garantie, et tout peut changer',
        body: 'Il est fourni tel quel. Il peut comporter des erreurs ou être indisponible, les fonctionnalités peuvent évoluer, et nous signalerons les changements importants de ces conditions plutôt que de modifier la page en silence.',
      },
    ],
    early: {
      title: 'Ceci est une page provisoire',
      body: 'NoticeBoard.cc est en développement actif, et ces conditions deviendront un accord plus complet d’ici son lancement. Elles ne comportent volontairement encore aucune clause d’entité juridique, de juridiction ou de responsabilité — cela nécessite une véritable entité et un avocat, pas un modèle type. Des questions en attendant ? Contactez-nous via la',
      linkLabel: 'plateforme Sneat',
    },
    back: '← Retour à l’accueil',
  },

  langLabel: 'Langue',

  a11y: {
    skipToContent: 'Aller au contenu',
    primaryNav: 'Principale',
    brandHome: 'NoticeBoard.cc — accueil',
    productNav: 'Produit',
    moreNav: 'Plus',
  },
};
