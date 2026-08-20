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
    brand: 'NoticeBoard.cc',
    headline: 'Gérez votre centre communautaire en',
    headlineAccent: 'un seul endroit.',
    lede: 'NoticeBoard.cc réunit votre calendrier, vos salles et vos réservations avec les personnes, organisations, activités et compétitions locales qui font vivre votre centre.',
    navCta: 'Se connecter',
    navCtaShort: 'Connexion',
    ctaPrimary: 'Commencer',
    ctaSecondary: 'Voir comment ça marche',
    microcopy: '🗓️ Calendrier, salles et réservations réunis · 🔒 Vos données appartiennent à votre centre · 🆓 Gratuit pendant l’accès anticipé',
    seoTitle: 'NoticeBoard.cc — gérez votre centre communautaire en un seul endroit.',
    seoDescription:
      'NoticeBoard.cc réunit le calendrier, les salles, les réservations, les personnes, les activités et les compétitions locales de votre centre communautaire en un seul endroit.',
  },

  nav: [
    { label: 'Comment ça marche', href: '#how-it-works' },
    { label: 'Fonctionnalités', href: '#features' },
    { label: 'Tarifs', href: '#pricing' },
  ],

  howItWorks: {
    eyebrow: 'Comment ça marche',
    title: 'De la mise en place à une saison complète',
    steps: [
      { icon: '🏢', title: 'Créez votre centre', text: 'Enregistrez votre centre communautaire et obtenez un espace partagé pour votre équipe.' },
      { icon: '🗓️', title: 'Ajoutez vos salles et votre calendrier', text: 'Répertoriez vos salles, studios et salles de réunion, et regroupez tous les événements dans un seul calendrier.' },
      { icon: '✅', title: 'Ouvrez les réservations', text: 'Permettez aux groupes et aux habitants de demander une salle ou un créneau.' },
      { icon: '🤝', title: 'Faites vivre la saison', text: 'Gardez les personnes, les activités et les compétitions locales en un seul endroit.' },
    ],
  },

  features: {
    eyebrow: 'Fonctionnalités',
    title: 'Ce que vous pouvez faire dès aujourd’hui — et ce qui arrive',
    items: [
      {
        icon: '🗓️',
        title: 'Calendrier partagé',
        examples:
          'Chaque cours, événement et réservation de salle sur un seul calendrier visible par tout le centre.',
        status: 'live',
        href: '/app/login',
        cta: 'Ouvrir',
      },
      {
        icon: '🏛️',
        title: 'Salles',
        examples:
          'Répertoriez vos salles, studios, salles de réunion et cuisine — avec capacité et équipements réunis en un seul endroit.',
        status: 'live',
        href: '/app/login',
        cta: 'Ouvrir',
      },
      {
        icon: '👥',
        title: 'Personnes et organisations',
        examples:
          'Regroupez membres, bénévoles, animateurs et associations locales en tant que contacts de votre centre.',
        status: 'live',
        href: '/app/login',
        cta: 'Ouvrir',
      },
      {
        icon: '📋',
        title: 'Réservations',
        examples:
          'Permettez aux groupes et aux habitants de demander une salle ou un créneau, et confirmez les réservations sans allers-retours interminables.',
        status: 'soon',
      },
      {
        icon: '🎈',
        title: 'Activités communautaires',
        examples:
          'Organisez clubs, cours et activités communautaires, et tenez tout le monde informé.',
        status: 'soon',
      },
      {
        icon: '🏆',
        title: 'Compétitions locales',
        examples:
          'Organisez des ligues et compétitions locales depuis l’endroit même où vous gérez votre centre.',
        status: 'soon',
      },
    ],
  },

  why: {
    eyebrow: 'Pourquoi NoticeBoard.cc',
    title: 'Un seul foyer pour tout le centre',
    tiles: [
      { icon: '🗂️', title: 'Un seul endroit, pas cinq tableurs' },
      { icon: '🤝', title: 'Conçu pour les centres communautaires' },
      { icon: '🔒', title: 'Vos données appartiennent à votre centre' },
    ],
  },

  pricing: {
    eyebrow: 'Tarifs',
    title: 'Gratuit pendant l’accès anticipé',
    note: 'NoticeBoard.cc est gratuit tant que nous sommes en accès anticipé. Nous mettrons en place une tarification claire et adaptée aux communautés avant que cela change — sans surprise.',
    cta: 'Commencer',
  },

  ctaBand: {
    title: 'Prêt à gérer votre centre en un seul endroit ?',
    text: 'Configurez votre centre communautaire en quelques minutes — c’est gratuit pour démarrer.',
    cta: 'Commencer',
  },

  footer: {
    tagline: 'Gérez votre centre communautaire en un seul endroit.',
    productTitle: 'Produit',
    product: [
      { label: 'Comment ça marche', href: '#how-it-works' },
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
