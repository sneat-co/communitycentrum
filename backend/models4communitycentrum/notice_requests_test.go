package models4communitycentrum

import (
	"encoding/json"
	"strings"
	"testing"
	"time"

	"github.com/strongo/validation"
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
	t.Run("valid with an empty Body -- Body may be blank, unlike Title", func(t *testing.T) {
		r := CreateNoticeRequest{Title: "AGM cancelled", Body: ""}
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil for an empty Body", err)
		}
	})
	t.Run("over-cap title is refused as a BAD-REQUEST error, not bad-record", func(t *testing.T) {
		r := CreateNoticeRequest{Title: strings.Repeat("a", MaxNoticeTitleRunes+1), Body: "Body"}
		err := r.Validate()
		if err == nil {
			t.Fatal("Validate() = nil, want an error for an over-cap Title")
		}
		if !validation.IsBadRequestError(err) {
			t.Errorf("Validate() error = %v, want a bad-REQUEST error (httpserver.HandleError maps only that to 400)", err)
		}
	})
	t.Run("over-cap body is refused as a bad-request error", func(t *testing.T) {
		r := CreateNoticeRequest{Title: "Title", Body: strings.Repeat("b", MaxNoticeBodyRunes+1)}
		err := r.Validate()
		if err == nil {
			t.Fatal("Validate() = nil, want an error for an over-cap Body")
		}
		if !validation.IsBadRequestError(err) {
			t.Errorf("Validate() error = %v, want a bad-request error", err)
		}
	})
	t.Run("empty title is refused -- SF-1: a notice must not be creatable blank", func(t *testing.T) {
		r := CreateNoticeRequest{Title: "", Body: "Body"}
		err := r.Validate()
		if err == nil {
			t.Fatal("Validate() = nil, want an error for an empty Title")
		}
		if !validation.IsBadRequestError(err) {
			t.Errorf("Validate() error = %v, want a bad-request error", err)
		}
	})
	t.Run("whitespace-only title is refused", func(t *testing.T) {
		r := CreateNoticeRequest{Title: "   ", Body: "Body"}
		if err := r.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for a whitespace-only Title")
		}
	})
	t.Run("{} (the zero value) is refused -- was previously a valid, permanently blank create", func(t *testing.T) {
		zero := CreateNoticeRequest{}
		if err := zero.Validate(); err == nil {
			t.Error("Validate() = nil for the zero value, want an error (empty Title)")
		}
	})
}

// unmarshalUpdateNoticeRequest is a small helper: UpdateNoticeRequest now
// tracks field presence via a custom UnmarshalJSON, so most of its behaviour
// can only be observed by actually decoding JSON, not by building the struct
// literal (which a normal caller cannot do outside of decoding a request
// body -- see the type's own doc comment).
func unmarshalUpdateNoticeRequest(t *testing.T, jsonBody string) UpdateNoticeRequest {
	t.Helper()
	var r UpdateNoticeRequest
	if err := json.Unmarshal([]byte(jsonBody), &r); err != nil {
		t.Fatalf("failed to unmarshal %s: %v", jsonBody, err)
	}
	return r
}

// TestUpdateNoticeRequest_UnmarshalJSON_PresenceDetection is the direct proof
// of the review round's SF-1 fix: absent, present-null and present-value are
// three different states, and only PinnedUntil treats "null" as a distinct
// legal operation (clear).
func TestUpdateNoticeRequest_UnmarshalJSON_PresenceDetection(t *testing.T) {
	t.Run("{} sets nothing -- the SF-1 regression case", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{}`)
		if r.TitleSet || r.BodySet || r.PinnedUntilSet {
			t.Errorf("UpdateNoticeRequest from {} = %+v, want all *Set flags false", r)
		}
	})
	t.Run("a present title/body sets both, including an intentionally empty body", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"title":"New title","body":""}`)
		if !r.TitleSet || r.Title != "New title" {
			t.Errorf("Title/TitleSet = %q/%v, want \"New title\"/true", r.Title, r.TitleSet)
		}
		if !r.BodySet || r.Body != "" {
			t.Errorf("Body/BodySet = %q/%v, want \"\"/true", r.Body, r.BodySet)
		}
	})
	t.Run("omitting title leaves TitleSet false even when body is present", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"body":"only body"}`)
		if r.TitleSet {
			t.Error("TitleSet = true for a body-only PUT, want false")
		}
		if !r.BodySet || r.Body != "only body" {
			t.Errorf("Body/BodySet = %q/%v, want \"only body\"/true", r.Body, r.BodySet)
		}
	})
	t.Run("an absent pinnedUntil leaves PinnedUntilSet false", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"title":"Title","body":"Body"}`)
		if r.PinnedUntilSet {
			t.Error("PinnedUntilSet = true for an absent pinnedUntil key, want false")
		}
	})
	t.Run("an explicit null pinnedUntil sets PinnedUntilSet true with a nil value -- clear the pin", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"pinnedUntil":null}`)
		if !r.PinnedUntilSet {
			t.Fatal("PinnedUntilSet = false for an explicit null, want true")
		}
		if r.PinnedUntil != nil {
			t.Errorf("PinnedUntil = %v, want nil", r.PinnedUntil)
		}
	})
	t.Run("a present pinnedUntil timestamp sets it", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"pinnedUntil":"2026-09-05T10:00:00Z"}`)
		if !r.PinnedUntilSet {
			t.Fatal("PinnedUntilSet = false for a present timestamp, want true")
		}
		want := time.Date(2026, 9, 5, 10, 0, 0, 0, time.UTC)
		if r.PinnedUntil == nil || !r.PinnedUntil.Equal(want) {
			t.Errorf("PinnedUntil = %v, want %v", r.PinnedUntil, want)
		}
	})
}

