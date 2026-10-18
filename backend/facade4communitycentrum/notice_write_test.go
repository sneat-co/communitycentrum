package facade4communitycentrum

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/dal-go/dalgo/dal"
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/dal4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/invitus/facade4invitus"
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

// TestCreateNotice_RejectsBlankTitle is the facade-level half of SF-1 (the
// HTTP-level half lives in models4communitycentrum's
// TestCreateNoticeRequest_Validate): a blank notice must never be
// creatable, whether or not a caller reaches the facade through the DTO
// layer at all.
func TestCreateNotice_RejectsBlankTitle(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)

	for _, title := range []string{"", "   ", "\t\n"} {
		t.Run("title="+title, func(t *testing.T) {
			_, _, err := f.CreateNotice(member, centreTestSpaceID, title, "Body")
			if err == nil {
				t.Errorf("CreateNotice() = nil, want an error for Title %q", title)
			}
		})
	}
}

func TestUpdateNoticeContent_KeepsAuthorAndCreatedAtButRecordsTheEditor(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
	// The editor is not the author, so under the founder's 2026-09-02
	// author-or-staff policy it must hold a staff role to be allowed to edit
	// at all -- see requireAuthorOrStaff. The role comes from the editor's
	// LIVE contactus contact brief (MBB-1 fix), not a UserDbo mirror.
	grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "admin")
	createdAt := time.Date(2026, 9, 2, 9, 0, 0, 0, time.UTC)
	fixedClock(t, createdAt)
	f := NewFacade(nil, nil, nil)

	noticeID, original, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	editedAt := createdAt.Add(time.Hour)
	fixedClock(t, editedAt)
	editor := centreTestStaffCandidate // staff may edit any notice, not only its author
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
		isCreate: true,
		setTitle: true,
		title:    "Colliding title",
		setBody:  true,
		body:     "Colliding body",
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

		updated, err := f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, "New title", true, "New body.", true, mustPtr(pin), true)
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
		_, err = f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, overCapTitle, true, "Valid body.", true, mustPtr(laterAt.Add(time.Hour)), true)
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

