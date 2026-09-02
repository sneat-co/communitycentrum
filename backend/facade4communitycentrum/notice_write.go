package facade4communitycentrum

import (
	"fmt"
	"time"

	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/dal4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/invitus/facade4invitus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/strongo/random"
)

// noticeIDLength matches the fleet's convention for a server-generated item
// id (see e.g. facade4remindius.CreateReminder, random.ID(12)).
const noticeIDLength = 12

// timeNow is the server-clock seam CreateNotice/updateNotice stamp
// CreatedAt/UpdatedAt from. Tests override it for an exact, deterministic
// assertion instead of "close to time.Now()"; production leaves it at
// time.Now.
var timeNow = time.Now

// noticeMutation describes ONE write to a notice: which of its caller-mutable
// fields (Title/Body/PinnedUntil/Status) it touches, and whether it is
// creating a brand-new document. The zero value touches nothing.
//
// Title and Body are tracked by SEPARATE flags (setTitle/setBody), not one
// combined setContent -- fixed in the review round (SF-1) alongside the
// route-level partial-update semantics: a PUT that mentions only "body" must
// leave the stored Title untouched, which a single setContent bool covering
// both fields together cannot express. CreateNotice and UpdateNoticeContent
// still set both together (their whole contract is "here is the new
// content"); UpdateNoticeContentAndPin sets whichever of the two the caller's
// request actually carried.
type noticeMutation struct {
	isCreate bool

	setTitle bool
	title    string

	setBody bool
	body    string

	setPinnedUntil bool
	pinnedUntil    *time.Time

	setStatus bool
	status    models4communitycentrum.NoticeStatus
}

// requireAuthorOrStaff enforces the founder's 2026-09-02 policy: an EXISTING
// notice may be mutated -- edited, pinned, or archived -- only by its own
// author or by a caller who holds one of the centre Space's staff roles.
// "Staff" is not a cc-local concept: it is
// facade4invitus.AuthorityConferringSpaceMemberRoles
// (sneat-core-modules/invitus/facade4invitus/grantable_member_role.go:52 --
// owner/admin/creator/contributor), the same table the fleet already uses
// wherever a caller must hold authority over a Space (e.g.
// contactus/backend's canManageMembership), reused here via its own
// HasSpaceManagementAuthority predicate rather than a second, competing list.
//
// Creating a notice stays member-only -- RequireCentreMember (Task 3) alone
// already enforces that, and updateNotice below never calls this function for
// mutation.isCreate. This check runs only for a mutation on an ALREADY
// EXISTING notice, and only after that notice has been read inside the same
// transaction store.UpdateNotice opens -- so a caller who fails it learns
// nothing about whether a DIFFERENT notice id exists: the membership guard
// (RequireCentreMember) still runs, and still refuses a non-member, strictly
// before any notice is ever read.
func requireAuthorOrStaff(actorID, authorID string, callerRoles []string) error {
	if actorID == authorID {
		return nil
	}
	if facade4invitus.HasSpaceManagementAuthority(callerRoles) {
		return nil
	}
	return fmt.Errorf("%w: only the notice's author or centre staff may edit, pin, or archive it", facade.ErrForbidden)
}

