// Seed rooms for the NoticeBoard.cc Rooms section. These are in-code constants
// only — NOT persisted data. Real rooms are modelled as Assetus `dwelling`
// assets (see README "reused-extension inventory"); the `assetSubtype` here
// records the intended Assetus mapping so the eventual wiring is unambiguous.
export interface ICommunitycentrumRoom {
  readonly id: string;
  /**
   * English FALLBACK name only. The UI renders the localised room name via
   * CommunitycentrumLanguageService.roomName(id), keyed on `id` (which matches
   * the Copy `rooms` keys).
   */
  readonly name: string;
  /** Assetus `dwelling` subtype this room maps to once wired to Assetus. */
  readonly assetSubtype: string;
  /** Illustrative capacity — not a persisted/bookable value yet. */
  readonly capacity: number;
}

export const COMMUNITYCENTRUM_ROOMS: readonly ICommunitycentrumRoom[] = [
  { id: 'main-hall', name: 'Main Hall', assetSubtype: 'warehouse', capacity: 200 },
  { id: 'sports-hall', name: 'Sports Hall', assetSubtype: 'warehouse', capacity: 120 },
  { id: 'meeting-room', name: 'Meeting Room', assetSubtype: 'office', capacity: 12 },
  { id: 'classroom', name: 'Classroom', assetSubtype: 'office', capacity: 30 },
  { id: 'kitchen', name: 'Kitchen', assetSubtype: 'utility', capacity: 8 },
  { id: 'studio', name: 'Studio', assetSubtype: 'shop', capacity: 20 },
];

export const findCommunitycentrumRoom = (
  id: string | null,
): ICommunitycentrumRoom | undefined =>
  COMMUNITYCENTRUM_ROOMS.find((room) => room.id === id);
