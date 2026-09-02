// Package const4communitycentrum holds the canonical identifiers for the
// NoticeBoard.cc extension (community centres): its extension ID, its space
// registration profile, and the public hosts whose origins the API server must
// trust for CORS.
//
// SF-7 (review round, PR #42) flagged that Extension() below now pulls in
// api4communitycentrum -> facade4communitycentrum -> dal4communitycentrum +
// sneat-core-modules/spaceus + dalgo, so importing this package for the
// lightweight constants above pays for the whole backend -- not a leaf
// package, despite its own doc comment's stated purpose, and unlike
// gametable's const4gametable (which stays a true leaf; the routes-and-
// Extension() wiring lives in the separate gametableext package instead).
//
// The textbook fix -- move Extension()/RegisterRoutes into a new
// communitycentrumext package, mirroring gametableext, and let this package
// go back to being a pure leaf -- was investigated and NOT applied, because
// it is unsafe to do unilaterally in this repo: sneat-go/pkg/sneatmain/sneat_main.go:434
// already calls const4communitycentrum.Extension() BY NAME, in production,
// for KnownHosts/SpaceRegistrationProfile registration that predates and is
// unrelated to notices. Moving Extension() out would mean that symbol no
// longer exists here, breaking sneat-go's BUILD the moment it picked up a
// backend tag past this one -- not a lint nit, a compile failure in a
// different repo this PR cannot fix or coordinate in the same change. A safe
// version of this fix needs a companion sneat-go PR updating that call site
// (and, per the plan's own release-chain table, going through the same
// user-gated checkpoint as the pin bump) -- raised here rather than done
// silently, matching Task 6's already-established "the sneat-go side is a
// decision, not a unilateral code change" boundary.
package const4communitycentrum

import (
	"github.com/sneat-co/communitycentrum/backend/api4communitycentrum"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/extension"
)

// ExtensionID is this extension's canonical id — the value registered with
// the platform (space-module key, analytics event prefix, etc). customize.sh
// updates this value automatically; no manual edit needed after scaffolding.
const ExtensionID = "communitycentrum"

// SlugNamespace is the slugs namespace NoticeBoard claims public centre URLs
// in, e.g. noticeboard.cc/c/st-marys-village-hall.
const SlugNamespace = "communitycentrum:space"

// SpaceRegistrationProfile declares what registering a community centre means.
//
// A centre registers as a `company` Space: its staff are members and its public
// are customers (Competios decision 0009), which is exactly what `company`
// means. What makes the Space a community centre is this extension's id in
// SpaceDbo.Modules, not the Space type.
//
// This replaces the `community-center` space type NoticeBoard previously
// minted. That type had to be added to coretypes, to two TypeScript unions, and
// to spaceus' ordinary-space check — a list in a module NoticeBoard does not
// own, which it was never added to, so a centre Space could never obtain a
// capability reservation. Assetus had meanwhile reached for the same concept
// and spelled it "community". See sneat-specs decision 0006.
var SpaceRegistrationProfile = extension.SpaceRegistrationProfile{
	SpaceType:     coretypes.SpaceTypeCompany,
	SlugNamespace: SlugNamespace,
}

// KnownHosts are the public hosts NoticeBoard.cc serves from; their origins must
// be trusted for CORS by the API server (extension.RegisterKnownHosts).
var KnownHosts = []string{
	"noticeboard.cc",
	"www.noticeboard.cc",
}

// Extension returns the NoticeBoard.cc extension configuration for the host
// (sneat-go) to register: the extension id, what registering a centre creates,
// the hosts whose origins the API must trust, and (RegisterRoutes) the
// notices write routes api4communitycentrum defines.
//
// api4communitycentrum.RegisterRoutes registers exactly three routes -- one
// POST, two PUT, no read route (see api4communitycentrum/notice_routes.go) --
// and const4communitycentrum.ExtensionID MUST stay equal to
// facade4communitycentrum.CentreExtensionID: that package cannot import this
// one (const4communitycentrum -> api4communitycentrum -> facade4communitycentrum
// -> const4communitycentrum would be an import cycle), so it keeps its own
// local copy of the id string. TestFacadeExtensionIDAgreesWithConst below
// pins the two together.
func Extension() extension.Config {
	return extension.NewExtension(
		ExtensionID,
		extension.RegisterKnownHosts(KnownHosts...),
		extension.RegisterSpaceProfile(SpaceRegistrationProfile),
		extension.RegisterRoutes(api4communitycentrum.RegisterRoutes),
	)
}