// TestUpdateNoticeContentAndPin_PartialUpdateLeavesUnsetFieldsUntouched is
// the facade-level proof of the SF-1 fix: a caller that sets none, or only
// one, of Title/Body/PinnedUntil must not blank or clear the fields it never
// mentioned. This is what the PUT route's real request body drives (a
// setTitle/setBody/setPinnedUntil of false, false, false is exactly what an
// UpdateNoticeRequest decoded from `{}` produces) -- this test drives the
// facade directly so the guarantee is provable without an HTTP round trip.
func TestUpdateNoticeContentAndPin_PartialUpdateLeavesUnsetFieldsUntouched(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)
	store := dal4communitycentrum.NewStore(db)

	pin := time.Date(2026, 9, 5, 10, 0, 0, 0, time.UTC)
	editedAt := time.Date(2026, 9, 2, 12, 0, 0, 0, time.UTC)
	fixedClock(t, editedAt)
	noticeID, original, err := f.CreateNotice(member, centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}
	pinnedAt := editedAt.Add(time.Hour)
	fixedClock(t, pinnedAt)
	beforeNoOp, err := f.SetNoticePinnedUntil(member, centreTestSpaceID, noticeID, &pin)
	if err != nil {
		t.Fatalf("SetNoticePinnedUntil() = %v, want nil", err)
	}

	// R-1 (re-review round): a mutation that sets no field must not be a
	// write at all -- not just "the caller-visible fields happen to come
	// back unchanged". The earlier version still opened a transaction and
	// unconditionally re-stamped UpdatedAt/LastEditedBy even for PUT{},
	// which cost a Firestore write for nothing and let any member (v1's
	// any-member-edits policy) silently take the last-editor slot on
	// someone else's notice with an empty body. fixedClock advances the
	// clock again here specifically so a write-that-shouldn't-happen would
	// be observable as a changed UpdatedAt.
	fixedClock(t, pinnedAt.Add(time.Hour))
	t.Run("setting nothing (the PUT{} case) changes nothing, including UpdatedAt/LastEditedBy", func(t *testing.T) {
		updated, err := f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, "", false, "", false, nil, false)
		if err != nil {
			t.Fatalf("UpdateNoticeContentAndPin() = %v, want nil for a no-op partial update", err)
		}
		if updated.Title != original.Title {
			t.Errorf("Title = %q, want it unchanged at %q", updated.Title, original.Title)
		}
		if updated.Body != original.Body {
			t.Errorf("Body = %q, want it unchanged at %q", updated.Body, original.Body)
		}
		if updated.PinnedUntil == nil || !updated.PinnedUntil.Equal(pin) {
			t.Errorf("PinnedUntil = %v, want it unchanged at %v -- a PUT{} must not clear an existing pin", updated.PinnedUntil, pin)
		}
		if updated.UpdatedAt == nil || !updated.UpdatedAt.Equal(*beforeNoOp.UpdatedAt) {
			t.Errorf("UpdatedAt = %v, want it unchanged at %v -- a no-op update must not be a write (R-1)", updated.UpdatedAt, beforeNoOp.UpdatedAt)
		}
		if updated.LastEditedBy != beforeNoOp.LastEditedBy {
			t.Errorf("LastEditedBy = %q, want it unchanged at %q -- a no-op update must not let a caller take the last-editor slot (R-1)", updated.LastEditedBy, beforeNoOp.LastEditedBy)
		}
	})

	t.Run("setting only Body leaves Title and PinnedUntil untouched", func(t *testing.T) {
		updated, err := f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, "", false, "New body only.", true, nil, false)
		if err != nil {
			t.Fatalf("UpdateNoticeContentAndPin() = %v, want nil", err)
		}
		if updated.Title != original.Title {
			t.Errorf("Title = %q, want it unchanged at %q -- Title was never set in this call", updated.Title, original.Title)
		}
		if updated.Body != "New body only." {
			t.Errorf("Body = %q, want the new value", updated.Body)
		}
		if updated.PinnedUntil == nil || !updated.PinnedUntil.Equal(pin) {
			t.Errorf("PinnedUntil = %v, want it unchanged at %v -- PinnedUntil was never set in this call", updated.PinnedUntil, pin)
		}
	})

	t.Run("setting PinnedUntil to nil (explicit clear) clears the pin without touching content", func(t *testing.T) {
		updated, err := f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, "", false, "", false, nil, true)
		if err != nil {
			t.Fatalf("UpdateNoticeContentAndPin() = %v, want nil", err)
		}
		if updated.PinnedUntil != nil {
			t.Errorf("PinnedUntil = %v, want nil after an explicit clear", updated.PinnedUntil)
		}
		if updated.Body != "New body only." {
			t.Errorf("Body = %q, want it unchanged by a pin-only clear", updated.Body)
		}
	})

	// And it is what is actually stored, not just what was returned.
	stored, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.PinnedUntil != nil {
		t.Errorf("stored PinnedUntil = %v, want nil", stored.PinnedUntil)
	}
	if stored.Title != original.Title {
		t.Errorf("stored Title = %q, want it unchanged at %q", stored.Title, original.Title)
	}
}

// TestUpdateNoticeContentAndPin_SettingTitleBlankIsRefused proves the
// combined-write entry point enforces the same "Title can never be blank"
// rule as CreateNotice, even though it is a partial update: setting Title
// explicitly to blank is a real, present, invalid value -- not "leave
// unchanged" -- and must be refused, leaving the stored notice untouched.
func TestUpdateNoticeContentAndPin_SettingTitleBlankIsRefused(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)
	store := dal4communitycentrum.NewStore(db)

	noticeID, _, err := f.CreateNotice(member, centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	_, err = f.UpdateNoticeContentAndPin(member, centreTestSpaceID, noticeID, "   ", true, "Body", true, nil, false)
	if err == nil {
		t.Fatal("UpdateNoticeContentAndPin() = nil, want an error for a blank Title")
	}

	stored, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.Title != "Original title" {
		t.Errorf("stored Title = %q, want it unchanged after a refused blank-title write", stored.Title)
	}
}

