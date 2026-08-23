package facade4communitycentrum

import (
	"context"
	"errors"
	"fmt"
	"testing"

	"github.com/sneat-co/calendarius/backend/dto4calendarius"
	"github.com/sneat-co/communitycentrum/backend/const4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dto4spaceus"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// fakeRig is an in-memory fake implementing every port
// (ports4communitycentrum.*). It mirrors gametable's InMemoryTestRig — no
// mocking framework, no Firestore emulator. When an *Err field is set the
// matching method returns it, so error branches are covered.
type fakeRig struct {
	Spaces     map[coretypes.SpaceID]dto4spaceus.CreateSpaceRequest
	Happenings map[string]dto4calendarius.CreateHappeningRequest
	Rooms      map[string]models4communitycentrum.RoomAssetSpec
	notices    []models4communitycentrum.NoticeView
	activities []models4communitycentrum.ActivityView

	CreateSpaceErr    error
	CreateHappenErr   error
	WriteRoomErr      error
	ListNoticesErr    error
	ListActivitiesErr error

	happeningSeq int
}

func newFakeRig() *fakeRig {
	return &fakeRig{
		Spaces:     make(map[coretypes.SpaceID]dto4spaceus.CreateSpaceRequest),
		Happenings: make(map[string]dto4calendarius.CreateHappeningRequest),
		Rooms:      make(map[string]models4communitycentrum.RoomAssetSpec),
	}
}

func (r *fakeRig) CreateSpace(_ context.Context, _ string, req dto4spaceus.CreateSpaceRequest) (coretypes.SpaceID, error) {
	if r.CreateSpaceErr != nil {
		return "", r.CreateSpaceErr
	}
	spaceID := coretypes.SpaceID("space-" + req.Title)
	r.Spaces[spaceID] = req
	return spaceID, nil
}

func (r *fakeRig) CreateHappening(_ context.Context, _ string, req dto4calendarius.CreateHappeningRequest) (string, error) {
	if r.CreateHappenErr != nil {
		return "", r.CreateHappenErr
	}
	r.happeningSeq++
	id := fmt.Sprintf("happening-%d", r.happeningSeq)
	r.Happenings[id] = req
	return id, nil
}

func (r *fakeRig) WriteRoomAsset(_ context.Context, _ coretypes.SpaceID, room models4communitycentrum.RoomAssetSpec) error {
	if r.WriteRoomErr != nil {
		return r.WriteRoomErr
	}
	r.Rooms[room.ID] = room
	return nil
}

func (r *fakeRig) ListNotices(_ context.Context, _ coretypes.SpaceID) ([]models4communitycentrum.NoticeView, error) {
	if r.ListNoticesErr != nil {
		return nil, r.ListNoticesErr
	}
	return r.notices, nil
}

func (r *fakeRig) ListActivities(_ context.Context, _ coretypes.SpaceID) ([]models4communitycentrum.ActivityView, error) {
	if r.ListActivitiesErr != nil {
		return nil, r.ListActivitiesErr
	}
	return r.activities, nil
}

// newFacadeWith builds a Facade wired to rig for every port.
func newFacadeWith(rig *fakeRig) Facade {
	return NewFacade(rig, rig, rig, rig, rig)
}

func TestCreateCentreSpace(t *testing.T) {
	ctx := context.Background()

	validSpec := models4communitycentrum.CentreSpaceSpec{
		SpaceID:   "cc-limerick-1",
		Title:     "Limerick Community Centre",
		Slug:      "limerick-cc",
		City:      "Limerick",
		CountryID: "ie",
	}

	t.Run("fails on invalid spec", func(t *testing.T) {
		f := newFacadeWith(newFakeRig())
		_, err := f.CreateCentreSpace(ctx, "usr_1", models4communitycentrum.CentreSpaceSpec{})
		assert.Error(t, err)
	})

	t.Run("fails when SpaceCreator port not wired", func(t *testing.T) {
		f := NewFacade(nil, nil, nil, nil, nil)
		_, err := f.CreateCentreSpace(ctx, "usr_1", validSpec)
		assert.Error(t, err)
	})

	t.Run("propagates SpaceCreator error", func(t *testing.T) {
		rig := newFakeRig()
		rig.CreateSpaceErr = errors.New("boom")
		f := newFacadeWith(rig)
		_, err := f.CreateCentreSpace(ctx, "usr_1", validSpec)
		assert.Error(t, err)
	})

	t.Run("creates community-center space via port", func(t *testing.T) {
		rig := newFakeRig()
		f := newFacadeWith(rig)

		spaceID, err := f.CreateCentreSpace(ctx, "usr_owner_1", validSpec)
		require.NoError(t, err)
		assert.NotEmpty(t, spaceID)

		saved, ok := rig.Spaces[spaceID]
		require.True(t, ok)
		assert.Equal(t, const4communitycentrum.SpaceTypeCommunityCentre, saved.Type)
		assert.Equal(t, coretypes.SpaceType("community-center"), saved.Type)
		assert.Equal(t, "Limerick Community Centre", saved.Title)
		assert.Equal(t, "cc-space-cc-limerick-1", saved.RequestID)
	})

	t.Run("prefers the caller's RequestID as the idempotency key", func(t *testing.T) {
		rig := newFakeRig()
		f := newFacadeWith(rig)

		spec := validSpec
		spec.RequestID = "cc-centre-11111111-2222-3333-4444-555555555555"

		spaceID, err := f.CreateCentreSpace(ctx, "usr_owner_1", spec)
		require.NoError(t, err)

		saved, ok := rig.Spaces[spaceID]
		require.True(t, ok)
		assert.Equal(t, "cc-centre-11111111-2222-3333-4444-555555555555", saved.RequestID)
	})

	t.Run("sends no idempotency key when the spec identifies nothing", func(t *testing.T) {
		// Neither RequestID nor SpaceID is set — and SpaceID is documented as
		// optional. The key must be empty so CreateSpace allocates a fresh
		// Space: a constant key here would make every centre this user
		// registers replay their first one.
		rig := newFakeRig()
		f := newFacadeWith(rig)

		spec := validSpec
		spec.SpaceID = ""

		spaceID, err := f.CreateCentreSpace(ctx, "usr_owner_1", spec)
		require.NoError(t, err)

		saved, ok := rig.Spaces[spaceID]
		require.True(t, ok)
		assert.Empty(t, saved.RequestID)
	})
}

func TestProvisionRooms(t *testing.T) {
	ctx := context.Background()
	rooms := []models4communitycentrum.RoomAssetSpec{
		{ID: "r1", Name: "Main Hall", RoomType: models4communitycentrum.RoomTypeMainHall, Capacity: 200},
		{ID: "r2", Name: "Meeting Room A", RoomType: models4communitycentrum.RoomTypeMeetingRoom, Capacity: 12},
	}

	t.Run("nil port is a no-op", func(t *testing.T) {
		f := NewFacade(nil, nil, nil, nil, nil)
		assert.NoError(t, f.ProvisionRooms(ctx, "space-1", rooms))
	})

	t.Run("writes all valid rooms", func(t *testing.T) {
		rig := newFakeRig()
		f := newFacadeWith(rig)
		require.NoError(t, f.ProvisionRooms(ctx, "space-1", rooms))
		assert.Len(t, rig.Rooms, 2)
		assert.Equal(t, "Main Hall", rig.Rooms["r1"].Name)
	})

	t.Run("fails on invalid room spec", func(t *testing.T) {
		rig := newFakeRig()
		f := newFacadeWith(rig)
		bad := []models4communitycentrum.RoomAssetSpec{{ID: "", Name: "x", RoomType: models4communitycentrum.RoomTypeStudio}}
		assert.Error(t, f.ProvisionRooms(ctx, "space-1", bad))
	})

	t.Run("propagates writer error", func(t *testing.T) {
		rig := newFakeRig()
		rig.WriteRoomErr = errors.New("write failed")
		f := newFacadeWith(rig)
		assert.Error(t, f.ProvisionRooms(ctx, "space-1", rooms))
	})
}

func TestScheduleHappening(t *testing.T) {
	ctx := context.Background()
	req := dto4calendarius.CreateHappeningRequest{
		SpaceRequest: dto4spaceus.SpaceRequest{SpaceID: "space-1"},
	}

	t.Run("fails when port not wired", func(t *testing.T) {
		f := NewFacade(nil, nil, nil, nil, nil)
		_, err := f.ScheduleHappening(ctx, "usr_1", req)
		assert.Error(t, err)
	})

	t.Run("propagates creator error", func(t *testing.T) {
		rig := newFakeRig()
		rig.CreateHappenErr = errors.New("nope")
		f := newFacadeWith(rig)
		_, err := f.ScheduleHappening(ctx, "usr_1", req)
		assert.Error(t, err)
	})

	t.Run("delegates to HappeningCreator", func(t *testing.T) {
		rig := newFakeRig()
		f := newFacadeWith(rig)
		id, err := f.ScheduleHappening(ctx, "usr_1", req)
		require.NoError(t, err)
		assert.NotEmpty(t, id)
		_, ok := rig.Happenings[id]
		assert.True(t, ok)
	})
}

func TestListNotices(t *testing.T) {
	ctx := context.Background()

	t.Run("fails when port not wired", func(t *testing.T) {
		f := NewFacade(nil, nil, nil, nil, nil)
		_, err := f.ListNotices(ctx, "space-1")
		assert.Error(t, err)
	})

	t.Run("propagates reader error", func(t *testing.T) {
		rig := newFakeRig()
		rig.ListNoticesErr = errors.New("read failed")
		f := newFacadeWith(rig)
		_, err := f.ListNotices(ctx, "space-1")
		assert.Error(t, err)
	})

	t.Run("returns notices", func(t *testing.T) {
		rig := newFakeRig()
		rig.notices = []models4communitycentrum.NoticeView{{HappeningID: "h1", Date: "2026-09-01", Title: "Hall closed"}}
		f := newFacadeWith(rig)
		got, err := f.ListNotices(ctx, "space-1")
		require.NoError(t, err)
		require.Len(t, got, 1)
		assert.Equal(t, "Hall closed", got[0].Title)
	})
}

func TestListActivities(t *testing.T) {
	ctx := context.Background()

	t.Run("fails when port not wired", func(t *testing.T) {
		f := NewFacade(nil, nil, nil, nil, nil)
		_, err := f.ListActivities(ctx, "space-1")
		assert.Error(t, err)
	})

	t.Run("propagates reader error", func(t *testing.T) {
		rig := newFakeRig()
		rig.ListActivitiesErr = errors.New("read failed")
		f := newFacadeWith(rig)
		_, err := f.ListActivities(ctx, "space-1")
		assert.Error(t, err)
	})

	t.Run("returns activities", func(t *testing.T) {
		rig := newFakeRig()
		rig.activities = []models4communitycentrum.ActivityView{{HappeningID: "h1", Title: "Yoga", Active: true, MembersCount: 8}}
		f := newFacadeWith(rig)
		got, err := f.ListActivities(ctx, "space-1")
		require.NoError(t, err)
		require.Len(t, got, 1)
		assert.Equal(t, "Yoga", got[0].Title)
	})
}
