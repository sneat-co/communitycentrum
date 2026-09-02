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
	updateNoticeContentAndPin = func(_ facade.ContextWithUser, _ coretypes.SpaceID, _, _, _ string, _ *time.Time) (*models4communitycentrum.NoticeDbo, error) {
		called = true
		return nil, nil
	}
	t.Cleanup(func() { updateNoticeContentAndPin = original })

	req := putJSON(t, updateNoticeURL, models4communitycentrum.UpdateNoticeRequest{Title: "Title", Body: "Body"})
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

// TestNoticeRoutes_MaximalMultibyteBodyIsNotRefusedByContentLength is the
// direct proof of the byte math in maxNoticeRequestBytes's doc comment: a
// maximal legitimate payload -- 4,000 CJK runes of Body plus a 140-rune Title
// -- must fit under the cap, so the VERIFIER never rejects it on content
// length; only Validate()'s rune-counted caps may ever refuse it, and they do
// not at exactly the limit.
func TestNoticeRoutes_MaximalMultibyteBodyIsNotRefusedByContentLength(t *testing.T) {
	request := models4communitycentrum.CreateNoticeRequest{
		Title: strings.Repeat("界", models4communitycentrum.MaxNoticeTitleRunes),
		Body:  strings.Repeat("界", models4communitycentrum.MaxNoticeBodyRunes),
	}
	encoded, err := json.Marshal(request)
	if err != nil {
		t.Fatalf("failed to marshal maximal request: %v", err)
	}
	if int64(len(encoded)) > maxNoticeRequestBytes {
		t.Fatalf("encoded maximal request is %d bytes, exceeds maxNoticeRequestBytes (%d) -- the verifier would wrongly reject it on content length", len(encoded), maxNoticeRequestBytes)
	}
	if err := request.Validate(); err != nil {
		t.Errorf("Validate() = %v, want nil for a maximal-but-in-cap request", err)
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
