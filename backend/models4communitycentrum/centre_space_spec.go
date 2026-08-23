package models4communitycentrum

import (
	"strings"

	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/strongo/validation"
)

// CentreSpaceSpec is the input specification for registering a community centre
// as a Sneat Space (space type const4communitycentrum.SpaceTypeCommunityCentre).
// It is the NoticeBoard.cc analog of gametable's VenueSpaceSpec — a thin,
// extension-owned shape, NOT a parallel tenant record. The facade turns it into a
// spaceus CreateSpaceRequest via the SpaceCreator port.
type CentreSpaceSpec struct {
	// SpaceID is optional on input (the platform allocates the real id); when set
	// it seeds a deterministic request id for idempotency.
	SpaceID coretypes.SpaceID `json:"spaceId,omitempty"`
	// RequestID makes one registration attempt idempotent. The registering
	// client mints it when the operator opens the form and resends the same
	// value on every retry, so a resubmit replays the original request instead
	// of registering a second centre. Optional: an empty RequestID means "not
	// idempotent" and each call allocates a new Space.
	RequestID string `json:"requestId,omitempty"`
	Title     string `json:"title"`
	Slug      string `json:"slug,omitempty"`
	City      string `json:"city"`
	CountryID string `json:"countryId"`
}

// Validate reports whether the centre space spec has the fields required to
// register a centre. Title and City are the minimum a public listing needs.
func (s *CentreSpaceSpec) Validate() error {
	if strings.TrimSpace(s.Title) == "" {
		return validation.NewErrRequestIsMissingRequiredField("title")
	}
	if strings.TrimSpace(s.City) == "" {
		return validation.NewErrRequestIsMissingRequiredField("city")
	}
	return nil
}