// --- Founder decision 2026-09-02: only a notice's author or centre staff may
// edit, pin, or archive it (requireAuthorOrStaff). Create stays member-only
// (untouched above); the tests below cover the narrowed EDIT/PIN/ARCHIVE
// policy specifically, one per public method that funnels through the same
// updateNotice core, plus the "no existence leak to a non-member" property.

// TestUpdateNoticeContent_AuthorMayEditOwnNotice pins
// ac:only-author-or-staff-can-edit's first case directly: the author of a
// notice may always edit it, with no staff role required.
func TestUpdateNoticeContent_AuthorMayEditOwnNotice(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	member := centreUserCtx(ctx, centreTestMember)

	noticeID, _, err := f.CreateNotice(member, centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	updated, err := f.UpdateNoticeContent(member, centreTestSpaceID, noticeID, "Corrected title", "Corrected body.")
	if err != nil {
		t.Fatalf("UpdateNoticeContent() by the author = %v, want nil", err)
	}
	if updated.Title != "Corrected title" {
		t.Errorf("Title = %q, want the corrected value", updated.Title)
	}
}

// TestUpdateNoticeContent_NonAuthorPlainMemberIsForbidden is
// ac:only-author-or-staff-can-edit's core case: a signed-in, module-enabled
// centre MEMBER who is neither the notice's author nor a staff role holder
// must be refused with facade.ErrForbidden (403-shaped, not 401), and the
// stored notice must be byte-identical afterwards -- a refused write changes
// nothing.
func TestUpdateNoticeContent_NonAuthorPlainMemberIsForbidden(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestOutside)
	f := NewFacade(nil, nil, nil)
	store := dal4communitycentrum.NewStore(db)

	noticeID, original, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	// centreTestOutside is a plain member here (no staff role granted) and is
	// not the author.
	_, err = f.UpdateNoticeContent(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID, noticeID, "Hijacked title", "Hijacked body.")
	if err == nil {
		t.Fatal("UpdateNoticeContent() = nil, want an error for a non-author, non-staff member")
	}
	if !errors.Is(err, facade.ErrForbidden) {
		t.Errorf("UpdateNoticeContent() error = %v, want it to wrap facade.ErrForbidden", err)
	}
	if errors.Is(err, facade.ErrUnauthorized) {
		t.Errorf("UpdateNoticeContent() error = %v, must NOT wrap facade.ErrUnauthorized -- the caller IS a member, this is a different refusal", err)
	}

	stored, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.Title != original.Title || stored.Body != original.Body {
		t.Errorf("stored notice = %+v, want it byte-identical to the original after a refused edit", stored)
	}
}

