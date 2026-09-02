package models4communitycentrum

import (
	"time"

	"github.com/strongo/validation"
)

// These request DTOs are the api4communitycentrum HTTP bodies -- json tags
// only, never firestore: unlike NoticeDbo they are never persisted, mirroring
// RoomAssetSpec's json-only shape (see notice.go's wire-names doc comment for
// why that split matters for NoticeDbo itself). Each Validate() builds the
// SAME NoticeDbo Validate() judges, rather than retyping the 140/4,000-rune
// caps a second time where they could drift from Task 1's.

// CreateNoticeRequest is the POST .../notices body. AuthorID/CreatedAt are
// deliberately absent from this type: there is no field here a client could
// use to supply either, so facade4communitycentrum.CreateNotice's
// server-authoritative provenance is a structural guarantee, not a runtime
// strip.
type CreateNoticeRequest struct {
	Title string `json:"title"`
	Body  string `json:"body"`
}

// Validate makes CreateNoticeRequest a facade.Request, so
// apicore.VerifyAuthenticatedRequestAndDecodeBody rejects an over-cap body
// before any handler code runs.
func (r *CreateNoticeRequest) Validate() error {
	probe := NoticeDbo{
		Title:     r.Title,
		Body:      r.Body,
		AuthorID:  "probe", // Validate() only checks caps/status here; the real AuthorID is server-set later.
		CreatedAt: time.Now(),
		Status:    NoticeStatusPublished,
	}
	return probe.Validate()
}

// UpdateNoticeRequest is the PUT .../notices/:noticeId body: a FULL
// replacement of a notice's Title/Body/PinnedUntil in one request
// (REQ:edit-and-pin-existing-notice). PinnedUntil == nil clears the pin.
type UpdateNoticeRequest struct {
	Title       string     `json:"title"`
	Body        string     `json:"body"`
	PinnedUntil *time.Time `json:"pinnedUntil,omitempty"`
}

// Validate makes UpdateNoticeRequest a facade.Request; see CreateNoticeRequest.Validate.
func (r *UpdateNoticeRequest) Validate() error {
	probe := NoticeDbo{
		Title:       r.Title,
		Body:        r.Body,
		PinnedUntil: r.PinnedUntil,
		AuthorID:    "probe",
		CreatedAt:   time.Now(),
		Status:      NoticeStatusPublished,
	}
	return probe.Validate()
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
