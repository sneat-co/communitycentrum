package facade4communitycentrum

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/dal-go/dalgo/dal"
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-core-modules/userus/dbo4userus"
	"github.com/sneat-co/sneat-ext-contracts/contactus/contactusmodels/briefs4contactus"
	"github.com/sneat-co/sneat-ext-contracts/contactus/contactusmodels/const4contactus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/sneat-co/sneat-go-core/sneatcoretesting"
	"github.com/strongo/strongoapp/person"
	"github.com/strongo/validation"
)

const (
	centreTestSpaceID = coretypes.SpaceID("centre_limerick")
	centreTestMember  = "user-staff-1"
	centreTestOutside = "user-not-a-member"

	// centreTestStaffCandidate is the id used wherever a test needs to grant
	// a caller a role via a contactus ContactBrief (grantSpaceRoles below).
	// It MUST be alphanumeric/underscore only:
	// briefs4contactus.ContactBrief.Validate() rejects a hyphenated UserID
	// (core.IsAlphanumericOrUnderscore), unlike the plain space-membership
	// ids above, which only ever appear in Space.Data.UserIDs and are never
	// validated against that rule.
	centreTestStaffCandidate = "userStaffCandidate"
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
		space.Data.Modules = []string{CentreExtensionID}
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

// grantSpaceRoles seeds the centre Space's own contactus module document
// (spaces/{spaceID}/ext/contactus) with a contact brief for userID carrying
// roles. This is the LIVE record RequireCentreMember now reads (MBB-1 fix,
// re-check round 2026-09-02) to resolve the callerRoles it returns -- inside
// its existing GetRecords/GetMulti call, not a second read. Used by tests
// that need a caller who currently holds a specific SpaceMemberRole (e.g.
// "admin", one of facade4invitus.AuthorityConferringSpaceMemberRoles)
// rather than plain, role-less membership.
func grantSpaceRoles(t *testing.T, db dal.DB, ctx context.Context, spaceID coretypes.SpaceID, userID string, roles ...string) {
	t.Helper()
	brief := &briefs4contactus.ContactBrief{
		Type:  briefs4contactus.ContactTypePerson,
		Title: "Test " + userID,
	}
	brief.UserID = userID
	brief.Roles = roles

	module := new(contactusSpaceBrief)
	module.Contacts = map[string]*briefs4contactus.ContactBrief{
		"contact-" + userID: brief,
	}
	rec := dalrecord.NewRecordWithData(
		coretypes.NewSpaceModuleKey(spaceID, const4contactus.ExtensionID),
		module,
	)
	if err := db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Insert(ctx, rec)
	}); err != nil {
		t.Fatalf("failed to seed contactus contact brief roles for %s: %v", userID, err)
	}
}

// seedStaleUserSpaceMirror seeds userID's own UserDbo -- a minimal but
// VALID one, following sneat-core-modules/spaceus/facade4spaceus's own
// register_space_test.go setupRegisterSpace() recipe -- with a recorded
// space brief carrying roles for spaceID.
//
// Production code no longer reads this record for authorization (that is
// exactly MBB-1's fix): dbo4userus.UserDbo.Spaces[spaceID].Roles is a
// join-time mirror contactus writes once, on join or space creation, and
// never corrects on promotion, demotion, or a direct role edit -- see
// contactusSpaceBrief's doc comment in centre_access.go. This helper exists
// ONLY so a regression test can plant a STALE mirror value that
// DISAGREES with the live contactus contact brief (grantSpaceRoles above)
// and prove RequireCentreMember's decision follows the live brief, not this
// mirror -- see TestUpdateNoticeContent_DemotedContactBriefRoleIsRefused and
// TestUpdateNoticeContent_PromotedContactBriefRoleIsAccepted.
func seedStaleUserSpaceMirror(t *testing.T, db dal.DB, ctx context.Context, spaceID coretypes.SpaceID, userID string, roles ...string) {
	t.Helper()
	user := dbo4userus.NewUserEntry(userID)
	user.Data.CountryID = "--"
	user.Data.Status = dbmodels.StatusActive
	user.Data.Gender = dbmodels.GenderMale
	user.Data.AgeGroup = dbmodels.AgeGroupAdult
	user.Data.Type = briefs4contactus.ContactTypePerson
	user.Data.Names = &person.NameFields{FirstName: "Test", LastName: userID}
	user.Data.Created = dbmodels.CreatedInfo{
		Client: dbmodels.RemoteClientInfo{HostOrApp: "communitycentrum-test", RemoteAddr: "127.0.0.1"},
	}
	user.Data.SetSpaceBrief(spaceID, &dbo4userus.UserSpaceBrief{
		SpaceBrief: dbo4spaceus.SpaceBrief{
			Type:   coretypes.SpaceTypeCompany,
			Title:  "The Village Hall",
			Status: dbmodels.StatusActive,
		},
		UserContactID: "contact-" + userID,
		Roles:         roles,
	})
	if err := db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Insert(ctx, user.Record)
	}); err != nil {
		t.Fatalf("failed to seed a stale UserDbo space-brief mirror for %s: %v", userID, err)
	}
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

	if _, err := RequireCentreMember(centreUserCtx(ctx, centreTestMember), centreTestSpaceID); err != nil {
		t.Errorf("RequireCentreMember() = %v, want nil for a member of a module-enabled space", err)
	}
}

