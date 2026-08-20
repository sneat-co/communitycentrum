package models4communitycentrum

import "testing"

func TestIsValidRoomType(t *testing.T) {
	valid := []RoomType{
		RoomTypeMainHall, RoomTypeSportsHall, RoomTypeMeetingRoom,
		RoomTypeClassroom, RoomTypeKitchen, RoomTypeStudio,
	}
	for _, rt := range valid {
		if !IsValidRoomType(rt) {
			t.Errorf("IsValidRoomType(%q) = false, want true", rt)
		}
	}
	if IsValidRoomType("bathroom") {
		t.Error("IsValidRoomType(\"bathroom\") = true, want false")
	}
	if IsValidRoomType("") {
		t.Error("IsValidRoomType(\"\") = true, want false")
	}
}

func TestRoomAssetSpec_Validate(t *testing.T) {
	tests := []struct {
		name    string
		spec    RoomAssetSpec
		wantErr bool
	}{
		{name: "valid", spec: RoomAssetSpec{ID: "r1", Name: "Main Hall", RoomType: RoomTypeMainHall, Capacity: 200}},
		{name: "valid zero capacity", spec: RoomAssetSpec{ID: "r1", Name: "Studio", RoomType: RoomTypeStudio, Capacity: 0}},
		{name: "missing id", spec: RoomAssetSpec{Name: "Main Hall", RoomType: RoomTypeMainHall}, wantErr: true},
		{name: "missing name", spec: RoomAssetSpec{ID: "r1", RoomType: RoomTypeMainHall}, wantErr: true},
		{name: "invalid room type", spec: RoomAssetSpec{ID: "r1", Name: "X", RoomType: "garden"}, wantErr: true},
		{name: "negative capacity", spec: RoomAssetSpec{ID: "r1", Name: "X", RoomType: RoomTypeKitchen, Capacity: -1}, wantErr: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := tt.spec.Validate()
			if tt.wantErr && err == nil {
				t.Errorf("expected error, got nil")
			}
			if !tt.wantErr && err != nil {
				t.Errorf("unexpected error: %v", err)
			}
		})
	}
}