// TestUpdateNoticeContent_StaffMayEditAnothersNotice covers every role in
// facade4invitus.AuthorityConferringSpaceMemberRoles
// (sneat-core-modules/invitus/facade4invitus/grantable_member_role.go:52 --
// owner/admin/creator/contributor): a caller holding ANY one of them may edit
// a notice authored by someone else. A plain "member" role (not in that
// table) must still be refused, proving the check is role-specific, not
// "any recorded brief passes".
func TestUpdateNoticeContent_StaffMayEditAnothersNotice(t *testing.T) {
	for _, role := range facade4invitus.AuthorityConferringSpaceMemberRoles {
		t.Run(role, func(t *testing.T) {
			ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
			grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, role)
			f := NewFacade(nil, nil, nil)

			noticeID, _, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
			if err != nil {
				t.Fatalf("CreateNotice() = %v, want nil", err)
			}

			updated, err := f.UpdateNoticeContent(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID, noticeID, "Staff edit", "Staff edit body.")
			if err != nil {
				t.Fatalf("UpdateNoticeContent() by a %q holder = %v, want nil", role, err)
			}
			if updated.Title != "Staff edit" {
				t.Errorf("Title = %q, want the staff edit to apply", updated.Title)
			}
			if updated.LastEditedBy != centreTestStaffCandidate {
				t.Errorf("LastEditedBy = %q, want the staff editor %q recorded", updated.LastEditedBy, centreTestStaffCandidate)
			}
		})
	}

	t.Run("plain member role is not staff", func(t *testing.T) {
		ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
		grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "member")
		f := NewFacade(nil, nil, nil)

		noticeID, _, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
		if err != nil {
			t.Fatalf("CreateNotice() = %v, want nil", err)
		}

		_, err = f.UpdateNoticeContent(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID, noticeID, "Hijacked", "Hijacked")
		if !errors.Is(err, facade.ErrForbidden) {
			t.Errorf("UpdateNoticeContent() error = %v, want facade.ErrForbidden -- a plain \"member\" role does not confer staff authority", err)
		}
	})
}

// TestUpdateNoticeContent_DemotedContactBriefRoleIsRefused and
// TestUpdateNoticeContent_PromotedContactBriefRoleIsAccepted are the direct
// regression proof for the re-check round's MBB-1 (2026-09-02): a caller's
// LIVE contactus contact brief is the source of truth, and a stale
// dbo4userus.UserDbo space-brief mirror -- which contactus writes once, on
// join, and never corrects on promotion or demotion -- is never consulted.
// Both scenarios were executed against the PRE-fix code by the re-check
// reviewer and found to behave backwards; these tests pin the corrected
// behaviour so it cannot regress.
func TestUpdateNoticeContent_DemotedContactBriefRoleIsRefused(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
	// Live: the contact brief shows the demotion -- back to plain "member".
	grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "member")
	// Stale: the UserDbo mirror was never corrected and still says "admin".
	// If this were still consulted (the pre-fix bug), the edit below would
	// wrongly succeed.
	seedStaleUserSpaceMirror(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "admin")
	f := NewFacade(nil, nil, nil)

	noticeID, original, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	_, err = f.UpdateNoticeContent(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID, noticeID, "Rewritten by a demoted ex-admin", "Rewritten body.")
	if !errors.Is(err, facade.ErrForbidden) {
		t.Errorf("UpdateNoticeContent() error = %v, want facade.ErrForbidden -- a demoted caller's stale \"admin\" mirror must not grant staff authority", err)
	}

	stored, err := dal4communitycentrum.NewStore(db).GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.Title != original.Title || stored.Body != original.Body {
		t.Errorf("stored notice = %+v, want it byte-identical to the original after a refused edit", stored)
	}
}

func TestUpdateNoticeContent_PromotedContactBriefRoleIsAccepted(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
	// Live: the contact brief shows the promotion -- "admin".
	grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "admin")
	// Stale: the UserDbo mirror predates the promotion and still says
	// "member". If this were still consulted (the pre-fix bug), the edit
	// below would wrongly be refused.
	seedStaleUserSpaceMirror(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "member")
	f := NewFacade(nil, nil, nil)

	noticeID, _, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	updated, err := f.UpdateNoticeContent(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID, noticeID, "Edited by a freshly promoted admin", "Edited body.")
	if err != nil {
		t.Fatalf("UpdateNoticeContent() = %v, want nil -- a promoted caller's live \"admin\" contact brief must grant staff authority even though their UserDbo mirror is stale", err)
	}
	if updated.Title != "Edited by a freshly promoted admin" {
		t.Errorf("Title = %q, want the promoted admin's edit to apply", updated.Title)
	}
	if updated.LastEditedBy != centreTestStaffCandidate {
		t.Errorf("LastEditedBy = %q, want the promoted admin %q recorded", updated.LastEditedBy, centreTestStaffCandidate)
	}
}

