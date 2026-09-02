package facade4communitycentrum

import (
	"fmt"
	"sync"

	"github.com/dal-go/dalgo/dal"
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/facade4spaceus"
	"github.com/sneat-co/sneat-ext-contracts/contactus/contactusmodels/briefs4contactus"
	"github.com/sneat-co/sneat-ext-contracts/contactus/contactusmodels/const4contactus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/strongo/validation"
)

// CentreExtensionID is a LOCAL copy of const4communitycentrum.ExtensionID.
//
// It is declared here, not imported from const4communitycentrum, because
// const4communitycentrum.Extension() (Task 5) registers
// api4communitycentrum.RegisterRoutes, and api4communitycentrum imports THIS
// package for its facade calls -- so const4communitycentrum importing this
// package back would be an import cycle. This is exactly
// gametable/backend/const4gametable's own reasoning for keeping ExtensionID
// out of gametableext ("the facade layer needs it and gametableext imports
// the facade -- the other direction would be an import cycle"), applied to
// cc's inverted package split (cc keeps the small facade-safe id IN the
// facade package instead of a third package, since nothing else needs a
// standalone const4communitycentrum-shaped package here).
//
// const4communitycentrum.ExtensionID MUST stay equal to this;
// TestFacadeExtensionIDAgreesWithConst (const4communitycentrum/module_test.go)
// proves it.
const CentreExtensionID = "communitycentrum"

// The access guard every centre-scoped NoticeBoard.cc write goes through. It
// is structurally a copy of facade4gametable.RequireVenueMember, with the
// module-enabled gap that guard leaves open CLOSED (see
// spaceAccessAuthority/VerifyActiveOrdinarySpace below): membership alone is
// not enough, because dal4spaceus's own check only compares the caller
// against Space.Data.UserIDs, so without a further check any member of ANY
// `company` space -- a plumber's business, a chess club -- could post a
// NoticeDbo into a space that never registered NoticeBoard.

// centreModuleID is the space-module record every NoticeBoard.cc feature
// hangs off: one document per Space, keyed by this extension's id. Reading it
// is also how membership is proven below -- the space worker refuses a
// non-member before the read.
var centreModuleID = coretypes.ExtID(CentreExtensionID)

type centreModuleWorkerParams = dal4spaceus.ModuleSpaceWorkerParams[*models4communitycentrum.CentreModuleDbo]

// spaceAccessAuthority is built once, lazily: NewCurrentSpaceAccessAuthority
// holds no per-request state and re-reads Space membership/modules fresh on
// every call, exactly the fleet's own precedent
// (sneat-core-modules/linkage/api4linkage/http_apply_space_link.go:26-30).
var spaceAccessAuthority = sync.OnceValue(func() *facade4spaceus.CurrentSpaceAccessAuthority {
	return facade4spaceus.NewCurrentSpaceAccessAuthority()
})

// requireSignedInUser refuses a caller with no user id.
//
// Defense in depth against something real: dal4spaceus SKIPS its membership
// check entirely when the user id is empty -- it only compares a NON-empty id
// against Space.Data.UserIDs -- so without this the only thing keeping an
// anonymous caller out would be the verify.AuthenticationRequired(true)
// option on the HTTP route. That makes the facade unsafe for any caller that
// does not come through such a route.
func requireSignedInUser(ctx facade.ContextWithUser) error {
	if ctx.User().GetUserID() == "" {
		return fmt.Errorf("%w: this operation requires a signed-in user", facade.ErrUnauthorized)
	}
	return nil
}

// checkSpaceID rejects a malformed space id BEFORE it reaches
// coretypes.NewSpaceKey, which PANICS on one -- and the space id on these
// routes comes straight out of a client-supplied URL path. This partly
// duplicates VerifyActiveOrdinarySpace's own ValidateSpaceID call below; kept
// anyway, because it is what stops a malformed id reaching NewSpaceKey and
// panicking, and it costs nothing.
func checkSpaceID(spaceID coretypes.SpaceID) error {
	if err := coretypes.ValidateSpaceID(spaceID); err != nil {
		return fmt.Errorf("%w: %v", validation.NewErrBadRequestFieldValue("spaceID", err.Error()), err)
	}
	return nil
}

