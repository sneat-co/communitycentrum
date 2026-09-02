package api4communitycentrum

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/sneatauth"
)

const (
	createNoticeURL       = "/v0/communitycentrum/spaces/centre_limerick/notices"
	updateNoticeURL       = "/v0/communitycentrum/spaces/centre_limerick/notices/notice_1"
	updateNoticeStatusURL = "/v0/communitycentrum/spaces/centre_limerick/notices/notice_1/status"
)

// asAnonymous stubs apicore.GetAuthTokenFromHttpRequest to answer "no token" --
// the only way to observe what an unauthenticated caller gets, since
// apicore.VerifyRequest PANICS if this seam is nil. Mirrors
// gametable/backend/gametableext/telegram_bot_routes_test.go's asAnonymous.
func asAnonymous(t *testing.T) {
	t.Helper()
	original := apicore.GetAuthTokenFromHttpRequest
	t.Cleanup(func() { apicore.GetAuthTokenFromHttpRequest = original })
	apicore.GetAuthTokenFromHttpRequest = func(_ *http.Request, _ bool) (*sneatauth.Token, error) {
		return nil, nil
	}
}

func postJSON(t *testing.T, url string, body any) *http.Request {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("failed to marshal request body: %v", err)
	}
	r := httptest.NewRequest(http.MethodPost, url, bytes.NewReader(raw))
	r.ContentLength = int64(len(raw))
	r.Header.Set("Content-Type", "application/json")
	return r
}

func putJSON(t *testing.T, url string, body any) *http.Request {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("failed to marshal request body: %v", err)
	}
	r := httptest.NewRequest(http.MethodPut, url, bytes.NewReader(raw))
	r.ContentLength = int64(len(raw))
	r.Header.Set("Content-Type", "application/json")
	return r
}

// TestHandleCreateNotice_AnonymousRequestIsRefusedWithNoFacadeCall proves the
// verifier stops an anonymous caller BEFORE dal4spaceus's membership compare
// is ever reached: dal4spaceus only refuses a NON-empty, mismatched user id,
// so verify.AuthenticationRequired(true) is load-bearing here, not
// decoration. The createNotice seam is spied on rather than mocked out of the
// production path -- it IS the production call, just observable in the test.
func TestHandleCreateNotice_AnonymousRequestIsRefusedWithNoFacadeCall(t *testing.T) {
	asAnonymous(t)

	var called bool
	original := createNotice
	createNotice = func(_ facade.ContextWithUser, _ coretypes.SpaceID, _, _ string) (string, *models4communitycentrum.NoticeDbo, error) {
		called = true
		return "", nil, nil
	}
	t.Cleanup(func() { createNotice = original })

	req := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: "Body"})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("status = %d, want %d", w.Code, http.StatusUnauthorized)
	}
	if called {
		t.Error("createNotice was called for an anonymous request -- it must never be reached before authentication")
	}
}

func TestHandleUpdateNoticeContentAndPin_AnonymousRequestIsRefusedWithNoFacadeCall(t *testing.T) {
	asAnonymous(t)

	var called bool
	original := updateNoticeContentAndPin
	updateNoticeContentAndPin = func(_ facade.ContextWithUser, _ coretypes.SpaceID, _ string, _ string, _ bool, _ string, _ bool, _ *time.Time, _ bool) (*models4communitycentrum.NoticeDbo, error) {
		called = true
		return nil, nil
	}
	t.Cleanup(func() { updateNoticeContentAndPin = original })

	// UpdateNoticeRequest has no MarshalJSON (production never sends one,
	// only receives), so the body is built as the wire shape directly rather
	// than marshaling a struct literal of Title/TitleSet/Body/BodySet/....
	req := putJSON(t, updateNoticeURL, map[string]any{"title": "Title", "body": "Body"})
	w := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("status = %d, want %d", w.Code, http.StatusUnauthorized)
	}
	if called {
		t.Error("updateNoticeContentAndPin was called for an anonymous request")
	}
}

