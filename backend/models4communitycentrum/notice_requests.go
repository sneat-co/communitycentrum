package models4communitycentrum

import (
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/strongo/validation"
)

// These request DTOs are the api4communitycentrum HTTP bodies -- json tags
// only, never firestore: unlike NoticeDbo they are never persisted, mirroring
// RoomAssetSpec's json-only shape (see notice.go's wire-names doc comment for
// why that split matters for NoticeDbo itself).
//
// Each Validate() reuses notice.go's shared titleIsBlank/titleExceedsCap/
// bodyExceedsCap helpers rather than retyping the blank rule or the
// 140/4,000-rune caps a second time, but wraps a violation as
// validation.NewErrBadRequestFieldValue -- a REQUEST error, not the
// NewErrBadRecordFieldValue NoticeDbo.Validate() itself raises. That
// distinction is load-bearing, not cosmetic: apicore.DecodeRequestBody hands
// a failed Validate() to httpserver.HandleError, which picks the HTTP status
// with validation.IsBadRequestError -- a predicate that does NOT match
// NewErrBadRecordFieldValue. Before this was fixed (review round, MB-1 on PR
// #42), these three types delegated straight to NoticeDbo.Validate(), so an
// ordinary over-cap Title from a real member came back as an HTTP 500 (plus
// a monitoring.CaptureError) instead of a 400 -- reproduced and measured by
// the reviewer, not merely reasoned about.

// CreateNoticeRequest is the POST .../notices body. AuthorID/CreatedAt are
// deliberately absent from this type: there is no field here a client could
// use to supply either, so facade4communitycentrum.CreateNotice's
// server-authoritative provenance is a structural guarantee, not a runtime
// strip.
//
// Title is always required (trimmed non-blank); Body may be empty. This
// asymmetry is deliberate (review round, SF-1's "decide Body" -- a prior
// version accepted `{}` as a valid create, producing a permanently blank
// card, since a notice can never be deleted): Title is the compact,
// scannable identifier every notice needs to exist as a notice at all ("Hall
// closed Friday", "AGM cancelled") and the board has nothing else to show
// for it if it is blank; Body is genuinely optional supporting detail -- a
// short announcement legitimately needs no elaboration, and REQ:content-caps
// never required Body to be non-empty.
type CreateNoticeRequest struct {
	Title string `json:"title"`
	Body  string `json:"body"`
}

// Validate makes CreateNoticeRequest a facade.Request, so
// apicore.VerifyAuthenticatedRequestAndDecodeBody rejects a blank or
// over-cap Title, or an over-cap Body, with a 400 before any handler code
// runs.
func (r *CreateNoticeRequest) Validate() error {
	if titleIsBlank(r.Title) {
		return validation.NewErrBadRequestFieldValue("title", "must not be blank")
	}
	if message, exceeds := titleExceedsCap(r.Title); exceeds {
		return validation.NewErrBadRequestFieldValue("title", message)
	}
	if message, exceeds := bodyExceedsCap(r.Body); exceeds {
		return validation.NewErrBadRequestFieldValue("body", message)
	}
	return nil
}

// UpdateNoticeRequest is the PUT .../notices/:noticeId body: a PARTIAL
// update of a notice's Title/Body/PinnedUntil (REQ:edit-and-pin-existing-notice).
//
// Semantics, field by field -- fixed in the review round (SF-1) after a
// PUT{} was found to silently blank an existing notice's Title/Body AND
// clear its pin, with a 200, because the original DTO used plain
// string/*time.Time fields with no way to tell "the caller omitted this
// field" from "the caller sent its zero value":
//
//   - Title: an ABSENT "title" key leaves the stored Title unchanged. A
//     PRESENT "title" key sets it -- but Title can never be blank (see
//     Validate()), so a present-and-blank "title" is REFUSED, not treated as
//     a clear (there is no legal "cleared" state for Title). A JSON `null`
//     for "title" is DELIBERATELY treated the same as an absent key -- not a
//     technical limitation (UnmarshalJSON below decodes through
//     map[string]json.RawMessage, which distinguishes "absent" from
//     "present-null" perfectly well), but a product choice: Title has no
//     legal cleared state, so a client sending `null` almost certainly means
//     "no change" rather than "please error", and treating it as unchanged
//     costs nothing since a blank/whitespace-only Title is refused anyway.
//   - Body: an ABSENT "body" key leaves the stored Body unchanged. A PRESENT
//     "body" key sets it, including to "" (Body, unlike Title, MAY be
//     empty -- see CreateNoticeRequest's doc comment). A JSON `null` for
//     "body" is likewise treated as "leave unchanged", for the same reason.
//   - PinnedUntil: an ABSENT "pinnedUntil" key leaves the pin unchanged. An
//     explicit JSON `null` CLEARS it -- REQ:edit-and-pin-existing-notice's
//     "cancel" case. A present timestamp sets or extends it. This is the one
//     field where "present but null" is a real, legal, distinct operation
//     from "absent".
//
// TitleSet/BodySet/PinnedUntilSet are populated by UnmarshalJSON, never by a
// caller constructing this struct directly outside of decoding a real
// request body (facade4communitycentrum.UpdateNoticeContentAndPin takes
// these three booleans explicitly for exactly that reason).
type UpdateNoticeRequest struct {
	Title    string
	TitleSet bool

	Body    string
	BodySet bool

	PinnedUntil    *time.Time
	PinnedUntilSet bool
}

