import type { Timestamp } from 'firebase/firestore';

/**
 * Wire-name contract for NoticeBoard.cc's own `NoticeDbo` Firestore document
 * (`spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}`).
 *
 * These constants and `INoticeDbo`'s field names are the JS-side half of a
 * cross-language contract pinned in spec/plans/notices-v1.md's wire-names
 * table. `backend/models4communitycentrum/notice.go` writes this struct
 * straight to Firestore via dalgo2firestore, and the Firestore client honours
 * ONLY the Go `firestore` struct tag — an untagged/mistagged field is stored
 * under its Go field name instead, and the board would render permanently
 * empty with no error anywhere (the plan's "the silent failure is the wire
 * name, not the index" section). There is exactly ONE place in this repo
 * these values are declared — here — so notices.service.ts's query filter,
 * notice-write.service.ts's status values, and every component that reads a
 * notice field all import from this file rather than retyping a string
 * literal that could silently drift from it.
 *
 * `@sneat/extension-communitycentrum-contract` (the published TS contract
 * package) carries no Notice types as of v0.1.2 — checked at implementation
 * time by downloading and inspecting its `.d.ts`: it publishes only
 * `ICommunitycentrumService`/`ICommunitycentrumSection` (the nav-section
 * contract), nothing about notices — so this file is the "define ONE
 * constant mirrored from Go" fallback the plan's Task 8 anticipates, not an
 * oversight.
 *
 * Task 7 preflight check #4 diffed this file's wire-name list against
 * backend/models4communitycentrum/notice.go's exported `NoticeField*`
 * constants character-for-character; notice.spec.ts pins the same diff as an
 * ongoing regression guard (mirroring notice_test.go's own reflection test on
 * the Go side).
 */

// Wire field names — MUST equal backend/models4communitycentrum/notice.go's
// NoticeField* constants character-for-character.
export const NOTICE_FIELD_TITLE = 'title';
export const NOTICE_FIELD_BODY = 'body';
export const NOTICE_FIELD_AUTHOR_ID = 'authorID';
export const NOTICE_FIELD_CREATED_AT = 'createdAt';
export const NOTICE_FIELD_UPDATED_AT = 'updatedAt';
export const NOTICE_FIELD_LAST_EDITED_BY = 'lastEditedBy';
export const NOTICE_FIELD_PINNED_UNTIL = 'pinnedUntil';
export const NOTICE_FIELD_STATUS = 'status';

// Status values — MUST equal notice.go's NoticeStatusPublished/NoticeStatusArchived.
export const NOTICE_STATUS_PUBLISHED = 'published';
export const NOTICE_STATUS_ARCHIVED = 'archived';

export type NoticeStatus = typeof NOTICE_STATUS_PUBLISHED | typeof NOTICE_STATUS_ARCHIVED;

// Content caps — MUST equal notice.go's MaxNoticeTitleRunes/MaxNoticeBodyRunes.
// The HTTP request-size cap (api4communitycentrum.maxNoticeRequestBytes) is a
// SEPARATE, larger, byte-denominated number on the server; these two are the
// rune caps Validate() itself enforces, which is what the client blocks on
// before any round trip (Task 10, AC:oversized-title-or-body-is-refused-before-the-round-trip).
export const NOTICE_TITLE_MAX_RUNES = 140;
export const NOTICE_BODY_MAX_RUNES = 4000;

/**
 * The Firestore document shape a browser actually reads back — field names
 * verbatim from the wire-names table above. Optional fields mirror
 * `NoticeDbo`'s `omitempty` tags. `createdAt`/`updatedAt`/`pinnedUntil` are
 * native Firestore `Timestamp` values (this is what `time.Time` becomes when
 * dalgo2firestore hands it to the Firestore client — never a string here,
 * unlike the same field over the HTTP write responses, which JSON-encode it).
 */
export interface INoticeDbo {
  readonly title: string;
  readonly body: string;
  readonly authorID: string;
  readonly createdAt: Timestamp;
  readonly updatedAt?: Timestamp;
  readonly lastEditedBy?: string;
  readonly pinnedUntil?: Timestamp;
  readonly status: NoticeStatus;
}

/** A notice as rendered by the board: the document plus its Firestore id —
 * the storage KEY, never a field of `NoticeDbo` itself. */
export interface INoticeListItem extends INoticeDbo {
  readonly id: string;
}

/**
 * Counts Unicode code points, matching Go's `utf8.RuneCountInString` — NOT
 * `.length`, which counts UTF-16 code units and over-counts astral characters
 * (emoji, some CJK). Used for the client-side caps check so "at the limit" is
 * judged the same way the server judges it.
 */
export function runeLength(value: string): number {
  return Array.from(value).length;
}