// updateNotice is the ONE unexported single-transaction core every public
// write method below is a thin wrapper over (spec/plans/notices-v1.md Task
// 4). It authorizes once (RequireCentreMember -- its own separate,
// nothing-written transaction, per Task 3), then opens ONE transaction via
// the store's UpdateNotice, applies whichever of Title/Body/PinnedUntil/
// Status the mutation carries, stamps UpdatedAt/LastEditedBy ONCE, and
// commits. A failure at any point -- authorization, a cap violation Validate()
// catches, a store error -- leaves the stored notice untouched: nothing here
// writes twice, and nothing writes half of a change.
//
// AuthorID/CreatedAt are set ONLY when the document does not yet exist, from
// the caller's own authenticated id and the server clock -- there is no
// parameter anywhere in this file a caller could use to supply either, so
// "ignoring a spoofed value" is structural, not a runtime check.
// UpdatedAt/LastEditedBy are stamped from the same two sources on EVERY call,
// creation included, so an edit or an archive is always attributable to
// whoever actually made it.
func (f Facade) updateNotice(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID string, mutation noticeMutation) (*models4communitycentrum.NoticeDbo, error) {
	callerRoles, err := RequireCentreMember(ctx, spaceID)
	if err != nil {
		return nil, err
	}
	db, err := facade.GetSneatDB(ctx)
	if err != nil {
		return nil, err
	}
	store := dal4communitycentrum.NewStore(db)
	actorID := ctx.User().GetUserID()
	now := timeNow()

	// A mutation that sets no field is a legal no-op -- PUT{}, or an
	// "unchanged" save from a client -- but it is not a write, and it EDITS
	// nothing, so the founder's 2026-09-02 author-or-staff policy (which
	// gates EDITING/PINNING/ARCHIVING) does not apply to it either: any
	// member may still harmlessly no-op this endpoint, exactly as any member
	// may already read the same notice straight from Firestore
	// (REQ:client-read-no-endpoint). Fixed in the re-review round (R-1): the
	// earlier version always opened a transaction here and unconditionally
	// re-stamped UpdatedAt/LastEditedBy even for this case, so an empty PUT
	// cost a Firestore write for nothing and let any member silently take
	// the last-editor slot on someone else's notice with an empty body. A
	// no-op update is now answered with a plain read: no transaction, no
	// write, UpdatedAt/LastEditedBy untouched. isCreate is excluded from
	// this short-circuit defensively -- every current call site that sets
	// isCreate also sets setTitle/setBody, so this never actually fires for
	// a create, but a future caller must not have its create silently turn
	// into a read.
	if !mutation.isCreate && !mutation.setTitle && !mutation.setBody && !mutation.setPinnedUntil && !mutation.setStatus {
		return store.GetNotice(ctx, string(spaceID), noticeID)
	}

	return store.UpdateNotice(ctx, string(spaceID), noticeID, func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error) {
		if mutation.isCreate {
			if exists {
				return nil, fmt.Errorf("notice id collision: %s already exists in space %s", noticeID, spaceID)
			}
		} else if !exists {
			return nil, fmt.Errorf("%w: no notice %s in space %s", dalrecord.ErrRecordNotFound, noticeID, spaceID)
		} else if err := requireAuthorOrStaff(actorID, current.AuthorID, callerRoles); err != nil {
			// Founder decision 2026-09-02: editing, pinning, and archiving an
			// EXISTING notice is narrowed to its author or centre staff.
			// Checked here, inside the transaction, only once existence is
			// confirmed -- current.AuthorID is unavailable before this point,
			// and RequireCentreMember above has already refused a non-member
			// before any notice was ever read, so this branch never leaks
			// whether noticeID exists to a caller who was never a member.
			return nil, err
		}

		updated := *current
		if mutation.isCreate {
			updated.AuthorID = actorID
			updated.CreatedAt = now
			updated.Status = models4communitycentrum.NoticeStatusPublished
		}
		if mutation.setTitle {
			updated.Title = mutation.title
		}
		if mutation.setBody {
			updated.Body = mutation.body
		}
		if mutation.setPinnedUntil {
			updated.PinnedUntil = mutation.pinnedUntil
		}
		if mutation.setStatus {
			updated.Status = mutation.status
		}
		updated.UpdatedAt = &now
		updated.LastEditedBy = actorID

		if err := updated.Validate(); err != nil {
			return nil, err
		}
		return &updated, nil
	})
}

// CreateNotice posts a new notice in spaceID, authored by the caller, and
// returns the server-generated noticeID alongside the stored document.
func (f Facade) CreateNotice(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, title, body string) (noticeID string, notice *models4communitycentrum.NoticeDbo, err error) {
	noticeID = random.ID(noticeIDLength)
	notice, err = f.updateNotice(ctx, spaceID, noticeID, noticeMutation{
		isCreate: true,
		setTitle: true,
		title:    title,
		setBody:  true,
		body:     body,
	})
	if err != nil {
		return "", nil, err
	}
	return noticeID, notice, nil
}

