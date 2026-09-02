package models4communitycentrum

// CentreModuleDbo is the payload of the single
// spaces/{spaceID}/ext/communitycentrum module document -- one per Space,
// mirroring VenueFloorPlanDbo's ROLE in gametable, not its contents. v1
// stores nothing in it: it exists to occupy the SpaceModuleEntry slot
// dal4spaceus.RunModuleSpaceWorkerWithUserCtx requires (see
// facade4communitycentrum.RequireCentreMember), and to be the thing a future
// per-centre module setting lands in. Dual-tagged like every other DBO in
// this package if a field is ever added.
type CentreModuleDbo struct{}

// Validate always succeeds: v1 has no fields to validate.
func (v *CentreModuleDbo) Validate() error { return nil }
