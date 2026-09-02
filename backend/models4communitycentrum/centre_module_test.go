package models4communitycentrum

import "testing"

// TestCentreModuleDbo_ValidateAlwaysSucceeds pins down that v1 stores no
// fields in the space-module document -- it exists only to occupy the
// SpaceModuleEntry slot dal4spaceus.RunModuleSpaceWorkerWithUserCtx requires,
// and to be the thing a future per-centre module setting lands in.
func TestCentreModuleDbo_ValidateAlwaysSucceeds(t *testing.T) {
	dbo := new(CentreModuleDbo)
	if err := dbo.Validate(); err != nil {
		t.Errorf("CentreModuleDbo{}.Validate() = %v, want nil", err)
	}
}
