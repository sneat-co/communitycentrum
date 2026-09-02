package const4communitycentrum

import (
	"net/http"
	"strings"
	"testing"

	"github.com/sneat-co/communitycentrum/backend/facade4communitycentrum"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/extension"
)

func TestExtensionConstants(t *testing.T) {
	if ExtensionID != "communitycentrum" {
		t.Errorf("ExtensionID = %q, want %q", ExtensionID, "communitycentrum")
	}
	if SlugNamespace != "communitycentrum:space" {
		t.Errorf("SlugNamespace = %q, want %q", SlugNamespace, "communitycentrum:space")
	}
}

func TestExtension_KnownHosts(t *testing.T) {
	ext := Extension()

	if got := string(ext.ID()); got != ExtensionID {
		t.Errorf("ext.ID() = %q, want %q", got, ExtensionID)
	}

	hosts := ext.KnownHosts()
	want := map[string]bool{"noticeboard.cc": true, "www.noticeboard.cc": true}
	if len(hosts) != len(want) {
		t.Fatalf("KnownHosts() = %v, want %d hosts", hosts, len(want))
	}
	for _, h := range hosts {
		if !want[h] {
			t.Errorf("unexpected known host %q", h)
		}
	}
}

// TestSpaceRegistrationProfile guards the two things registering a centre now
// depends on: that a centre is a `company` Space (staff are members, the public
// are customers — Competios decision 0009), and that the profile is valid, so
// registering the extension cannot panic at startup.
func TestSpaceRegistrationProfile(t *testing.T) {
	if got := SpaceRegistrationProfile.SpaceType; got != coretypes.SpaceTypeCompany {
		t.Errorf("SpaceType = %q, want %q", got, coretypes.SpaceTypeCompany)
	}
	if got := SpaceRegistrationProfile.SlugNamespace; got != SlugNamespace {
		t.Errorf("SlugNamespace = %q, want %q", got, SlugNamespace)
	}
	if err := SpaceRegistrationProfile.Validate(); err != nil {
		t.Errorf("SpaceRegistrationProfile.Validate() = %v, want nil", err)
	}
}

// TestExtension_DeclaresSpaceProfile proves the profile actually reaches the
// platform: RegisterSpace looks it up by extension id, so an extension that
// builds fine but declares nothing would fail only at registration time.
func TestExtension_DeclaresSpaceProfile(t *testing.T) {
	extension.ResetSpaceProfilesForTest()
	t.Cleanup(extension.ResetSpaceProfilesForTest)

	ext := Extension()

	declared := ext.SpaceProfile()
	if declared == nil {
		t.Fatal("Extension() declares no space registration profile")
	}
	if declared.SpaceType != coretypes.SpaceTypeCompany {
		t.Errorf("declared SpaceType = %q, want %q", declared.SpaceType, coretypes.SpaceTypeCompany)
	}

	fromRegistry, ok := extension.LookupSpaceProfile(ext.ID())
	if !ok {
		t.Fatal("the platform registry has no profile for communitycentrum")
	}
	if fromRegistry.SlugNamespace != SlugNamespace {
		t.Errorf("registry SlugNamespace = %q, want %q", fromRegistry.SlugNamespace, SlugNamespace)
	}
}

// TestFacadeExtensionIDAgreesWithConst pins
// facade4communitycentrum.CentreExtensionID (a local copy kept ONLY to avoid
// an import cycle -- see that constant's own doc comment) to this package's
// canonical ExtensionID. If someone edits either without the other, this
// fails.
func TestFacadeExtensionIDAgreesWithConst(t *testing.T) {
	if facade4communitycentrum.CentreExtensionID != ExtensionID {
		t.Errorf("facade4communitycentrum.CentreExtensionID = %q, want it to equal const4communitycentrum.ExtensionID (%q)",
			facade4communitycentrum.CentreExtensionID, ExtensionID)
	}
}

// TestExtension_RegistersNoticeRoutesAndNoReadRoute is the mirror of
// gametable's own TestRegisterRoutes_HasNoVenueSummaryRoute: it asserts the
// registered route table -- methods as well as paths -- exactly, so a route
// silently dropped, silently added, or given the wrong HTTP method (a PATCH
// where the client can only PUT, or a stray GET where REQ:client-read-no-endpoint
// forbids one) fails here rather than at runtime.
func TestExtension_RegistersNoticeRoutesAndNoReadRoute(t *testing.T) {
	ext := Extension()

	var registered []string
	handle := func(method, path string, handler http.HandlerFunc) {
		if handler == nil {
			t.Fatal("registered a nil handler")
		}
		registered = append(registered, method+" "+path)
	}
	ext.Register(extension.NewModuleRegistrationArgs(handle, nil))

	want := map[string]bool{
		"POST /v0/communitycentrum/spaces/:spaceId/notices":                 true,
		"PUT /v0/communitycentrum/spaces/:spaceId/notices/:noticeId":        true,
		"PUT /v0/communitycentrum/spaces/:spaceId/notices/:noticeId/status": true,
	}
	if len(registered) != len(want) {
		t.Fatalf("registered routes = %v, want exactly %d routes", registered, len(want))
	}
	for _, route := range registered {
		if !want[route] {
			t.Errorf("unexpected registered route %q", route)
		}
		if strings.Contains(route, "PATCH") {
			t.Errorf("route %q uses PATCH -- SneatApiService has no patch() method", route)
		}
		if strings.Contains(route, "GET ") {
			t.Errorf("route %q is a GET -- notices have no read endpoint (REQ:client-read-no-endpoint)", route)
		}
	}
}
