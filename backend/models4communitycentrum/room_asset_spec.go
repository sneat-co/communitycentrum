package models4communitycentrum

import (
	"strings"

	"github.com/strongo/validation"
)

// RoomType is the kind of bookable room/space a community centre offers. Rooms
// are persisted as Assetus assets under the "dwelling" category; RoomType maps
// to an Assetus subtype at the host adapter (Main Hall/Sports Hall → warehouse,
// Meeting Room/Classroom → office, Kitchen → utility, Studio → shop). This
// module keeps only the NoticeBoard-facing vocabulary; the mapping is the
// adapter's job.
type RoomType string

const (
	RoomTypeMainHall    RoomType = "main-hall"
	RoomTypeSportsHall  RoomType = "sports-hall"
	RoomTypeMeetingRoom RoomType = "meeting-room"
	RoomTypeClassroom   RoomType = "classroom"
	RoomTypeKitchen     RoomType = "kitchen"
	RoomTypeStudio      RoomType = "studio"
)

// IsValidRoomType reports whether t is one of the known NoticeBoard room types.
func IsValidRoomType(t RoomType) bool {
	switch t {
	case RoomTypeMainHall, RoomTypeSportsHall, RoomTypeMeetingRoom,
		RoomTypeClassroom, RoomTypeKitchen, RoomTypeStudio:
		return true
	default:
		return false
	}
}

// RoomAssetSpec describes one room to register as an Assetus dwelling asset. It
// is the NoticeBoard.cc analog of gametable's TableAssetSpec — a thin,
// extension-owned shape the RoomAssetWriter port persists; it is NOT an Assetus
// DBO.
type RoomAssetSpec struct {
	// ID is the extension-local room id (used to report per-room write errors).
	ID string `json:"id"`
	// AssetID is the Assetus asset id once written (optional on input).
	AssetID  string   `json:"assetId,omitempty"`
	Name     string   `json:"name"`
	RoomType RoomType `json:"roomType"`
	Capacity int      `json:"capacity"`
	Features []string `json:"features,omitempty"`
}

// Validate reports whether the room asset spec is well-formed.
func (s *RoomAssetSpec) Validate() error {
	if strings.TrimSpace(s.ID) == "" {
		return validation.NewErrRequestIsMissingRequiredField("id")
	}
	if strings.TrimSpace(s.Name) == "" {
		return validation.NewErrRequestIsMissingRequiredField("name")
	}
	if !IsValidRoomType(s.RoomType) {
		return validation.NewErrBadRequestFieldValue("roomType", "unsupported room type")
	}
	if s.Capacity < 0 {
		return validation.NewErrBadRequestFieldValue("capacity", "must not be negative")
	}
	return nil
}