// UpdateNoticeContent corrects an existing notice's Title AND Body together
// -- both are always set by this call (it has no partial-update mode of its
// own; that is UpdateNoticeContentAndPin's job, see its own doc comment for
// why the two are not the same method). AuthorID/CreatedAt are left
// untouched; UpdatedAt/LastEditedBy are stamped with the editor and the
// server clock. Policy (founder decision 2026-09-02, narrowing v1's original
// any-member-edits rule): only the notice's own author or a caller holding
// centre-staff authority may edit it -- see requireAuthorOrStaff, enforced
// inside updateNotice (REQ:edit-and-pin-existing-notice,
// ac:only-author-or-staff-can-edit).
func (f Facade) UpdateNoticeContent(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID, title, body string) (*models4communitycentrum.NoticeDbo, error) {
	return f.updateNotice(ctx, spaceID, noticeID, noticeMutation{
		setTitle: true,
		title:    title,
		setBody:  true,
		body:     body,
	})
}

// SetNoticePinnedUntil sets, extends, or clears (pinnedUntil == nil) an
// existing notice's pin.
func (f Facade) SetNoticePinnedUntil(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID string, pinnedUntil *time.Time) (*models4communitycentrum.NoticeDbo, error) {
	return f.updateNotice(ctx, spaceID, noticeID, noticeMutation{
		setPinnedUntil: true,
		pinnedUntil:    pinnedUntil,
	})
}

// SetNoticeStatus publishes or archives an existing notice. Archiving never
// deletes the document: it flips Status to archived, and a later call with
// NoticeStatusPublished reverses it.
func (f Facade) SetNoticeStatus(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID string, status models4communitycentrum.NoticeStatus) (*models4communitycentrum.NoticeDbo, error) {
	return f.updateNotice(ctx, spaceID, noticeID, noticeMutation{
		setStatus: true,
		status:    status,
	})
}

// UpdateNoticeContentAndPin is the fifth thin wrapper over the same
// updateNotice core, and the ONLY facade entry point
// api4communitycentrum's combined PUT .../notices/:noticeId route (Task 5)
// calls. Calling UpdateNoticeContent then SetNoticePinnedUntil in sequence
// from the route handler would mean two authorizations, two transactions,
// UpdatedAt stamped twice, and a partial-failure window in which content
// saved and the pin did not. This method is what keeps that one PUT one
// atomic write: one authorization, one transaction, one UpdatedAt (see
// TestUpdateNotice_ContentAndPinInOneRequestIsOneAtomicWrite).
//
// setTitle/setBody/setPinnedUntil select which of the three fields THIS
// request actually touches -- fixed in the review round (SF-1) from an
// earlier, unconditional "always set all three" signature. A PUT is not
// necessarily a full replacement of the whole mutable field set: a caller
// that PUTs only a pin change must not blank the Title and Body it never
// mentioned, and a PUT{} (SF-1's regression case) must change nothing at
// all. False for a flag means "leave that field exactly as stored" -- the
// same "unset means unchanged" contract models4communitycentrum.
// UpdateNoticeRequest's TitleSet/BodySet/PinnedUntilSet track at the HTTP
// boundary; this parameter list is what carries that decision through to the
// one transaction that matters.
func (f Facade) UpdateNoticeContentAndPin(
	ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID string,
	title string, setTitle bool,
	body string, setBody bool,
	pinnedUntil *time.Time, setPinnedUntil bool,
) (*models4communitycentrum.NoticeDbo, error) {
	return f.updateNotice(ctx, spaceID, noticeID, noticeMutation{
		setTitle:       setTitle,
		title:          title,
		setBody:        setBody,
		body:           body,
		setPinnedUntil: setPinnedUntil,
		pinnedUntil:    pinnedUntil,
	})
}
