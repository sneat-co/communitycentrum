package facade4communitycentrum

import (
	"fmt"
	"sync"

	"github.com/dal-go/dalgo/dal"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dal4spaceus"
	"github.com/sneat-co/sneat-core-modules/spaceus/facade4spaceus"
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

// RequireCentreMember refuses a caller who is not a member of the centre's
// Space, or whose Space does not have communitycentrum enabled in
// Space.Data.Modules.
//
// This is PHASE 1 ONLY: it authorizes and writes nothing -- the notice write
// is a separate transaction (facade4communitycentrum's updateNotice, Task 4).
// NoticeDbo never enters the SpaceModuleEntry slot RunModuleSpaceWorkerWithUserCtx
// occupies here.
//
// Checks run cheapest-first: the two syntactic checks (signed-in, well-formed
// id) before the two DB-touching checks (module-enabled, membership).
func RequireCentreMember(ctx facade.ContextWithUser, spaceID coretypes.SpaceID) error {
	if err := requireSignedInUser(ctx); err != nil {
		return err
	}
	if err := checkSpaceID(spaceID); err != nil {
		return err
	}
	if err := spaceAccessAuthority().VerifyActiveOrdinarySpace(ctx, spaceID, CentreExtensionID); err != nil {
		return err
	}
	return dal4spaceus.RunModuleSpaceWorkerWithUserCtx(ctx, spaceID, centreModuleID,
		new(models4communitycentrum.CentreModuleDbo),
		func(ctx facade.ContextWithUser, tx dal.ReadwriteTransaction, params *centreModuleWorkerParams) error {
			return params.GetRecords(ctx, tx)
		})
}
