package facade4communitycentrum

import (
	"errors"
	"strings"
	"testing"
	"time"

	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/dal4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-go-core/facade"
)

// fixedClock pins timeNow to `at` for the duration of the test, restoring the
// real clock on cleanup, so a test can assert the EXACT server-set timestamp
// rather than merely "close to time.Now()".
func fixedClock(t *testing.T, at time.Time) {
	t.Helper()
	original := timeNow
	timeNow = func() time.Time { return at }
	t.Cleanup(func() { timeNow = original })
}

func mustPtr(t time.Time) *time.Time { return &t }

func TestCreateNotice_IgnoresClientSuppliedProvenance(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	now := time.Date(2026, 9, 2, 10, 0, 0, 0, time.UTC)
	fixedClock(t, now)
	f := NewFacade(nil, nil, nil)

	// CreateNotice's own signature carries no AuthorID/CreatedAt/UpdatedAt/
	// LastEditedBy parameter at all -- there is no channel for a caller to
	// supply, let alone spoof, any of the four. This test asserts what that
	// structural guarantee produces: the caller's OWN id and the server's OWN
	// clock, for all four fields, regardless of who is calling.
	noticeID, notice, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Hall closed Friday", "The hall is closed Friday for re-flooring.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}
	if noticeID == "" {
		t.Fatal("CreateNotice() returned an empty noticeID")
	}
	if notice.AuthorID != centreTestMember {
		t.Errorf("AuthorID = %q, want the caller's id %q", notice.AuthorID, centreTestMember)
	}
	if !notice.CreatedAt.Equal(now) {
		t.Errorf("CreatedAt = %v, want the server clock %v", notice.CreatedAt, now)
	}
	if notice.UpdatedAt == nil || !notice.UpdatedAt.Equal(now) {
		t.Errorf("UpdatedAt = %v, want %v", notice.UpdatedAt, now)
	}
	if notice.LastEditedBy != centreTestMember {
		t.Errorf("LastEditedBy = %q, want %q", notice.LastEditedBy, centreTestMember)
	}
	if notice.Status != models4communitycentrum.NoticeStatusPublished {
		t.Errorf("Status = %q, want %q", notice.Status, models4communitycentrum.NoticeStatusPublished)
	}
}

func TestCreateNotice_RejectsNonMember(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)

	_, _, err := f.CreateNotice(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID, "Title", "Body")
	if err == nil {
		t.Fatal("CreateNotice() = nil, want an error for a non-member")
	}
	if !errors.Is(err, facade.ErrUnauthorized) {
		t.Errorf("CreateNotice() error = %v, want it to wrap facade.ErrUnauthorized", err)
	}
}

func TestCreateNotice_RejectsOverCapTitleAndBody(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)

	t.Run("over-cap title", func(t *testing.T) {
		_, _, err := f.CreateNotice(member, centreTestSpaceID, strings.Repeat("a", models4communitycentrum.MaxNoticeTitleRunes+1), "Body")
		if err == nil {
			t.Error("CreateNotice() = nil, want an error for an over-cap Title")
		}
	})
	t.Run("over-cap body", func(t *testing.T) {
		_, _, err := f.CreateNotice(member, centreTestSpaceID, "Title", strings.Repeat("b", models4communitycentrum.MaxNoticeBodyRunes+1))
		if err == nil {
			t.Error("CreateNotice() = nil, want an error for an over-cap Body")
		}
	})
}

func TestUpdateNoticeContent_KeepsAuthorAndCreatedAtButRecordsTheEditor(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestOutside)
	createdAt := time.Date(2026, 9, 2, 9, 0, 0, 0, time.UTC)
	fixedClock(t, createdAt)
	f := NewFacade(nil, nil, nil)

	noticeID, original, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	editedAt := createdAt.Add(time.Hour)
	fixedClock(t, editedAt)
	editor := centreTestOutside // any member may edit any notice (v1 policy)
	updated, err := f.UpdateNoticeContent(centreUserCtx(ctx, editor), centreTestSpaceID, noticeID, "Corrected title", "Corrected body.")
	if err != nil {
		t.Fatalf("UpdateNoticeContent() = %v, want nil", err)
	}

	if updated.Title != "Corrected title" || updated.Body != "Corrected body." {
		t.Errorf("Title/Body = %q/%q, want the corrected values", updated.Title, updated.Body)
	}
	if updated.AuthorID != original.AuthorID {
		t.Errorf("AuthorID = %q, want it unchanged at %q", updated.AuthorID, original.AuthorID)
	}
	if !updated.CreatedAt.Equal(original.CreatedAt) {
		t.Errorf("CreatedAt = %v, want it unchanged at %v", updated.CreatedAt, original.CreatedAt)
	}
	if updated.LastEditedBy != editor {
		t.Errorf("LastEditedBy = %q, want the editor %q", updated.LastEditedBy, editor)
	}
	if updated.UpdatedAt == nil || !updated.UpdatedAt.Equal(editedAt) {
		t.Errorf("UpdatedAt = %v, want %v", updated.UpdatedAt, editedAt)
	}

	// And it is what is actually stored, not just what was returned.
	stored, err := dal4communitycentrum.NewStore(db).GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.Title != "Corrected title" || stored.AuthorID != original.AuthorID {
		t.Errorf("stored notice = %+v, want the edit persisted with the original author kept", stored)
	}
}