// UnmarshalJSON implements the presence detection UpdateNoticeRequest's doc
// comment describes.
//
// The first attempt at this (PR #42) used a **time.Time (pointer-to-pointer)
// wire field, reasoning that Go's encoding/json would allocate the outer
// pointer for a present-but-null key and leave it nil for an absent one.
// That reasoning was wrong, and empirically so, not merely unidiomatic:
// encoding/json's null handling collapses an ENTIRE pointer chain to a
// single nil at the first pointer level, however many pointers deep the
// field type is -- a present `"pinnedUntil": null` and an absent
// "pinnedUntil" key are indistinguishable through **time.Time, which is the
// opposite of what that field type was chosen for. Fixed here (review round)
// by decoding into a map[string]json.RawMessage first: a key's presence in
// the map is checked with the map's own comma-ok, independently of whatever
// its value unmarshals to -- the one presence-detection technique
// encoding/json actually guarantees.
func (r *UpdateNoticeRequest) UnmarshalJSON(data []byte) error {
	var raw map[string]json.RawMessage
	if err := json.Unmarshal(data, &raw); err != nil {
		return err
	}
	// A top-level JSON `null` unmarshals into a nil map with NO error --
	// encoding/json's documented behaviour for "null" against any pointer- or
	// map-typed destination -- so without this check it was silently treated
	// the same as `{}` (every *Set flag stays false): a PUT with a literal
	// `null` body returned 200 with a no-op update, rather than the 400 an
	// obviously-malformed request body should get (review round, R-2). `[]`
	// and `"a string"` already 400 here because they fail the map-typed
	// Unmarshal above with a type error; `null` is the one JSON value that
	// unmarshals cleanly into a nil map, so it needs its own check.
	if raw == nil {
		return fmt.Errorf("request body must be a JSON object, got null")
	}

	if titleRaw, ok := raw["title"]; ok && !isJSONNull(titleRaw) {
		var title string
		if err := json.Unmarshal(titleRaw, &title); err != nil {
			return fmt.Errorf("field title: %w", err)
		}
		r.Title = title
		r.TitleSet = true
	}

	if bodyRaw, ok := raw["body"]; ok && !isJSONNull(bodyRaw) {
		var body string
		if err := json.Unmarshal(bodyRaw, &body); err != nil {
			return fmt.Errorf("field body: %w", err)
		}
		r.Body = body
		r.BodySet = true
	}

	if pinnedRaw, ok := raw["pinnedUntil"]; ok {
		if isJSONNull(pinnedRaw) {
			// The one field where null is a distinct, legal operation: clear
			// the pin. PinnedUntil stays nil; PinnedUntilSet still becomes
			// true so Validate()/the facade can tell "clear" from "absent".
			r.PinnedUntilSet = true
		} else {
			var pinnedUntil time.Time
			if err := json.Unmarshal(pinnedRaw, &pinnedUntil); err != nil {
				return fmt.Errorf("field pinnedUntil: %w", err)
			}
			r.PinnedUntil = &pinnedUntil
			r.PinnedUntilSet = true
		}
	}

	return nil
}

// isJSONNull reports whether a raw JSON value is the literal `null`.
func isJSONNull(raw json.RawMessage) bool {
	return strings.TrimSpace(string(raw)) == "null"
}

// Validate makes UpdateNoticeRequest a facade.Request. Only fields the
// caller actually SET are judged: a PUT that never mentions "body" must not
// be refused for a Body it never touched.
func (r *UpdateNoticeRequest) Validate() error {
	if r.TitleSet {
		if titleIsBlank(r.Title) {
			return validation.NewErrBadRequestFieldValue("title", "must not be blank")
		}
		if message, exceeds := titleExceedsCap(r.Title); exceeds {
			return validation.NewErrBadRequestFieldValue("title", message)
		}
	}
	if r.BodySet {
		if message, exceeds := bodyExceedsCap(r.Body); exceeds {
			return validation.NewErrBadRequestFieldValue("body", message)
		}
	}
	return nil
}

// UpdateNoticeStatusRequest is the PUT .../notices/:noticeId/status body:
// publish or archive.
type UpdateNoticeStatusRequest struct {
	Status NoticeStatus `json:"status"`
}

// Validate makes UpdateNoticeStatusRequest a facade.Request.
func (r *UpdateNoticeStatusRequest) Validate() error {
	if !IsValidNoticeStatus(r.Status) {
		return validation.NewErrBadRequestFieldValue("status", "unknown value: "+string(r.Status))
	}
	return nil
}