// A member with no recorded UserDbo space brief (never granted an explicit
// role) authorizes with a nil, not an error, callerRoles -- nil/empty roles
// means "no staff authority", never "authorization failed"; membership alone
// (proven above) is enough to pass RequireCentreMember itself.
func TestRequireCentreMember_MemberWithNoRoleBriefGetsNilCallerRoles(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)

	callerRoles, err := RequireCentreMember(centreUserCtx(ctx, centreTestMember), centreTestSpaceID)
	if err != nil {
		t.Fatalf("RequireCentreMember() = %v, want nil", err)
	}
	if callerRoles != nil {
		t.Errorf("callerRoles = %v, want nil for a member with no recorded UserDbo space brief", callerRoles)
	}
}

// A member who DOES hold a recorded role in the centre Space gets it back
// from the same call -- this is the read updateNotice's author-or-staff
// check (founder decision 2026-09-02) relies on, proven end to end here
// rather than only at the facade layer.
func TestRequireCentreMember_ReturnsCallerRolesFromTheirLiveContactusContactBrief(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
	grantSpaceRoles(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "admin")

	callerRoles, err := RequireCentreMember(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID)
	if err != nil {
		t.Fatalf("RequireCentreMember() = %v, want nil", err)
	}
	if len(callerRoles) != 1 || callerRoles[0] != "admin" {
		t.Errorf("callerRoles = %v, want [\"admin\"]", callerRoles)
	}
}

// TestRequireCentreMember_IgnoresAStaleUserDboMirror is the direct
// regression proof for MBB-1: a caller whose long-abandoned
// dbo4userus.UserDbo space-brief mirror still claims "admin" (planted here
// via seedStaleUserSpaceMirror, never written by any production code path
// exercised by this test) must NOT be treated as staff when their LIVE
// contactus contact brief carries no roles at all -- proving
// RequireCentreMember reads the live brief, never the mirror.
func TestRequireCentreMember_IgnoresAStaleUserDboMirror(t *testing.T) {
	ctx, db := newCentreTestSpace(t, true, centreTestMember, centreTestStaffCandidate)
	seedStaleUserSpaceMirror(t, db, ctx, centreTestSpaceID, centreTestStaffCandidate, "admin")
	// No contactus contact brief is seeded for centreTestStaffCandidate at all.

	callerRoles, err := RequireCentreMember(centreUserCtx(ctx, centreTestStaffCandidate), centreTestSpaceID)
	if err != nil {
		t.Fatalf("RequireCentreMember() = %v, want nil", err)
	}
	if len(callerRoles) != 0 {
		t.Errorf("callerRoles = %v, want none -- a stale UserDbo mirror claiming \"admin\" must never be consulted", callerRoles)
	}
}

func TestRequireCentreMember_RejectsNonMember(t *testing.T) {
	ctx, _ := newCentreTestSpace(t, true, centreTestMember)

	_, err := RequireCentreMember(centreUserCtx(ctx, centreTestOutside), centreTestSpaceID)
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

	_, err := RequireCentreMember(anonymous, centreTestSpaceID)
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
				_, err = RequireCentreMember(member, bad)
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

	_, err := RequireCentreMember(centreUserCtx(ctx, centreTestMember), centreTestSpaceID)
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

	if _, err := RequireCentreMember(centreUserCtx(ctx, centreTestMember), centreTestSpaceID); err != nil {
		t.Fatalf("RequireCentreMember() = %v, want nil", err)
	}

	assertModuleDocAbsent(t)
}
