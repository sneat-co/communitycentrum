// Package const4communitycentrum holds the canonical identifiers for the
// NoticeBoard.cc extension (community centres): its extension ID, its space
// registration profile, and the public hosts whose origins the API server must
// trust for CORS.
package const4communitycentrum

import (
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
// and the hosts whose origins the API must trust.
func Extension() extension.Config {
	return extension.NewExtension(
		ExtensionID,
		extension.RegisterKnownHosts(KnownHosts...),
		extension.RegisterSpaceProfile(SpaceRegistrationProfile),
	)
}