// TestSetNoticePinnedUntil_NonAuthorPlainMemberIsForbidden and
// TestSetNoticePinnedUntil_StaffMayPinAnothersNotice prove pinning follows
// the SAME author-or-staff rule as editing content -- both funnel through
// the same updateNotice core (requireAuthorOrStaff), so there is exactly one
// place this policy could silently diverge per action, and these tests pin
// pinning specifically.
func TestSetNoticePinnedUntil_NonAuthorPlainMemberIsForbidden(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestOutside)
	f := NewFacade(nil, nil, nil)
	store := dal4communitycentrum.NewStore(db)

	noticeID, original, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Title", "Body")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	pin := time.Date(2026, 9, 3, 12, 0, 0, 0, time.UTC)
	_, err = f.SetNoticePinnedUntil(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID, noticeID, &pin)
	if !errors.Is(err, facade.ErrForbidden) {
		t.Errorf("SetNoticePinnedUntil() error = %v, want facade.ErrForbidden for a non-author, non-staff member", err)
	}

	stored, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if (stored.PinnedUntil == nil) != (original.PinnedUntil == nil) {
		t.Errorf("stored PinnedUntil = %v, want it byte-identical to the original (nil) after a refused pin", stored.PinnedUntil)
	}
}

func TestSetNoticePinnedUntil_StaffMayPinAnothersNotice(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
	grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "owner")
	f := NewFacade(nil, nil, nil)

	noticeID, _, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Title", "Body")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	pin := time.Date(2026, 9, 3, 12, 0, 0, 0, time.UTC)
	pinned, err := f.SetNoticePinnedUntil(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID, noticeID, &pin)
	if err != nil {
		t.Fatalf("SetNoticePinnedUntil() by an owner = %v, want nil", err)
	}
	if pinned.PinnedUntil == nil || !pinned.PinnedUntil.Equal(pin) {
		t.Errorf("PinnedUntil = %v, want %v", pinned.PinnedUntil, pin)
	}
}

// TestSetNoticeStatus_NonAuthorPlainMemberIsForbiddenToArchive and
// TestSetNoticeStatus_StaffMayArchiveAnothersNotice are archiving's half of
// "pin and archive follow the same rule".
func TestSetNoticeStatus_NonAuthorPlainMemberIsForbiddenToArchive(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestOutside)
	f := NewFacade(nil, nil, nil)
	store := dal4communitycentrum.NewStore(db)

	noticeID, _, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Title", "Body")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	_, err = f.SetNoticeStatus(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID, noticeID, models4communitycentrum.NoticeStatusArchived)
	if !errors.Is(err, facade.ErrForbidden) {
		t.Errorf("SetNoticeStatus() error = %v, want facade.ErrForbidden for a non-author, non-staff member", err)
	}

	stored, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.Status != models4communitycentrum.NoticeStatusPublished {
		t.Errorf("stored Status = %q, want it unchanged at published after a refused archive", stored.Status)
	}
}

func TestSetNoticeStatus_StaffMayArchiveAnothersNotice(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
	grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "contributor")
	f := NewFacade(nil, nil, nil)

	noticeID, _, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Title", "Body")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	archived, err := f.SetNoticeStatus(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID, noticeID, models4communitycentrum.NoticeStatusArchived)
	if err != nil {
		t.Fatalf("SetNoticeStatus() by a contributor = %v, want nil", err)
	}
	if archived.Status != models4communitycentrum.NoticeStatusArchived {
		t.Errorf("Status = %q, want archived", archived.Status)
	}
	if archived.LastEditedBy != centreTestStaffCandidate {
		t.Errorf("LastEditedBy = %q, want the archiving staff member %q recorded", archived.LastEditedBy, centreTestStaffCandidate)
	}
}