func TestHandleSetNoticeStatus_AnonymousRequestIsRefusedWithNoFacadeCall(t *testing.T) {
	asAnonymous(t)

	var called bool
	original := setNoticeStatus
	setNoticeStatus = func(_ facade.ContextWithUser, _ coretypes.SpaceID, _ string, _ models4communitycentrum.NoticeStatus) (*models4communitycentrum.NoticeDbo, error) {
		called = true
		return nil, nil
	}
	t.Cleanup(func() { setNoticeStatus = original })

	req := putJSON(t, updateNoticeStatusURL, models4communitycentrum.UpdateNoticeStatusRequest{Status: models4communitycentrum.NoticeStatusArchived})
	w := httptest.NewRecorder()
	handleSetNoticeStatus(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("status = %d, want %d", w.Code, http.StatusUnauthorized)
	}
	if called {
		t.Error("setNoticeStatus was called for an anonymous request")
	}
}

func TestNoticeWriteOptions(t *testing.T) {
	if !noticeWriteOptions.AuthenticationRequired() {
		t.Error("noticeWriteOptions must require authentication -- dal4spaceus lets an empty user id past its own membership check")
	}
	if got := noticeWriteOptions.MinimumContentLength(); got != verify.MinJSONRequestSize {
		t.Errorf("MinimumContentLength() = %d, want %d", got, verify.MinJSONRequestSize)
	}
	if got := noticeWriteOptions.MaximumContentLength(); got != maxNoticeRequestBytes {
		t.Errorf("MaximumContentLength() = %d, want maxNoticeRequestBytes (%d)", got, maxNoticeRequestBytes)
	}
}

// TestMaxNoticeRequestBytes_IsAtLeast32KB pins the plan's explicit floor.
func TestMaxNoticeRequestBytes_IsAtLeast32KB(t *testing.T) {
	if maxNoticeRequestBytes < 32*1024 {
		t.Errorf("maxNoticeRequestBytes = %d, want at least 32KB (spec/plans/notices-v1.md Task 5)", maxNoticeRequestBytes)
	}
}

// TestNoticeRoutes_RuneBoundariesAreJudgedByValidateNotContentLength is the
// review round's fix for SF-3: the FIRST version of this test (PR #42)
// marshaled a maximal payload, compared its byte length against the
// constant by arithmetic, and called request.Validate() -- it never touched
// apicore.VerifyRequest, so it never actually proved "passes the verifier".
// This version drives the REAL verifier (asMember + apicore.VerifyRequest,
// the same function noticeWriteOptions gates every route with) at the exact
// rune boundaries -- 140/141 Title runes, 4000/4001 Body runes, real CJK
// content -- and separately asserts what only Validate() should be doing:
// judging the 141st/4001st rune, never the verifier.
func TestNoticeRoutes_RuneBoundariesAreJudgedByValidateNotContentLength(t *testing.T) {
	asMember(t, memberRouteMember)

	cases := []struct {
		name        string
		title, body string
		wantValid   bool
	}{
		{
			name:      "140 title / 4000 body runes -- exactly at both caps",
			title:     strings.Repeat("界", models4communitycentrum.MaxNoticeTitleRunes),
			body:      strings.Repeat("界", models4communitycentrum.MaxNoticeBodyRunes),
			wantValid: true,
		},
		{
			name:      "141 title runes -- one over the Title cap",
			title:     strings.Repeat("界", models4communitycentrum.MaxNoticeTitleRunes+1),
			body:      strings.Repeat("界", models4communitycentrum.MaxNoticeBodyRunes),
			wantValid: false,
		},
		{
			name:      "4001 body runes -- one over the Body cap",
			title:     strings.Repeat("界", models4communitycentrum.MaxNoticeTitleRunes),
			body:      strings.Repeat("界", models4communitycentrum.MaxNoticeBodyRunes+1),
			wantValid: false,
		},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			request := models4communitycentrum.CreateNoticeRequest{Title: c.title, Body: c.body}
			raw, err := json.Marshal(request)
			if err != nil {
				t.Fatalf("failed to marshal request: %v", err)
			}

			r := httptest.NewRequest(http.MethodPost, createNoticeURL, bytes.NewReader(raw))
			r.ContentLength = int64(len(raw))
			w := httptest.NewRecorder()
			if _, verifyErr := apicore.VerifyRequest(w, r, noticeWriteOptions); verifyErr != nil {
				t.Errorf("apicore.VerifyRequest() = %v, want nil -- the verifier must accept this content length regardless of rune count (%d bytes, cap %d)", verifyErr, len(raw), maxNoticeRequestBytes)
			}

			validErr := request.Validate()
			if valid := validErr == nil; valid != c.wantValid {
				t.Errorf("Validate() = %v, want accepted=%v", validErr, c.wantValid)
			}
		})
	}
}

