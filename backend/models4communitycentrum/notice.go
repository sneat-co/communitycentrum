package models4communitycentrum

import (
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/strongo/validation"
)

// NoticeStatus is the lifecycle state of a NoticeBoard.cc notice.
type NoticeStatus string

const (
	// NoticeStatusPublished is the default status: shown on the board.
	NoticeStatusPublished NoticeStatus = "published"
	// NoticeStatusArchived is excluded from the default board render but the
	// document is kept, never deleted -- see SetNoticeStatus.
	NoticeStatusArchived NoticeStatus = "archived"
)

// IsValidNoticeStatus reports whether s is one of the known notice statuses.
func IsValidNoticeStatus(s NoticeStatus) bool {
	switch s {
	case NoticeStatusPublished, NoticeStatusArchived:
		return true
	default:
		return false
	}
}

// Wire field names -- the serialized contract between the Go writer and the
// JavaScript reader (spec/plans/notices-v1.md's wire-names table). A Go
// struct tag is a string literal and CANNOT reference a constant, so these do
// not generate NoticeDbo's tags below -- they are the independently declared
// expected values TestNoticeDbo_FirestoreTagsMatchTheWireContract compares
// the parsed tags against: edit a tag and that test fails; edit a constant
// and it fails too. Any Go-side caller (Task 7's preflight, a future TS
// constant's Go-side counterpart) should use these instead of retyping a
// field name.
const (
	NoticeFieldTitle        = "title"
	NoticeFieldBody         = "body"
	NoticeFieldAuthorID     = "authorID"
	NoticeFieldCreatedAt    = "createdAt"
	NoticeFieldUpdatedAt    = "updatedAt"
	NoticeFieldLastEditedBy = "lastEditedBy"
	NoticeFieldPinnedUntil  = "pinnedUntil"
	NoticeFieldStatus       = "status"
)

// Content caps, counted in RUNES (not bytes) because Title/Body may contain
// multi-byte characters -- 4,000 runes of CJK or emoji is up to 16,000 UTF-8
// bytes. See api4communitycentrum.maxNoticeRequestBytes for the corresponding
// HTTP body-size cap, which must stay large enough that the verifier never
// rejects a legitimate multi-byte payload before Validate() gets to judge it.
const (
	MaxNoticeTitleRunes = 140
	MaxNoticeBodyRunes  = 4000
)

// NoticeDbo is the cc-owned Firestore document for a NoticeBoard.cc notice,
// stored at /spaces/{spaceID}/ext/communitycentrum/notices/{noticeID} -- the
// first record this otherwise-compositional product owns outright (every
// other model in this package is a thin view or spec over another
// extension's data).
//
// Every field carries BOTH a json and a firestore tag with the SAME value.
// dalgo2firestore hands this struct to the Firestore client unmodified, and
// that client honours ONLY the firestore tag -- an untagged field would be
// stored under its Go field name, silently breaking the Angular client's
// query (it filters on the wire name "status"). This dual-tag shape follows
// the fleet's Firestore-DBO convention: sneat-core-modules'
// invitus/dbo4invitus/invite_dbo.go and gametable's
// models4gametable/floor_plan_models.go (VenueFloorPlanDbo).
//
// AuthorID/CreatedAt are set once, at creation, and never move again;
// UpdatedAt/LastEditedBy are stamped by the server on every mutating call
// (facade4communitycentrum) so an edit or an archive is attributable to
// whoever actually made it, which is what makes REQ:pin-and-lifecycle's
// "kept ... for audit" an actual audit trail rather than just a status flag.
// Both pairs are additive to the Source Feature's original field list --
// see spec/plans/notices-v1.md Task 1 and its Open Questions.
type NoticeDbo struct {
	Title        string       `json:"title" firestore:"title"`
	Body         string       `json:"body" firestore:"body"`
	AuthorID     string       `json:"authorID" firestore:"authorID"`
	CreatedAt    time.Time    `json:"createdAt" firestore:"createdAt"`
	UpdatedAt    *time.Time   `json:"updatedAt,omitempty" firestore:"updatedAt,omitempty"`
	LastEditedBy string       `json:"lastEditedBy,omitempty" firestore:"lastEditedBy,omitempty"`
	PinnedUntil  *time.Time   `json:"pinnedUntil,omitempty" firestore:"pinnedUntil,omitempty"`
	Status       NoticeStatus `json:"status" firestore:"status"`
}