// TestUpdateNoticeContentAndPin_NonAuthorPlainMemberIsForbidden covers the
// SAME rule at the entry point the PUT .../notices/:noticeId route actually
// calls (Task 5), so the policy is proven at the exact call site production
// traffic uses, not only at the two narrower wrapper methods above.
func TestUpdateNoticeContentAndPin_NonAuthorPlainMemberIsForbidden(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestOutside)
	f := NewFacade(nil, nil, nil)
	store := dal4communitycentrum.NewStore(db)

	noticeID, original, err := f.CreateNotice(centreUserCtx(ctx, centreTestMember), centreTestSpaceID, "Original title", "Original body.")
	if err != nil {
		t.Fatalf("CreateNotice() = %v, want nil", err)
	}

	pin := time.Date(2026, 9, 5, 10, 0, 0, 0, time.UTC)
	_, err = f.UpdateNoticeContentAndPin(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID, noticeID, "Hijacked", true, "Hijacked", true, &pin, true)
	if !errors.Is(err, facade.ErrForbidden) {
		t.Errorf("UpdateNoticeContentAndPin() error = %v, want facade.ErrForbidden for a non-author, non-staff member", err)
	}

	stored, err := store.GetNotice(ctx, string(centreTestSpaceID), noticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if stored.Title != original.Title || stored.Body != original.Body || stored.PinnedUntil != nil {
		t.Errorf("stored notice = %+v, want it byte-identical to the original after a refused combined write", stored)
	}
}

// TestUpdateNoticeContent_NonMemberIsRefusedBeforeAnyNoticeRead proves the
// guard order the founder decision requires stays unchanged: a caller who is
// not a member of the centre at all is refused by RequireCentreMember
// (facade.ErrUnauthorized) BEFORE the notice is ever read, regardless of
// whether noticeID exists. A non-member gets the exact same error either
// way, so nothing about a specific notice's existence leaks to someone who
// was never a member -- distinguishing this from
// TestUpdateNoticeContent_NonAuthorPlainMemberIsForbidden's
// facade.ErrForbidden, which is only ever reachable AFTER membership already
// passed.
func TestUpdateNoticeContent_NonMemberIsRefusedBeforeAnyNoticeRead(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	nonMember := centreUserCtx(ctx, centreTestOutside)

	_, err := f.UpdateNoticeContent(nonMember, centreTestSpaceID, "does-not-exist-at-all", "Title", "Body")
	if err == nil {
		t.Fatal("UpdateNoticeContent() = nil, want an error for a non-member")
	}
	if !errors.Is(err, facade.ErrUnauthorized) {
		t.Errorf("UpdateNoticeContent() error = %v, want facade.ErrUnauthorized (membership refusal), regardless of the unknown notice id", err)
	}
	if dalrecord.IsNotFound(err) {
		t.Error("UpdateNoticeContent() must not surface a not-found error to a non-member -- that would leak whether a notice exists to a caller who is not even a centre member")
	}
}

func TestUpdateNotice_GetSneatDBError(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember)
	f := NewFacade(nil, nil, nil)
	baseUserCtx := centreUserCtx(ctx, centreTestMember)

	var calls int
	dbErr := errors.New("simulated db provider error")
	// RequireCentreMember uses the DB to verify membership and module.
	// Once RequireCentreMember finishes, updateNotice calls facade.GetSneatDB(ctx) on line 105.
	// We count calls and fail only on the call from updateNotice.
	providerCtx := facade.WithSneatDBProvider(baseUserCtx, func(c context.Context) (dal.DB, error) {
		calls++
		if calls > 2 {
			return nil, dbErr
		}
		return db, nil
	})
	uCtx := facade.NewContextWithUser(providerCtx, baseUserCtx.User())

	_, err := f.UpdateNoticeContent(uCtx, centreTestSpaceID, "notice-1", "Title", "Body")
	if !errors.Is(err, dbErr) {
		t.Fatalf("calls=%d, err=%v, want errors.Is(err, dbErr)", calls, err)
	}
}
