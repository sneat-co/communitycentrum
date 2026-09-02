package models4communitycentrum

import (
	"strings"
	"testing"
	"time"
)

func TestCreateNoticeRequest_Validate(t *testing.T) {
	t.Run("valid at exactly the caps", func(t *testing.T) {
		r := CreateNoticeRequest{
			Title: strings.Repeat("a", MaxNoticeTitleRunes),
			Body:  strings.Repeat("b", MaxNoticeBodyRunes),
		}
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil", err)
		}
	})
	t.Run("over-cap title is refused -- by Validate(), the same caps NoticeDbo enforces", func(t *testing.T) {
		r := CreateNoticeRequest{Title: strings.Repeat("a", MaxNoticeTitleRunes+1), Body: "Body"}
		if err := r.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for an over-cap Title")
		}
	})
	t.Run("over-cap body is refused", func(t *testing.T) {
		r := CreateNoticeRequest{Title: "Title", Body: strings.Repeat("b", MaxNoticeBodyRunes+1)}
		if err := r.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for an over-cap Body")
		}
	})
}

func TestUpdateNoticeRequest_Validate(t *testing.T) {
	t.Run("valid with a pin set", func(t *testing.T) {
		pin := time.Date(2026, 9, 3, 12, 0, 0, 0, time.UTC)
		r := UpdateNoticeRequest{Title: "Title", Body: "Body", PinnedUntil: &pin}
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil", err)
		}
	})
	t.Run("valid with no pin (clear)", func(t *testing.T) {
		r := UpdateNoticeRequest{Title: "Title", Body: "Body", PinnedUntil: nil}
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil", err)
		}
	})
	t.Run("over-cap title is refused", func(t *testing.T) {
		r := UpdateNoticeRequest{Title: strings.Repeat("a", MaxNoticeTitleRunes+1), Body: "Body"}
		if err := r.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for an over-cap Title")
		}
	})
}

func TestUpdateNoticeStatusRequest_Validate(t *testing.T) {
	cases := []struct {
		name    string
		status  NoticeStatus
		wantErr bool
	}{
		{"published", NoticeStatusPublished, false},
		{"archived", NoticeStatusArchived, false},
		{"empty", "", true},
		{"unknown", "deleted", true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			r := UpdateNoticeStatusRequest{Status: c.status}
			err := r.Validate()
			if c.wantErr && err == nil {
				t.Errorf("Validate() = nil, want an error for status %q", c.status)
			}
			if !c.wantErr && err != nil {
				t.Errorf("Validate() = %v, want nil for status %q", err, c.status)
			}
		})
	}
}