func TestUpdateNoticeContent_RejectsNonMember_LeavesNoticeUnchanged(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)

	noticeID, original, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	_, err = f.UpdateNoticeContent(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID, noticeID, "Hacked title", "Hacked body.")
	if err == nil {
		t.Fatal("UpdateNoticeContent() = nil, want an error for a non-member")
	}
	if !errors.Is(err, facade.ErrUnauthorized) {
		t.Errorf("UpdateNoticeContent() error = %v, want it to wrap facade.ErrUnauthorized", err)
	}

	stored, err := dal4communitycentrum.NewStore(db).GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.Title != original.Title || stored.Body != original.Body {
		t.Errorf("stored notice = %+v, want it byte-identical to the original after a refused edit", stored)
	}
}

func TestUpdateNoticeContent_OnAnUnknownNoticeID_IsRefusedNotSilentlyCreated(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)

	_, err := f.UpdateNoticeContent(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "does-not-exist", "Title", "Body")
	if err == nil {
		t.Fatal("UpdateNoticeContent() = nil, want an error for an unknown notice id")
	}
	if !dalrecord.IsNotFound(err) {
		t.Errorf("UpdateNoticeContent() error = %v, want a dalrecord.IsNotFound-shaped error", err)
	}
}

// TestUpdateNotice_CreateOnAnExistingIDIsRefused exercises updateNotice's
// defensive id-collision branch directly: CreateNotice always generates a
// fresh random id (an astronomically unlikely collision in production), so
// this test drives the unexported core with isCreate:true against an id that
// is already taken, which the public API alone cannot provoke.
func TestUpdateNotice_CreateOnAnExistingIDIsRefused(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)

	noticeID, _, err := f.CreateNotice(member, centreTestSpaceID, "Title", "Body")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	_, err = f.updateNotice(member, centreTestSpaceID, noticeID, noticeMutation{
		isCreate:   true,
		setContent: true,
		title:      "Colliding title",
		body:       "Colliding body",
	})
	if err == nil {
		t.Fatal("updateNotice(isCreate) on an existing id = nil, want an error")
	}
}

func TestSetNoticePinnedUntil_SetExtendAndClear(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)

	noticeID, _, err := f.CreateNotice(member, centreTestSpaceID, "Title", "Body")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	firstPin := time.Date(2026, 9, 3, 12, 0, 0, 0, time.UTC)
	pinned, err := f.SetNoticePinnedUntil(member, centreTestSpaceID, noticeID, mustPtr(firstPin))
	if err != nil {
		t.Fatalf("SetNoticePinnedUntil(set) = %v, want nil", err)
	}
	if pinned.PinnedUntil == nil || !pinned.PinnedUntil.Equal(firstPin) {
		t.Fatalf("PinnedUntil = %v, want %v", pinned.PinnedUntil, firstPin)
	}
	if pinned.Status != models4communitycentrum.NoticeStatusPublished {
		t.Errorf("Status = %q, want it to stay published while only the pin changes", pinned.Status)
	}

	extended := firstPin.Add(24 * time.Hour)
	pinned, err = f.SetNoticePinnedUntil(member, centreTestSpaceID, noticeID, mustPtr(extended))
	if err != nil {
		t.Fatalf("SetNoticePinnedUntil(extend) = %v, want nil", err)
	}
	if pinned.PinnedUntil == nil || !pinned.PinnedUntil.Equal(extended) {
		t.Fatalf("PinnedUntil = %v, want the extended value %v", pinned.PinnedUntil, extended)
	}

	pinned, err = f.SetNoticePinnedUntil(member, centreTestSpaceID, noticeID, nil)
	if err != nil {
		t.Fatalf("SetNoticePinnedUntil(clear) = %v, want nil", err)
	}
	if pinned.PinnedUntil != nil {
		t.Errorf("PinnedUntil = %v, want nil after clearing", pinned.PinnedUntil)
	}
}