// TestNoticeRoutes_ContentLengthBoundary pins maxNoticeRequestBytes, the
// verifier and the constant together by driving apicore.VerifyRequest at the
// exact byte boundary (review round, SF-3), rather than leaving the
// relationship to be inferred by arithmetic. The 400 (not 413) is fleet
// behaviour (apicore's own content-length check), not this package's choice.
func TestNoticeRoutes_ContentLengthBoundary(t *testing.T) {
	asMember(t, memberRouteMember)

	cases := []struct {
		name          string
		contentLength int64
		wantAccepted  bool
	}{
		{"exactly maxNoticeRequestBytes passes", maxNoticeRequestBytes, true},
		{"one byte over maxNoticeRequestBytes is refused", maxNoticeRequestBytes + 1, false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			body := bytes.Repeat([]byte("x"), int(c.contentLength))
			r := httptest.NewRequest(http.MethodPost, createNoticeURL, bytes.NewReader(body))
			r.ContentLength = c.contentLength
			w := httptest.NewRecorder()
			_, err := apicore.VerifyRequest(w, r, noticeWriteOptions)
			if accepted := err == nil; accepted != c.wantAccepted {
				t.Errorf("VerifyRequest() err = %v, want accepted=%v (contentLength=%d)", err, c.wantAccepted, c.contentLength)
			}
		})
	}
}

func TestExtractSpaceIDFromPath(t *testing.T) {
	cases := []struct {
		path    string
		want    coretypes.SpaceID
		wantErr bool
	}{
		{"/v0/communitycentrum/spaces/centre_limerick/notices", "centre_limerick", false},
		{"/v0/communitycentrum/spaces/centre_limerick/notices/notice_1", "centre_limerick", false},
		{"/v0/communitycentrum/spaces/centre_limerick/notices/notice_1/status", "centre_limerick", false},
		{"/v0/communitycentrum/notices", "", true},
		{"/v0/communitycentrum/spaces/", "", true},
	}
	for _, c := range cases {
		t.Run(c.path, func(t *testing.T) {
			got, err := extractSpaceIDFromPath(c.path)
			if c.wantErr {
				if err == nil {
					t.Errorf("extractSpaceIDFromPath(%q) = %q, nil, want an error", c.path, got)
				}
				return
			}
			if err != nil {
				t.Fatalf("extractSpaceIDFromPath(%q) = %v, want nil", c.path, err)
			}
			if got != c.want {
				t.Errorf("extractSpaceIDFromPath(%q) = %q, want %q", c.path, got, c.want)
			}
		})
	}
}

func TestExtractNoticeIDFromPath(t *testing.T) {
	cases := []struct {
		path    string
		want    string
		wantErr bool
	}{
		{"/v0/communitycentrum/spaces/centre_limerick/notices/notice_1", "notice_1", false},
		{"/v0/communitycentrum/spaces/centre_limerick/notices/notice_1/status", "notice_1", false},
		{"/v0/communitycentrum/spaces/centre_limerick/notices", "", true},
	}
	for _, c := range cases {
		t.Run(c.path, func(t *testing.T) {
			got, err := extractNoticeIDFromPath(c.path)
			if c.wantErr {
				if err == nil {
					t.Errorf("extractNoticeIDFromPath(%q) = %q, nil, want an error", c.path, got)
				}
				return
			}
			if err != nil {
				t.Fatalf("extractNoticeIDFromPath(%q) = %v, want nil", c.path, err)
			}
			if got != c.want {
				t.Errorf("extractNoticeIDFromPath(%q) = %q, want %q", c.path, got, c.want)
			}
		})
	}
}