// TestUpdateNoticeRequest_UnmarshalJSON_TypeErrors covers UnmarshalJSON's
// three per-field decode-error paths: a wrong-typed value for a present key
// must fail the decode (and therefore the whole request), not be silently
// coerced or dropped.
func TestUpdateNoticeRequest_UnmarshalJSON_TypeErrors(t *testing.T) {
	cases := []struct {
		name string
		json string
	}{
		{"title is not a string", `{"title":123}`},
		{"body is not a string", `{"body":123}`},
		{"pinnedUntil is not a valid RFC3339 timestamp", `{"pinnedUntil":"not-a-date"}`},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var r UpdateNoticeRequest
			if err := json.Unmarshal([]byte(c.json), &r); err == nil {
				t.Errorf("Unmarshal(%s) = nil, want a decode error", c.json)
			}
		})
	}
}

// TestUpdateNoticeRequest_UnmarshalJSON_RejectsMalformedTopLevelJSON covers
// the outer json.Unmarshal(data, &raw) failure path (e.g. a JSON array where
// an object is expected).
func TestUpdateNoticeRequest_UnmarshalJSON_RejectsMalformedTopLevelJSON(t *testing.T) {
	var r UpdateNoticeRequest
	if err := json.Unmarshal([]byte(`[]`), &r); err == nil {
		t.Error("Unmarshal([]) = nil, want a decode error -- the body is not a JSON object")
	}
}

// TestUpdateNoticeRequest_UnmarshalJSON_RejectsTopLevelNull is R-2
// (re-review round, post 160452c): unlike `[]` above, a top-level `null`
// unmarshals CLEANLY into the intermediate map[string]json.RawMessage --
// encoding/json's documented behaviour, no error -- leaving raw nil. Before
// this check, that nil map was indistinguishable from `{}`'s empty-but-non-nil
// map: every *Set flag stayed false and the request was silently accepted as
// a no-op update. `raw == nil` after a successful top-level unmarshal is the
// one signal that separates "the body was literally null" from "the body was
// an object with nothing in it".
func TestUpdateNoticeRequest_UnmarshalJSON_RejectsTopLevelNull(t *testing.T) {
	var r UpdateNoticeRequest
	if err := json.Unmarshal([]byte(`null`), &r); err == nil {
		t.Error("Unmarshal(null) = nil, want a decode error -- a top-level null must not be silently treated as {}")
	}
}

func TestUpdateNoticeRequest_Validate(t *testing.T) {
	t.Run("{} is valid -- an update that touches nothing is not itself an error", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{}`)
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil for a no-op partial update", err)
		}
	})
	t.Run("a present, non-blank title within cap is valid", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"title":"New title"}`)
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil", err)
		}
	})
	t.Run("a present, empty title is refused -- Title may never be blanked", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"title":""}`)
		err := r.Validate()
		if err == nil {
			t.Fatal("Validate() = nil, want an error for an explicit empty Title")
		}
		if !validation.IsBadRequestError(err) {
			t.Errorf("Validate() error = %v, want a bad-request error", err)
		}
	})
	t.Run("a present, whitespace-only title is refused", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"title":"   "}`)
		if err := r.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for a whitespace-only Title")
		}
	})
	t.Run("a present, empty body is valid -- Body may be cleared to blank", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"body":""}`)
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil for an explicit empty Body", err)
		}
	})
	t.Run("an over-cap title is refused as a bad-request error", func(t *testing.T) {
		body, err := json.Marshal(map[string]string{"title": strings.Repeat("a", MaxNoticeTitleRunes+1)})
		if err != nil {
			t.Fatalf("failed to build request json: %v", err)
		}
		r := unmarshalUpdateNoticeRequest(t, string(body))
		verr := r.Validate()
		if verr == nil {
			t.Fatal("Validate() = nil, want an error for an over-cap Title")
		}
		if !validation.IsBadRequestError(verr) {
			t.Errorf("Validate() error = %v, want a bad-request error", verr)
		}
	})
	t.Run("an over-cap body is refused", func(t *testing.T) {
		body, err := json.Marshal(map[string]string{"body": strings.Repeat("b", MaxNoticeBodyRunes+1)})
		if err != nil {
			t.Fatalf("failed to build request json: %v", err)
		}
		r := unmarshalUpdateNoticeRequest(t, string(body))
		if err := r.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for an over-cap Body")
		}
	})
	t.Run("an unset title is never judged, however invalid its zero value would be", func(t *testing.T) {
		r := unmarshalUpdateNoticeRequest(t, `{"body":"Body only"}`)
		if err := r.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil -- Title was never mentioned, so its (empty) zero value must not be judged", err)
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
			if c.wantErr && err != nil && !validation.IsBadRequestError(err) {
				t.Errorf("Validate() error = %v, want a bad-request error", err)
			}
		})
	}
}
