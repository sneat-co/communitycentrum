package const4communitycentrum

import (
	"testing"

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
