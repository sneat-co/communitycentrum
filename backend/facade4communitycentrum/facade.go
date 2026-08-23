// Package facade4communitycentrum is the NoticeBoard.cc application facade — the
// only layer that carries logic. It is constructed over injected ports
// (ports4communitycentrum); tests build it with fakes. It mirrors
// facade4gametable: compose existing Sneat extensions through narrow ports, do
// NOT rebuild spaces/calendars/assets/notices here.
package facade4communitycentrum

import (
	"context"
	"fmt"
	"strings"

	"github.com/sneat-co/calendarius/backend/dto4calendarius"
	"github.com/sneat-co/communitycentrum/backend/const4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/ports4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
)

// Facade is the NoticeBoard.cc application facade over injected ports.
type Facade struct {
	spaces     ports4communitycentrum.SpaceCreator
	happenings ports4communitycentrum.HappeningCreator
	rooms      ports4communitycentrum.RoomAssetWriter
	notices    ports4communitycentrum.RegularNoticeReader
	activities ports4communitycentrum.RegularActivityReader
}

// NewFacade constructs a Facade over the given ports. Any port may be nil; the
// method that needs a nil port reports it rather than panicking, so the host can
// wire the extension incrementally.
func NewFacade(
	spaces ports4communitycentrum.SpaceCreator,
	happenings ports4communitycentrum.HappeningCreator,
	rooms ports4communitycentrum.RoomAssetWriter,
	notices ports4communitycentrum.RegularNoticeReader,
	activities ports4communitycentrum.RegularActivityReader,
) Facade {
	return Facade{
		spaces:     spaces,
		happenings: happenings,
		rooms:      rooms,
		notices:    notices,
		activities: activities,
	}
}

// centreSpaceRequestID is the idempotency key sent to spaceus for this centre.
//
// An empty result means "no idempotency key", and CreateSpace then allocates a
// fresh Space id. That is deliberately preferred over a constant key: this
// previously read fmt.Sprintf("cc-space-%s", spec.SpaceID), and SpaceID is
// documented as optional — so whenever it was empty every centre registered by
// the same user shared the request id "cc-space-", and the second one replayed
// the first and failed validateIdempotentSpaceReplay's title check with a
// misleading conflict error.
func centreSpaceRequestID(spec models4communitycentrum.CentreSpaceSpec) string {
	if requestID := strings.TrimSpace(spec.RequestID); requestID != "" {
		return requestID
	}
	if spec.SpaceID != "" {
		return fmt.Sprintf("cc-space-%s", spec.SpaceID)
	}
	return ""
}

// CreateCentreSpace registers a community centre by creating a Sneat Space of
// type const4communitycentrum.SpaceTypeCommunityCentre via the SpaceCreator port.
// This is the thin composition seam: it validates the extension-owned spec and
// delegates space creation to spaceus — it does NOT own a tenant record.
func (f Facade) CreateCentreSpace(
	ctx context.Context,
	actorUserID string,
	spec models4communitycentrum.CentreSpaceSpec,
) (coretypes.SpaceID, error) {
	if err := spec.Validate(); err != nil {
		return "", fmt.Errorf("invalid centre space spec: %w", err)
	}
	if f.spaces == nil {
		return "", fmt.Errorf("SpaceCreator port is not wired")
	}

	req := dto4spaceus.CreateSpaceRequest{
		Type:      const4communitycentrum.SpaceTypeCommunityCentre,
		Title:     spec.Title,
		RequestID: centreSpaceRequestID(spec),
	}

	spaceID, err := f.spaces.CreateSpace(ctx, actorUserID, req)
	if err != nil {
		return "", fmt.Errorf("failed to create centre space via facade4spaceus: %w", err)
	}
	return spaceID, nil
}

// ProvisionRooms registers a centre's rooms as Assetus dwelling assets via the
// RoomAssetWriter port. Mirrors facade4gametable.ProvisionTableAssets: validate
// each spec, then write. A nil port is a no-op (nothing to provision yet).
func (f Facade) ProvisionRooms(
	ctx context.Context,
	spaceID coretypes.SpaceID,
	rooms []models4communitycentrum.RoomAssetSpec,
) error {
	if f.rooms == nil {
		return nil
	}
	for _, room := range rooms {
		if err := room.Validate(); err != nil {
			return fmt.Errorf("invalid room asset %s: %w", room.ID, err)
		}
		if err := f.rooms.WriteRoomAsset(ctx, spaceID, room); err != nil {
			return fmt.Errorf("failed to write room asset %s: %w", room.ID, err)
		}
	}
	return nil
}

// ScheduleHappening puts a centre activity/class on the calendar via the
// HappeningCreator port. The caller supplies a fully-built Calendarius request
// (NoticeBoard does not own recurrence logic — Calendarius does); this method is
// the thin seam that delegates it.
func (f Facade) ScheduleHappening(
	ctx context.Context,
	actorUserID string,
	req dto4calendarius.CreateHappeningRequest,
) (string, error) {
	if f.happenings == nil {
		return "", fmt.Errorf("HappeningCreator port is not wired")
	}
	happeningID, err := f.happenings.CreateHappening(ctx, actorUserID, req)
	if err != nil {
		return "", fmt.Errorf("failed to create happening via facade4calendarius: %w", err)
	}
	return happeningID, nil
}

// ListNotices returns a centre's ToGethered regular notices as thin NoticeViews.
func (f Facade) ListNotices(
	ctx context.Context,
	spaceID coretypes.SpaceID,
) ([]models4communitycentrum.NoticeView, error) {
	if f.notices == nil {
		return nil, fmt.Errorf("RegularNoticeReader port is not wired")
	}
	notices, err := f.notices.ListNotices(ctx, spaceID)
	if err != nil {
		return nil, fmt.Errorf("failed to list notices: %w", err)
	}
	return notices, nil
}

// ListActivities returns a centre's ToGethered regular activities (the weekly
// timetable) as thin ActivityViews.
func (f Facade) ListActivities(
	ctx context.Context,
	spaceID coretypes.SpaceID,
) ([]models4communitycentrum.ActivityView, error) {
	if f.activities == nil {
		return nil, fmt.Errorf("RegularActivityReader port is not wired")
	}
	activities, err := f.activities.ListActivities(ctx, spaceID)
	if err != nil {
		return nil, fmt.Errorf("failed to list activities: %w", err)
	}
	return activities, nil
}
