package models4communitycentrum

import "testing"

func TestCentreSpaceSpec_Validate(t *testing.T) {
	tests := []struct {
		name    string
		spec    CentreSpaceSpec
		wantErr bool
	}{
		{name: "valid", spec: CentreSpaceSpec{Title: "Centre", City: "Limerick"}},
		{name: "missing title", spec: CentreSpaceSpec{City: "Limerick"}, wantErr: true},
		{name: "blank title", spec: CentreSpaceSpec{Title: "   ", City: "Limerick"}, wantErr: true},
		{name: "missing city", spec: CentreSpaceSpec{Title: "Centre"}, wantErr: true},
		{name: "blank city", spec: CentreSpaceSpec{Title: "Centre", City: "  "}, wantErr: true},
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