// Validate enforces the stored caps -- Title <= MaxNoticeTitleRunes and Body
// <= MaxNoticeBodyRunes, each counted independently in runes -- a non-blank
// Title, and a known Status. Called server-side on every write
// (facade4communitycentrum), so an over-cap, blank-titled or unknown-status
// notice never reaches Firestore.
//
// This raises validation.NewErrBadRecordFieldValue -- a STORED-document
// error, matching invite_dbo.go's own DBO convention -- which is the correct
// classification when this fires from inside facade4communitycentrum's
// updateNotice core (a server-data fault, since a well-formed HTTP caller
// never reaches here with bad input: the request DTOs in notice_requests.go
// catch the same conditions first, as bad-REQUEST errors, before the facade
// is ever called). See titleExceedsCap/bodyExceedsCap/titleIsBlank below,
// which the DTOs reuse so the numbers and the blank rule live in exactly one
// place. Fixed in the review round (MB-1/SF-1, PR #42): this used to be the
// ONLY place these checks lived, and the DTOs delegated to it wholesale,
// which meant every violation surfaced as a bad-record error even from an
// ordinary HTTP request body -- and httpserver.HandleError's
// validation.IsBadRequestError check does not match a bad-record error, so
// an over-cap Title from a real member 500'd instead of 400ing.
func (v *NoticeDbo) Validate() error {
	if titleIsBlank(v.Title) {
		return validation.NewErrBadRecordFieldValue("title", "must not be blank")
	}
	if message, exceeds := titleExceedsCap(v.Title); exceeds {
		return validation.NewErrBadRecordFieldValue("title", message)
	}
	if message, exceeds := bodyExceedsCap(v.Body); exceeds {
		return validation.NewErrBadRecordFieldValue("body", message)
	}
	if !IsValidNoticeStatus(v.Status) {
		return validation.NewErrBadRecordFieldValue("status", "unknown value: "+string(v.Status))
	}
	return nil
}

// titleIsBlank reports whether title is empty once leading/trailing
// whitespace is trimmed. A notice's Title is always required -- create and
// edit alike (SF-1: "a notice can be created blank" and "a PUT that omits a
// field silently blanks it" were both found true in the review round). The
// value itself is never force-trimmed by this package; only the blankness
// check trims, matching RoomAssetSpec.Validate()'s own check-only-don't-mutate
// convention.
func titleIsBlank(title string) bool {
	return strings.TrimSpace(title) == ""
}

// titleExceedsCap and bodyExceedsCap check ONLY the rune caps
// (MaxNoticeTitleRunes/MaxNoticeBodyRunes), independent of any required-ness
// rule and independent of which error flavor the caller needs.
// NoticeDbo.Validate() above wraps a positive result as
// validation.NewErrBadRecordFieldValue (a stored document is invalid);
// notice_requests.go's request DTOs wrap the SAME check as
// validation.NewErrBadRequestFieldValue (the caller's input is invalid) --
// so the two cap numbers, and the message they produce, live in exactly one
// place and the two call sites cannot silently drift on the number while
// disagreeing only on which error flavor wraps it.
func titleExceedsCap(title string) (message string, exceeds bool) {
	if runes := utf8.RuneCountInString(title); runes > MaxNoticeTitleRunes {
		return fmt.Sprintf("must be at most %d characters, got %d", MaxNoticeTitleRunes, runes), true
	}
	return "", false
}

func bodyExceedsCap(body string) (message string, exceeds bool) {
	if runes := utf8.RuneCountInString(body); runes > MaxNoticeBodyRunes {
		return fmt.Sprintf("must be at most %d characters, got %d", MaxNoticeBodyRunes, runes), true
	}
	return "", false
}
