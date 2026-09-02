/**
 * French copy. Translated against en.ts.
 *
 * "Backed by <Extension>" is rendered as "Propulsé par …"; roadmap subtitles use
 * "Prévu : …". Extension and brand names are kept as-is.
 */
import type { Copy } from './types';

export const fr: Copy = {
  common: {
    back: 'Retour',
    capacity: 'Capacité',
    availability: 'Disponibilité',
    today: "Aujourd'hui",
    loading: 'Chargement…',
    language: 'Langue',
    space: 'Espace',
    upToPeople: "Jusqu'à {n} personnes",
    localeDatesNote: 'Les dates et heures sont affichées dans la langue choisie.',
  },

  nav: {
    dashboard: 'Tableau de bord',
    calendar: 'Calendrier',
    rooms: 'Salles',
    bookings: 'Réservations',
    contacts: 'Contacts',
    activities: 'Activités',
    competitions: 'Compétitions',
  },

  rooms: {
    'main-hall': 'Grande salle',
    'sports-hall': 'Salle de sport',
    'meeting-room': 'Salle de réunion',
    classroom: 'Salle de classe',
    kitchen: 'Cuisine',
    studio: 'Studio',
  },

  pages: {
    dashboard: {
      title: 'Tableau de bord',
      cardTitle: 'Votre centre communautaire',
      subtitle: 'NoticeBoard.cc',
      lead: 'Gérez votre centre communautaire au même endroit — calendrier, salles, réservations, personnes et activités communautaires. Accédez à une section ci-dessous.',
    },

    calendar: {
      title: 'Calendrier',
      cardTitle: 'Calendrier du centre',
      subtitle: 'Propulsé par Calendarius',
      lead: 'Le programme du centre communautaire — cours, événements et activités récurrentes — grâce au moteur de récurrence Calendarius.',
      note: "La création et la modification d'événements ne sont pas encore possibles ici — NoticeBoard.cc n'a pas de formulaire d'événement. Les dates et heures sont affichées dans la langue choisie.",
      upcomingHeading: 'À venir',
      upcomingEmpty: 'Aucun événement à venir.',
      recurringHeading: 'Programme hebdomadaire',
      recurringEmpty: 'Aucun programme récurrent pour le moment.',
      error: 'Échec du chargement du calendrier.',
    },

    rooms: {
      title: 'Salles',
      cardTitle: 'Salles du centre',
      subtitle: 'Propulsé par Assetus',
      leadBefore: 'Les espaces réservables du centre, modélisés comme des ressources Assetus ',
      leadAfter: '. Sélectionnez une salle pour voir ses détails.',
      note: "Les salles sont seulement consultées ici, pas créées — l'ajout et la modification des salles arriveront avec le chantier de la ressource du site.",
      empty: 'Aucune salle enregistrée pour le moment.',
      emptyNote: "La configuration des salles arrivera avec le chantier de la ressource du site — il n'y a pas encore de bouton d'ajout ici.",
      error: 'Échec du chargement des salles.',
    },

    room: {
      fallbackTitle: 'Salle',
      subtitle: 'Propulsé par Assetus',
      mappingLabel: 'Correspondance Assetus',
      note: "Les équipements, la disponibilité et les réservations sont à l'état d'ébauche — ils arriveront avec le chantier de la ressource du site et des réservations.",
      notFound: 'Salle introuvable.',
      error: 'Échec du chargement de cette salle.',
    },

    bookings: {
      title: 'Réservations',
      cardTitle: 'Réservations de salles',
      subtitle: 'Prévu : Bookius',
      lead: 'Permettez aux membres de réserver des salles et des ressources pour un créneau horaire.',
      note: "Le modèle de données Bookius existe, mais ses points de terminaison backend sont encore des ébauches — aucune réservation n'est encore créée. Suivi comme une lacune connue. Les horaires des créneaux seront affichés dans la langue choisie.",
      comingSoon: 'Bientôt disponible',
    },

    contacts: {
      title: 'Contacts',
      cardTitle: 'Personnes et organisations',
      subtitle: 'Propulsé par Contactus',
      lead: "Membres, personnel, instructeurs et organisations partenaires du centre — grâce à l'extension de production Contactus.",
      note: 'Les rôles Contactus sont définis par groupe (membre / client). Une répartition dédiée instructeurs / organisations nécessiterait une personnalisation et est suivie comme une lacune connue.',
      empty: 'Aucun contact pour le moment.',
      error: 'Échec du chargement des contacts.',
    },

    activities: {
      title: 'Activités',
      cardTitle: 'Activités communautaires',
      subtitle: 'Prévu : ToGethered',
      lead: 'Programme hebdomadaire et groupes réguliers.',
      note: "Basé sur le modèle regularActivities et regularOccurrences de ToGethered pour le programme hebdomadaire. Le regularNotices de ToGethered est un marqueur d'envoi de notification par membre, pas un contenu d'affichage — un véritable tableau d'affichage communautaire nécessite son propre modèle détenu par NoticeBoard, prévu séparément. L'interface ToGethered est une ébauche préliminaire, cette section est donc un espace réservé de la feuille de route. Suivi comme une lacune connue.",
      comingSoon: 'Bientôt disponible',
      notices: {
        heading: "Tableau d'affichage",
        empty: 'Aucune annonce pour le moment.',
        error: 'Échec du chargement des annonces.',
        pinnedBadge: 'Épinglée',
        statusPublished: 'Publiée',
        statusArchived: 'Archivée',
        postAction: 'Publier une annonce',
        signInToPost: 'Connectez-vous pour publier une annonce',
        editAction: 'Modifier',
        archiveAction: 'Archiver',
        restoreAction: 'Restaurer',
        cancelAction: 'Annuler',
        saveAction: 'Enregistrer',
        titleLabel: 'Titre',
        bodyLabel: 'Contenu',
        pinToggleLabel: 'Épingler cette annonce',
        pinUntilLabel: "Épinglée jusqu'au",
        titleTooLong: 'Le titre ne doit pas dépasser {limit} caractères.',
        bodyTooLong: 'Le contenu ne doit pas dépasser {limit} caractères.',
        titleRequired: 'Le titre est requis.',
        writeUnavailable: "La publication et la modification d'annonces ne sont pas encore disponibles pour ce centre.",
        forbidden: "Seuls l'auteur de l'annonce ou le personnel du centre peuvent la modifier.",
        notFound: "Cette annonce n'existe plus.",
        writeNetworkError: 'Impossible de contacter le serveur. Veuillez réessayer.',
      },
    },

    competitions: {
      title: 'Compétitions',
      cardTitle: 'Compétitions locales',
      subtitle: 'Prévu : Competios',
      lead: 'Organisez et suivez les compétitions et tournois locaux au centre.',
      note: "Competios dispose d'une interface fonctionnelle, mais c'est une application autonome qui n'est pas encore une extension Sneat composable. Cette section est un espace réservé de la feuille de route jusqu'à l'extraction de cette bibliothèque. Suivi comme une lacune connue.",
      comingSoon: 'Bientôt disponible',
    },
  },
};
