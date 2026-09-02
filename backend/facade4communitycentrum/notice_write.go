package facade4communitycentrum

import (
	"fmt"
	"time"

	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/dal4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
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
type noticeMutation struct {
	isCreate bool

	setContent bool
	title      string
	body       string

	setPinnedUntil bool
	pinnedUntil    *time.Time

	setStatus bool
	status    models4communitycentrum.NoticeStatus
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
	if err := RequireCentreMember(ctx, spaceID); err != nil {
		return nil, err
	}
	db, err := facade.GetSneatDB(ctx)
	if err != nil {
		return nil, err
	}
	store := dal4communitycentrum.NewStore(db)
	actorID := ctx.User().GetUserID()
	now := timeNow()

	return store.UpdateNotice(ctx, string(spaceID), noticeID, func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error) {
		if mutation.isCreate {
			if exists {
				return nil, fmt.Errorf("notice id collision: %s already exists in space %s", noticeID, spaceID)
			}
		} else if !exists {
			return nil, fmt.Errorf("%w: no notice %s in space %s", dalrecord.ErrRecordNotFound, noticeID, spaceID)
		}

		updated := *current
		if mutation.isCreate {
			updated.AuthorID = actorID
			updated.CreatedAt = now
			updated.Status = models4communitycentrum.NoticeStatusPublished
		}
		if mutation.setContent {
			updated.Title = mutation.title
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
		isCreate:   true,
		setContent: true,
		title:      title,
		body:       body,
	})
	if err != nil {
		return "", nil, err
	}
	return noticeID, notice, nil
}

// UpdateNoticeContent corrects an existing notice's Title/Body.
// AuthorID/CreatedAt are left untouched; UpdatedAt/LastEditedBy are stamped
// with the editor and the server clock. v1 policy: any member may edit any
// notice, not only its author (REQ:edit-and-pin-existing-notice).
func (f Facade) UpdateNoticeContent(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID, title, body string) (*models4communitycentrum.NoticeDbo, error) {
	return f.updateNotice(ctx, spaceID, noticeID, noticeMutation{
		setContent: true,
		title:      title,
		body:       body,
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
// calls. That route's body is a full replacement of Title/Body/PinnedUntil in
// ONE request; calling UpdateNoticeContent then SetNoticePinnedUntil in
// sequence from the route handler would mean two authorizations, two
// transactions, UpdatedAt stamped twice, and a partial-failure window in
// which content saved and the pin did not -- unacceptable for a PUT, whose
// whole contract is that the body is a full replacement. This method is what
// keeps that one PUT one atomic write: one authorization, one transaction,
// one UpdatedAt (see TestUpdateNotice_ContentAndPinInOneRequestIsOneAtomicWrite).
func (f Facade) UpdateNoticeContentAndPin(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID, title, body string, pinnedUntil *time.Time) (*models4communitycentrum.NoticeDbo, error) {
	return f.updateNotice(ctx, spaceID, noticeID, noticeMutation{
		setContent:     true,
		title:          title,
		body:           body,
		setPinnedUntil: true,
		pinnedUntil:    pinnedUntil,
	})
}
