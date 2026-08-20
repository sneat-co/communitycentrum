/**
 * The landing's photographs, in one typed registry.
 *
 * Why a registry rather than importing each JPEG where it is used: the alt text
 * is part of the photograph, not part of the layout. Keeping the two together
 * means a photo swap is one edit here, and it makes an untranslated or missing
 * alt obvious at review time instead of buried in markup.
 *
 * THE RULE, carried over from ToGethered: the subject is always the community,
 * never the software. No screenshots, no device mockups, no stock handshakes.
 * A room earns its photograph by being *used*, not by being an empty interior —
 * `mainHall` is the one exception, and its emptiness is the point.
 *
 * Sourcing and licences: ../../PHOTO_CREDITS.md.
 */
import heroSeatedExercise from '../assets/photos/hero-seated-exercise.jpg';
import bandAroundTheTable from '../assets/photos/band-around-the-table.jpg';
import bandArtClass from '../assets/photos/band-art-class.jpg';
import roomMainHall from '../assets/photos/room-main-hall.jpg';
import roomSportsHall from '../assets/photos/room-sports-hall.jpg';
import roomStudio from '../assets/photos/room-studio.jpg';
import roomClassroom from '../assets/photos/room-classroom.jpg';
import roomMeetingRoom from '../assets/photos/room-meeting-room.jpg';
import roomKitchen from '../assets/photos/room-kitchen.jpg';

export interface Photo {
  src: ImageMetadata;
  alt: string;
}

/**
 * Alt text is English-only for now, and that is a known gap rather than an
 * oversight: this landing publishes four locales, and a screen-reader user on
 * /pl/ currently hears these descriptions in English. Moving them into the Copy
 * contract is the fix — deliberately deferred so the visual redesign lands as
 * one reviewable change. See README "Known integration gaps".
 */
export const photos = {
  /*
   * The LCP image. Chosen for what it is as much as how it looks: a seated
   * exercise class, mid-movement, in a hall with a wooden floor and stacking
   * chairs. That is a real Tuesday morning on a real centre's timetable. The
   * left third is calm enough to carry the headline at every breakpoint.
   */
  hero: {
    src: heroSeatedExercise,
    alt: 'A seated exercise class in a community hall, arms raised mid-movement',
  },
  aroundTheTable: {
    src: bandAroundTheTable,
    alt: 'A group sitting around a table in a bright hall, talking with a member of centre staff',
  },
  artClass: {
    src: bandArtClass,
    alt: 'Someone painting at an easel in a light-filled art class',
  },

  /*
   * The six seeded room types from the app (Main Hall, Sports Hall, Meeting
   * Room, Classroom, Kitchen, Studio). Keep this list and the room copy in
   * step — the gallery pairs them by key.
   */
  mainHall: {
    src: roomMainHall,
    alt: 'Stacking chairs in a shaft of light across the marked floor of an empty hall',
  },
  sportsHall: {
    src: roomSportsHall,
    alt: 'An indoor sports hall with a polished wooden floor and a basketball hoop',
  },
  meetingRoom: {
    src: roomMeetingRoom,
    alt: 'A small group around a table with a laptop and notebooks',
  },
  classroom: {
    src: roomClassroom,
    alt: 'Children around a low table making things together in a bright craft room',
  },
  kitchen: {
    src: roomKitchen,
    alt: 'Volunteers sorting food into crates on a trestle table',
  },
  studio: {
    src: roomStudio,
    alt: 'A yoga class of mixed ages holding a pose on mats in a studio',
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof photos;
