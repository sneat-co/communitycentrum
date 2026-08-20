// Package const4communitycentrum holds the canonical identifiers for the
// NoticeBoard.cc extension (community centres): its extension ID, the
// space type a community centre registers as, and the public hosts whose
// origins the API server must trust for CORS.
package const4communitycentrum

import (
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/extension"
)

// ExtensionID is this extension's canonical id — the value registered with
// the platform (space-module key, analytics event prefix, etc). customize.sh
// updates this value automatically; no manual edit needed after scaffolding.
const ExtensionID = "communitycentrum"

// SpaceTypeCommunityCentre is the Sneat space type a community centre registers
// as. It is semantically distinct from ExtensionID: the extension is
// "communitycentrum", the space type is "community-center". Registering a centre
// creates a Sneat Space of this type (see facade4communitycentrum.CreateCentreSpace);
// there is NO parallel tenant model.
//
// NOTE: the platform only accepts this value once it is added to
// coretypes.IsValidSpaceType (a coordinated sneat-go-core release + redeploy) —
// see backend/README.md "Integration gaps".
const SpaceTypeCommunityCentre coretypes.SpaceType = "community-center"

// KnownHosts are the public hosts NoticeBoard.cc serves from; their origins must
// be trusted for CORS by the API server (extension.RegisterKnownHosts).
var KnownHosts = []string{
	"noticeboard.cc",
	"www.noticeboard.cc",
}

// Extension returns the NoticeBoard.cc extension configuration for the host
// (sneat-go) to register. It mirrors gametableext.Extension(): it declares the
// extension id and the known hosts. Routes, delays, and notificators are added
// by the host composition root as real surfaces land.
func Extension() extension.Config {
	return extension.NewExtension(
		ExtensionID,
		extension.RegisterKnownHosts(KnownHosts...),
	)
}
