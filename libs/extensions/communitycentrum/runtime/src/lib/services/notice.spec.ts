import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  NOTICE_BODY_MAX_RUNES,
  NOTICE_FIELD_AUTHOR_ID,
  NOTICE_FIELD_BODY,
  NOTICE_FIELD_CREATED_AT,
  NOTICE_FIELD_LAST_EDITED_BY,
  NOTICE_FIELD_PINNED_UNTIL,
  NOTICE_FIELD_STATUS,
  NOTICE_FIELD_TITLE,
  NOTICE_FIELD_UPDATED_AT,
  NOTICE_STATUS_ARCHIVED,
  NOTICE_STATUS_PUBLISHED,
  NOTICE_TITLE_MAX_RUNES,
  runeLength,
} from './notice';

// Task 7 preflight check #4: the TS wire-name list must equal
// backend/models4communitycentrum/notice.go's exported NoticeField*
// constants character-for-character (see notice.go and notice_test.go's
// TestNoticeDbo_FirestoreTagsMatchTheWireContract, which pins the Go side by
// reflection). This is the TS-side half of that same regression guard: if
// either side's literal changes without the other, one of these two tests
// fails — see spec/plans/notices-v1.md's wire-names table and Task 7.
//
// FIXED (adversarial review round 1 on communitycentrum#44, SF-1): the test
// below this comment compares TS constants against literals HARD-CODED IN
// THIS FILE, not against the Go source — so a coherent Go-side rename
// (constant + `firestore` tag changed together, the normal way a rename
// happens) would pass both this test AND the Go side's own reflection test,
// and the board would render permanently empty in production with no error
// anywhere. Kept as a fast, dependency-free sanity check on the LITERALS
// themselves; the actual cross-language guard is the golden-file test below
// it, which reads backend/models4communitycentrum/testdata/notice-wire-fields.json
// — the SAME file `TestNoticeWireFieldsMatchGoldenFile`
// (notice_wire_fields_golden_test.go) reflects and asserts on the Go side.
describe('notice wire-name contract (Task 7 preflight check #4)', () => {
  it('matches backend/models4communitycentrum/notice.go NoticeField* constants', () => {
    expect({
      title: NOTICE_FIELD_TITLE,
      body: NOTICE_FIELD_BODY,
      authorID: NOTICE_FIELD_AUTHOR_ID,
      createdAt: NOTICE_FIELD_CREATED_AT,
      updatedAt: NOTICE_FIELD_UPDATED_AT,
      lastEditedBy: NOTICE_FIELD_LAST_EDITED_BY,
      pinnedUntil: NOTICE_FIELD_PINNED_UNTIL,
      status: NOTICE_FIELD_STATUS,
    }).toEqual({
      title: 'title',
      body: 'body',
      authorID: 'authorID',
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      lastEditedBy: 'lastEditedBy',
      pinnedUntil: 'pinnedUntil',
      status: 'status',
    });
  });

  it('matches notice.go NoticeStatusPublished/NoticeStatusArchived', () => {
    expect(NOTICE_STATUS_PUBLISHED).toBe('published');
    expect(NOTICE_STATUS_ARCHIVED).toBe('archived');
  });

  it('matches notice.go MaxNoticeTitleRunes/MaxNoticeBodyRunes', () => {
    expect(NOTICE_TITLE_MAX_RUNES).toBe(140);
    expect(NOTICE_BODY_MAX_RUNES).toBe(4000);
  });

  // THE cross-language guard (SF-1's fix): reads
  // backend/models4communitycentrum/testdata/notice-wire-fields.json — a file
  // TestNoticeWireFieldsMatchGoldenFile (Go) generates FROM NoticeDbo's
  // ACTUAL reflected `firestore` struct tags and asserts on every backend
  // test run. Unlike the test above (which only checks this file's OWN
  // literals against each other), this one fails if the Go struct's real
  // wire names ever move without the golden file — and therefore this TS
  // expectation — moving with them in the SAME change.
  it('matches the GOLDEN FILE backend/models4communitycentrum/testdata/notice-wire-fields.json — the actual reflected Go struct tags, not a Go constant', () => {
    const goldenPath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../../../../../../../backend/models4communitycentrum/testdata/notice-wire-fields.json',
    );
    const golden = JSON.parse(readFileSync(goldenPath, 'utf-8')) as Record<string, string>;

    expect(golden).toEqual({
      Title: NOTICE_FIELD_TITLE,
      Body: NOTICE_FIELD_BODY,
      AuthorID: NOTICE_FIELD_AUTHOR_ID,
      CreatedAt: NOTICE_FIELD_CREATED_AT,
      UpdatedAt: NOTICE_FIELD_UPDATED_AT,
      LastEditedBy: NOTICE_FIELD_LAST_EDITED_BY,
      PinnedUntil: NOTICE_FIELD_PINNED_UNTIL,
      Status: NOTICE_FIELD_STATUS,
    });
  });
});

describe('runeLength', () => {
  it('counts ASCII characters same as .length', () => {
    expect(runeLength('hello')).toBe(5);
  });

  it('counts a multi-byte emoji as ONE rune, unlike .length', () => {
    // U+1F600 GRINNING FACE is a single Unicode code point (one Go rune) but
    // two UTF-16 code units, so plain `.length` would over-count it to 2.
    const withEmoji = 'hi\u{1F600}';
    expect(withEmoji.length).toBe(4);
    expect(runeLength(withEmoji)).toBe(3);
  });

  it('counts CJK characters as one rune each', () => {
    expect(runeLength('你好')).toBe(2);
  });
});