// contactusSpaceBrief is a MINIMAL, cc-local read shape for
// spaces/{spaceID}/ext/contactus, composed ONLY from sneat-ext-contracts'
// shared contactus contract types (briefs4contactus) -- never from
// contactus's own backend packages (contactus/backend/dal4contactus,
// contactus/backend/dbo4contactus), which cc's AGENTS.md/backend/README.md
// forbid importing as "another extension's DAL". Its shape mirrors the real
// stored document, contactus/backend/dbo4contactus.ContactusSpaceDbo (a
// TotalContactsCountByStatus counter plus
// briefs4contactus.WithSingleSpaceContactsWithoutContactIDs[*briefs4contactus.ContactBrief]),
// minus the counter cc does not need -- an unmapped stored field is simply
// ignored by dalgo2firestore on read, not an error.
//
// This is the fix for MBB-1, raised in the re-check round (2026-09-02):
// dbo4userus.UserDbo.Spaces[spaceID].Roles -- what RequireCentreMember read
// before this change -- is a join-time mirror. contactus writes it once, on
// join (contactus/backend/facade4contactus/ensure_space_member.go:131-136)
// or at space creation, and never corrects it: a role change
// (contactus/backend/facade4contactus/update_contact_roles.go) writes only
// the contact document and its brief inside ext/contactus, never touching
// the mirror -- grepping that file for targetUser|UserDbo|SetSpaceBrief|Spaces
// returns zero hits. So a demoted staff member keeps acting as staff
// indefinitely (the mirror still says "admin"), and a freshly promoted one
// is refused until something unrelated happens to rewrite their mirror (the
// mirror still says "member"). Both were reproduced and executed against
// this PR's original code. The live authority record the rest of the fleet
// already reads for this exact question is the CONTACTUS CONTACT BRIEF, not
// the mirror: contactus's own canManageMembership
// (ensure_space_member.go:84-86, 148-162) and core-modules' invite-claim
// re-check (invitus/facade4invitus/grantable_member_role.go:300-306,
// validateClaimedMemberRoleStillGrantable, via SpaceContactsSession.
// GetContactBriefByUserID) both read it. That re-check helper itself is not
// reusable here: its registered ContactusAccess singleton
// (invitus/facade4invitus/contactus_access.go:156) is an unexported package
// var with no exported getter, reachable only from inside facade4invitus's
// own invite flows.
type contactusSpaceBrief struct {
	briefs4contactus.WithSingleSpaceContactsWithoutContactIDs[*briefs4contactus.ContactBrief]
}

// RequireCentreMember refuses a caller who is not a member of the centre's
// Space, or whose Space does not have communitycentrum enabled in
// Space.Data.Modules. On success it also returns the caller's CURRENT
// SpaceMemberRoles in this Space (const4contactus.SpaceMemberRole values --
// "owner"/"admin"/"creator"/"contributor"/"member"/... -- read from the
// LIVE contactus contact brief for this caller in this Space; see
// contactusSpaceBrief's doc comment for why, and why not the dbo4userus
// mirror). callerRoles is nil, not an error, whenever there is nothing to
// read: no ext/contactus module document at all, or one with no contact
// brief for this caller. A nil or empty callerRoles ALWAYS means "no staff
// authority", NEVER "authorization failed" or "lookup failed" -- those two
// cases are indistinguishable by design, because membership itself was
// already proven above, before roles are ever read.
//
// Founder decision 2026-09-02 ("only a notice's author or centre staff may
// edit, pin, or archive it") is what callerRoles exists to serve:
// facade4communitycentrum.updateNotice (Task 4) is the ONLY caller of this
// function, and it needs the caller's roles at exactly the point membership
// is already being resolved to decide, per notice, whether a non-author
// caller qualifies as staff (facade4invitus.HasSpaceManagementAuthority).
// The contactus module document is therefore fetched INSIDE the same
// GetRecords/GetMulti call this guard already makes for the
// ext/communitycentrum module document below -- one more key in the same
// batched read, not a second database round trip (authorization is not the
// hot path regardless -- a centre posts and edits a handful of notices a
// month -- so even a second read would have been an accepted cost; it is
// not needed here).
//
// This is PHASE 1 ONLY: it authorizes and writes nothing -- the notice write
// is a separate transaction (facade4communitycentrum's updateNotice, Task 4).
// NoticeDbo never enters the SpaceModuleEntry slot RunModuleSpaceWorkerWithUserCtx
// occupies here, and nothing here ever writes to ext/contactus either.
//
// Checks run cheapest-first: the two syntactic checks (signed-in, well-formed
// id) before the two DB-touching checks (module-enabled, membership).
func RequireCentreMember(ctx facade.ContextWithUser, spaceID coretypes.SpaceID) (callerRoles []string, err error) {
	if err = requireSignedInUser(ctx); err != nil {
		return nil, err
	}
	if err = checkSpaceID(spaceID); err != nil {
		return nil, err
	}
	if err = spaceAccessAuthority().VerifyActiveOrdinarySpace(ctx, spaceID, CentreExtensionID); err != nil {
		return nil, err
	}
	contactusModule := new(contactusSpaceBrief)
	contactusRecord := dalrecord.NewRecordWithData(
		coretypes.NewSpaceModuleKey(spaceID, const4contactus.ExtensionID),
		contactusModule,
	)
	err = dal4spaceus.RunModuleSpaceWorkerWithUserCtx(ctx, spaceID, centreModuleID,
		new(models4communitycentrum.CentreModuleDbo),
		func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *centreModuleWorkerParams) error {
			return params.GetRecords(ctx, tx, contactusRecord)
		})
	if err != nil {
		return nil, err
	}
	if contactusRecord.Exists() {
		if _, brief := contactusModule.GetContactBriefByUserID(ctx.User().GetUserID()); brief != nil {
			callerRoles = brief.Roles
		}
	}
	return callerRoles, nil
}