func TestSetNoticeStatus_ArchiveIsReversibleAndNeverDeletes(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)

	noticeID, _, err := f.CreateNotice(member, centreTestSpaceID, "Title", "Body")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	archived, err := f.SetNoticeStatus(member, centreTestSpaceID, noticeID, models4communitycentrum.NoticeStatusArchived)
	if err != nil {
		t.Fatalf("SetNoticeStatus(archived) = %v, want nil", err)
	}
	if archived.Status != models4communitycentrum.NoticeStatusArchived {
		t.Errorf("Status = %q, want archived", archived.Status)
	}
	if archived.LastEditedBy != centreTestMember {
		t.Errorf("LastEditedBy = %q, want the archiving member %q recorded", archived.LastEditedBy, centreTestMember)
	}

	// The document still exists -- archiving is never a delete.
	stored, err := dal4communitycentrum.NewStore(db).GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() after archiving = %v, want nil (the document must still exist)", err)
	}
	if stored.Status != models4communitycentrum.NoticeStatusArchived {
		t.Errorf("stored Status = %q, want archived", stored.Status)
	}

	republished, err := f.SetNoticeStatus(member, centreTestSpaceID, noticeID, models4communitycentrum.NoticeStatusPublished)
	if err != nil {
		t.Fatalf("SetNoticeStatus(published) = %v, want nil", err)
	}
	if republished.Status != models4communitycentrum.NoticeStatusPublished {
		t.Errorf("Status = %q, want published after restoring", republished.Status)
	}
}

// TestUpdateNotice_ContentAndPinInOneRequestIsOneAtomicWrite covers the PUT
// route's atomicity requirement (spec/plans/notices-v1.md Task 4): a combined
// content+pin change produces exactly ONE UpdatedAt, and a mid-write failure
// (an over-cap Title, discovered only inside the same transaction's
// Validate() call) leaves the stored notice byte-identical -- content AND pin
// both unchanged, not half-applied.
func TestUpdateNotice_ContentAndPinInOneRequestIsOneAtomicWrite(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)
	store := dal4communitycentrum.NewStore(db)

	createdAt := time.Date(2026, 9, 2, 9, 0, 0, 0, time.UTC)
	fixedClock(t, createdAt)
	noticeID, _, err := f.CreateNotice(member, centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	t.Run("a valid combined write stamps UpdatedAt exactly once", func(t *testing.T) {
		editedAt := createdAt.Add(time.Hour)
		fixedClock(t, editedAt)
		pin := editedAt.Add(48 * time.Hour)

		updated, err := f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, "New title", "New body.", mustPtr(pin))
		if err != nil {
			t.Fatalf("UpdateNoticeContentAndPin() = %v, want nil", err)
		}
		if updated.Title != "New title" || updated.Body != "New body." {
			t.Errorf("Title/Body = %q/%q, want the new values", updated.Title, updated.Body)
		}
		if updated.PinnedUntil == nil || !updated.PinnedUntil.Equal(pin) {
			t.Errorf("PinnedUntil = %v, want %v", updated.PinnedUntil, pin)
		}
		if updated.UpdatedAt == nil || !updated.UpdatedAt.Equal(editedAt) {
			t.Errorf("UpdatedAt = %v, want exactly one stamp at %v", updated.UpdatedAt, editedAt)
		}

		stored, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
		if err != nil {
			t.Fatalf("GetNotice() = %v, want nil", err)
		}
		if stored.UpdatedAt == nil || !stored.UpdatedAt.Equal(editedAt) {
			t.Errorf("stored UpdatedAt = %v, want %v", stored.UpdatedAt, editedAt)
		}
	})

	t.Run("a failing combined write leaves the notice byte-identical", func(t *testing.T) {
		before, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
		if err != nil {
			t.Fatalf("GetNotice() = %v, want nil", err)
		}

		laterAt := createdAt.Add(2 * time.Hour)
		fixedClock(t, laterAt)
		overCapTitle := strings.Repeat("x", models4communitycentrum.MaxNoticeTitleRunes+1)
		_, err = f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, overCapTitle, "Valid body.", mustPtr(laterAt.Add(time.Hour)))
		if err == nil {
			t.Fatal("UpdateNoticeContentAndPin() = nil, want an error for an over-cap Title")
		}

		after, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
		if err != nil {
			t.Fatalf("GetNotice() = %v, want nil", err)
		}
		if after.Title != before.Title || after.Body != before.Body {
			t.Errorf("Title/Body changed after a refused write: got %q/%q, want unchanged %q/%q", after.Title, after.Body, before.Title, before.Body)
		}
		if (after.PinnedUntil == nil) != (before.PinnedUntil == nil) || (after.PinnedUntil != nil && !after.PinnedUntil.Equal(*before.PinnedUntil)) {
			t.Errorf("PinnedUntil changed after a refused write: got %v, want unchanged %v", after.PinnedUntil, before.PinnedUntil)
		}
		if after.UpdatedAt == nil || !after.UpdatedAt.Equal(*before.UpdatedAt) {
			t.Errorf("UpdatedAt changed after a refused write: got %v, want unchanged %v", after.UpdatedAt, before.UpdatedAt)
		}
	})
}
