package const4communitycentrum

import (
	"testing"

	"github.com/sneat-co/sneat-go-core/coretypes"
)

func TestExtensionConstants(t *testing.T) {
	if ExtensionID != "communitycentrum" {
		t.Errorf("ExtensionID = %q, want %q", ExtensionID, "communitycentrum")
	}
	if SpaceTypeCommunityCentre != "community-center" {
		t.Errorf("SpaceTypeCommunityCentre = %q, want %q", SpaceTypeCommunityCentre, "community-center")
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

// TestSpaceTypeAssignableToCoretypes guards that the space type is a
// coretypes.SpaceType (so it drops straight into a CreateSpaceRequest).
func TestSpaceTypeAssignableToCoretypes(t *testing.T) {
	var st coretypes.SpaceType = SpaceTypeCommunityCentre
	if st == "" {
		t.Error("SpaceTypeCommunityCentre must not be empty")
	}
}
