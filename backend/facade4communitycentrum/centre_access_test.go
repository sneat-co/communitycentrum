package facade4communitycentrum

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/dal-go/dalgo/dal"
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/const4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/sneat-co/sneat-go-core/sneatcoretesting"
	"github.com/strongo/validation"
)

const (
	centreTestSpaceID = coretypes.SpaceID("centre_limerick")
	centreTestMember  = "user-staff-1"
	centreTestOutside = "user-not-a-member"
)

// newCentreTestSpace puts a real `company` Space in an in-memory database
// with the given members, enabling the communitycentrum module iff
// moduleEnabled -- so RequireCentreMember's membership check and its
// module-enabled check both have something true (or false) to check
// against. Nothing here stubs the worker itself: the authorization path under
// test is the real dal4spaceus/facade4spaceus one.
func newCentreTestSpace(t *testing.T, moduleEnabled bool, memberIDs ...string) (context.Context, dal.DB) {
	t.Helper()
	ctx, db := sneatcoretesting.SetupMemoryDB(t)

	space := dbo4spaceus.NewSpaceEntry(centreTestSpaceID)
	space.Data.Type = coretypes.SpaceTypeCompany
	space.Data.Title = "The Village Hall"
	space.Data.Status = dbmodels.StatusActive
	space.Data.UserIDs = memberIDs
	if moduleEnabled {
		space.Data.Modules = []string{const4communitycentrum.ExtensionID}
	}
	space.Data.CreatedAt = centreTestCreatedAt()
	space.Data.CreatedBy = memberIDs[0]
	space.Data.IncreaseVersion(centreTestCreatedAt(), memberIDs[0])

	if err := space.Data.Validate(); err != nil {
		t.Fatalf("the test space itself must be a valid space record: %v", err)
	}
	if err := db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Insert(ctx, space.Record)
	}); err != nil {
		t.Fatalf("failed to seed the test space: %v", err)
	}
	return ctx, db
}

func centreTestCreatedAt() time.Time { return time.Date(2026, 9, 1, 12, 0, 0, 0, time.UTC) }

func centreUserCtx(ctx context.Context, userID string) facade.ContextWithUser {
	return facade.NewContextWithUserID(ctx, userID)
}

// centreAnonymousUserContext is the shape an in-process caller with no
// signed-in user would arrive with. facade.NewContextWithUserID panics on an
// empty id, so this is the only way to reach that state.
type centreAnonymousUserContext struct{}

func (centreAnonymousUserContext) GetUserID() string { return "" }

func centreAnonymousCtx(ctx context.Context) facade.ContextWithUser {
	return facade.NewContextWithUser(ctx, centreAnonymousUserContext{})
}

func TestRequireCentreMember_AllowsAMemberOfAModuleEnabledSpace(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)

	if err := RequireCentreMember(centreUserCtx(ctx, centreTestMember), centreTestSpaceID); err != nil {
		t.Errorf("RequireCentreMember() = %v, want nil for a member of a module-enabled space", err)
	}
}

func TestRequireCentreMember_RejectsNonMember(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)

	err := RequireCentreMember(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID)
	if err == nil {
		t.Fatal("RequireCentreMember() = nil, want an error for a non-member")
	}
	if !errors.Is(err, facade.ErrUnauthorized) {
		t.Errorf("RequireCentreMember() error = %v, want it to wrap facade.ErrUnauthorized", err)
	}
}

// dal4spaceus SKIPS its membership check entirely for an empty user id, so
// without requireSignedInUser the HTTP route's AuthenticationRequired option
// would be the ONLY thing keeping an anonymous caller out.
func TestRequireCentreMember_RejectsCallerWithNoUser(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	anonymous := centreAnonymousCtx(ctx)

	err := RequireCentreMember(anonymous, centreTestSpaceID)
	if err == nil {
		t.Fatal("RequireCentreMember() = nil, want an error for an anonymous caller")
	}
	if !errors.Is(err, facade.ErrUnauthorized) {
		t.Errorf("RequireCentreMember() error = %v, want it to wrap facade.ErrUnauthorized", err)
	}
}

// coretypes.NewSpaceKey PANICS on a malformed id, and the space id on the
// HTTP routes comes straight out of a client-supplied URL path, so a bad id
// must be refused here -- a 400-shaped error, never a crashed process.
func TestRequireCentreMember_RejectsMalformedSpaceID(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)
	member := centreUserCtx(ctx, centreTestMember)

	for _, bad := range []coretypes.SpaceID{"", "Not-An-Id", "space-with-hyphens", "way_too_long_space_id_that_exceeds_the_limit"} {
		t.Run(string(bad), func(t *testing.T) {
			var err error
			if panicked := func() (didPanic bool) {
				defer func() {
					if recover() != nil {
						didPanic = true
					}
				}()
				err = RequireCentreMember(member, bad)
				return false
			}(); panicked {
				t.Fatalf("RequireCentreMember(%q) panicked, want a 400-shaped error", bad)
			}
			if err == nil {
				t.Fatalf("RequireCentreMember(%q) = nil, want an error", bad)
			}
			if !validation.IsBadRequestError(err) {
				t.Errorf("RequireCentreMember(%q) error = %v, want a bad-request error", bad, err)
			}
		})
	}
}

// A member of a `company` space that never registered NoticeBoard (its
// Modules does not contain communitycentrum) must be refused -- membership
// alone is not enough, or any member of ANY company space (a plumber's
// business, a chess club) could post into a space that never opted in.
func TestRequireCentreMember_RejectsMemberOfAModuleDisabledSpace(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, false, centreTestMember)

	err := RequireCentreMember(centreUserCtx(ctx, centreTestMember), centreTestSpaceID)
	if err == nil {
		t.Fatal("RequireCentreMember() = nil, want an error for a member of a module-disabled space")
	}
	if !errors.Is(err, facade.ErrUnauthorized) {
		t.Errorf("RequireCentreMember() error = %v, want it to wrap facade.ErrUnauthorized", err)
	}
}

// RequireCentreMember is phase 1 only: it authorizes and writes nothing. The
// module document is absent before the call; it must still be absent after a
// SUCCESSFUL authorization -- nothing marks it changed, so the transaction it
// opens commits with no writes at all.
func TestRequireCentreMember_WritesNothing(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember)

	moduleKey := coretypes.NewSpaceModuleKey(centreTestSpaceID, centreModuleID)
	assertModuleDocAbsent := func(t *testing.T) {
		t.Helper()
		err := db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
			rec := dalrecord.NewRecordWithData(moduleKey, new(models4communitycentrum.CentreModuleDbo))
			return tx.Get(ctx, rec)
		})
		if err == nil || !dalrecord.IsNotFound(err) {
			t.Fatalf("expected the ext/communitycentrum module document to be absent, got err=%v", err)
		}
	}
	assertModuleDocAbsent(t)

	if err := RequireCentreMember(centreUserCtx(ctx, centreTestMember), centreTestSpaceID); err != nil {
		t.Fatalf("RequireCentreMember() = %v, want nil", err)
	}

	assertModuleDocAbsent(t)
}
