// Package ports4communitycentrum declares the narrow interfaces the host
// (sneat-go) wires to concrete implementations for the NoticeBoard.cc extension.
// It mirrors gametable's ports4gametable: the extension defines the ports; the
// host composition root supplies adapters (e.g. spaceus/calendarius/assetus
// facades, a ToGethered reader). This package deliberately imports only the
// allowed shared modules (sneat-core-modules, sneat-go-core, calendarius/backend)
// plus this extension's own models — never another extension's DAL/DBOs.
package ports4communitycentrum

import (
	"context"

	"github.com/sneat-co/calendarius/backend/dto4calendarius"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
)

// SpaceCreator creates a Sneat Space. Concrete implementations delegate to
// facade4spaceus.CreateSpace. NoticeBoard uses it to register a community centre
// as a space of type const4communitycentrum.SpaceTypeCommunityCentre.
type SpaceCreator interface {
	CreateSpace(ctx context.Context, actorUserID string, req dto4spaceus.CreateSpaceRequest) (spaceID coretypes.SpaceID, err error)
}

// HappeningCreator creates a Calendarius Happening. Concrete implementations
// delegate to facade4calendarius.CreateHappening. NoticeBoard uses it to put a
// centre's activities/classes on the calendar.
type HappeningCreator interface {
	CreateHappening(ctx context.Context, actorUserID string, req dto4calendarius.CreateHappeningRequest) (happeningID string, err error)
}

// RoomAssetWriter persists a centre room as an Assetus dwelling asset. The
// adapter maps models4communitycentrum.RoomType to the Assetus subtype.
type RoomAssetWriter interface {
	WriteRoomAsset(ctx context.Context, spaceID coretypes.SpaceID, room models4communitycentrum.RoomAssetSpec) error
}

// RegularNoticeReader reads a centre's ToGethered regular notices as thin
// NoticeViews. The adapter reads models4togd.regularNotices; this port keeps
// NoticeBoard free of any dependency on togethered/backend's DAL.
type RegularNoticeReader interface {
	ListNotices(ctx context.Context, spaceID coretypes.SpaceID) ([]models4communitycentrum.NoticeView, error)
}

// RegularActivityReader reads a centre's ToGethered regular activities as thin
// ActivityViews (the weekly timetable). The adapter reads
// models4togd.regularActivities; NoticeBoard never imports ToGethered's DAL.
type RegularActivityReader interface {
	ListActivities(ctx context.Context, spaceID coretypes.SpaceID) ([]models4communitycentrum.ActivityView, error)
}
