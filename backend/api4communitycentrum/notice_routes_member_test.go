package api4communitycentrum

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/dal-go/dalgo/dal"
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/facade4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-core-modules/spaceus/dbo4spaceus"
	"github.com/sneat-co/sneat-ext-contracts/contactus/contactusmodels/briefs4contactus"
	"github.com/sneat-co/sneat-ext-contracts/contactus/contactusmodels/const4contactus"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/sneat-co/sneat-go-core/models/dbmodels"
	"github.com/sneat-co/sneat-go-core/sneatauth"
	"github.com/sneat-co/sneat-go-core/sneatcoretesting"
)

// These tests exercise the REAL facade4communitycentrum/dal4communitycentrum
// stack (no facade seam override) against a real in-memory space, unlike the
// anonymous-caller tests above. What IS stubbed is the HTTP-level verifier --
// apicore.VerifyRequestAndCreateUserContext/VerifyAuthenticatedRequestAndDecodeBody
// -- because it needs a real Firebase token and is tested at the platform
// level already; this mirrors
// gametable/backend/gametableext/floor_plan_routes_test.go's stubVerification.

const (
	memberRouteSpaceID = coretypes.SpaceID("centre_limerick")
	memberRouteMember  = "user-staff-1"
	memberRouteOutside = "user-not-a-member"

	// memberRouteStaffCandidate is the id used wherever a test needs to
	// grant a caller a role via a contactus ContactBrief
	// (grantMemberRouteStaffRole below). It MUST be alphanumeric/underscore
	// only: briefs4contactus.ContactBrief.Validate() rejects a hyphenated
	// UserID, unlike the plain space-membership ids above.
	memberRouteStaffCandidate = "userStaffCandidate"
)

// stubVerification replaces apicore's verifiers for the duration of one test
// so a handler can be driven with a pre-built facade.ContextWithUser instead
// of a real Firebase token.
//
// DO NOT use this to assert an HTTP status code that is supposed to come
// from apicore.DecodeRequestBody's real request.Validate() -> 400/500
// mapping (httpserver.HandleError, errors_handling.go:48-55): this stub's
// own decode function writes ITS OWN hard-coded 400 on a failed Validate(),
// so a test built on it cannot fail for the reason it names -- this is
// exactly the mistake the review round found (MB-1/SF-2) in the original
// TestHandleCreateNotice_OverCapTitleIsBadRequest, which used this helper
// and could never have caught the real bug (a real over-cap Title 500'd,
// not 400'd). Use asMember below for anything that needs the real decode
// path; stubVerification remains fine for tests that only need a
// pre-authenticated caller and a request already known to decode/validate
// successfully (member-success, non-member-403, not-found, path-parsing,
// atomicity).
func stubVerification(t *testing.T, ctx facade.ContextWithUser) {
	t.Helper()
	originalVerify := apicore.VerifyRequestAndCreateUserContext
	originalDecode := apicore.VerifyAuthenticatedRequestAndDecodeBody
	t.Cleanup(func() {
		apicore.VerifyRequestAndCreateUserContext = originalVerify
		apicore.VerifyAuthenticatedRequestAndDecodeBody = originalDecode
	})
	apicore.VerifyRequestAndCreateUserContext = func(
		_ http.ResponseWriter, _ *http.Request, _ verify.RequestOptions,
	) (facade.ContextWithUser, error) {
		return ctx, nil
	}
	apicore.VerifyAuthenticatedRequestAndDecodeBody = func(
		w http.ResponseWriter, r *http.Request, _ verify.RequestOptions, request facade.Request,
	) (facade.ContextWithUser, error) {
		if err := json.NewDecoder(r.Body).Decode(request); err != nil {
			w.WriteHeader(http.StatusBadRequest)
			return nil, err
		}
		if err := request.Validate(); err != nil {
			// Mirrors apicore.DecodeRequestBody: on a failed Validate() the
			// real decoder has already written the response before
			// returning an error, which is what the handlers rely on when
			// they see err != nil and return without writing anything
			// themselves.
			w.WriteHeader(http.StatusBadRequest)
			return nil, err
		}
		return ctx, nil
	}
}

// newMemberRouteSpace puts a real `company` Space with communitycentrum
// enabled into an in-memory database, with the given members.
func newMemberRouteSpace(t *testing.T, memberIDs ...string) context.Context {
	t.Helper()
	ctx, db := sneatcoretesting.SetupMemoryDB(t)

	space := dbo4spaceus.NewSpaceEntry(memberRouteSpaceID)
	space.Data.Type = coretypes.SpaceTypeCompany
	space.Data.Title = "The Village Hall"
	space.Data.Status = dbmodels.StatusActive
	space.Data.UserIDs = memberIDs
	space.Data.Modules = []string{facade4communitycentrum.CentreExtensionID}
	createdAt := time.Date(2026, 9, 1, 12, 0, 0, 0, time.UTC)
	space.Data.CreatedAt = createdAt
	space.Data.CreatedBy = memberIDs[0]
	space.Data.IncreaseVersion(createdAt, memberIDs[0])

	if err := space.Data.Validate(); err != nil {
		t.Fatalf("test space is invalid: %v", err)
	}
	if err := db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Insert(ctx, space.Record)
	}); err != nil {
		t.Fatalf("failed to seed test space: %v", err)
	}
	return ctx
}

func memberCtx(ctx context.Context, userID string) facade.ContextWithUser {
	return facade.NewContextWithUserID(ctx, userID)
}

// contactusSpaceBriefFixture is a route-test-local duplicate of
// facade4communitycentrum's unexported contactusSpaceBrief (centre_access.go)
// -- necessarily local, since that type is unexported and this test lives in
// a different package. Composed ONLY from sneat-ext-contracts' shared
// contactus contract types (briefs4contactus), never from contactus's own
// backend packages, exactly like the production type it mirrors. See that
// type's doc comment for why this is the LIVE record RequireCentreMember
// reads (MBB-1 fix, re-check round 2026-09-02), not a dbo4userus mirror.
type contactusSpaceBriefFixture struct {
	briefs4contactus.WithSingleSpaceContactsWithoutContactIDs[*briefs4contactus.ContactBrief]
}

// grantMemberRouteStaffRole seeds the centre Space's own contactus module
// document (spaces/{memberRouteSpaceID}/ext/contactus) with a contact brief
// for userID carrying roles -- mirroring facade4communitycentrum's own
// centre_access_test.go grantSpaceRoles() -- so a route-level test can drive
// the founder's 2026-09-02 author-or-staff policy end to end through the
// real HTTP handlers, not only at the facade layer.
func grantMemberRouteStaffRole(t *testing.T, ctx context.Context, userID string, roles ...string) {
	t.Helper()
	db, err := facade.GetSneatDB(ctx)
	if err != nil {
		t.Fatalf("failed to resolve the test DB from ctx: %v", err)
	}
	brief := &briefs4contactus.ContactBrief{
		Type:  briefs4contactus.ContactTypePerson,
		Title: "Test " + userID,
	}
	brief.UserID = userID
	brief.Roles = roles

	module := new(contactusSpaceBriefFixture)
	module.Contacts = map[string]*briefs4contactus.ContactBrief{
		"contact-" + userID: brief,
	}
	rec := dalrecord.NewRecordWithData(
		coretypes.NewSpaceModuleKey(memberRouteSpaceID, const4contactus.ExtensionID),
		module,
	)
	if err := db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		return tx.Insert(ctx, rec)
	}); err != nil {
		t.Fatalf("failed to seed contactus contact brief roles for %s: %v", userID, err)
	}
}

// asMember stubs ONLY apicore.GetAuthTokenFromHttpRequest -- the one
// boundary that genuinely needs a real Firebase token in production, exactly
// the seam asAnonymous (notice_routes_test.go) already uses for the
// unauthenticated case. Everything else runs UNSTUBBED: the real
// apicore.VerifyRequest, the real apicore.DecodeRequestBody, and on a failed
// request.Validate() the real httpserver.HandleError status mapping. This is
// what makes MB-1 (an over-cap Title/Body or a bad status returning 500
// instead of 400) provable at all -- stubVerification below replaces the
// decoder itself, so tests built on it can never observe this class of bug.
func asMember(t *testing.T, userID string) {
	t.Helper()
	original := apicore.GetAuthTokenFromHttpRequest
	t.Cleanup(func() { apicore.GetAuthTokenFromHttpRequest = original })
	apicore.GetAuthTokenFromHttpRequest = func(_ *http.Request, _ bool) (*sneatauth.Token, error) {
		return &sneatauth.Token{UID: userID}, nil
	}
}

// realRequest builds an httptest.Request carrying ctx (the in-memory DB
// installed via sneatcoretesting.SetupMemoryDB) as its OWN context, exactly
// as production wiring expects: apicore.VerifyRequest's real ctx starts from
// r.Context(), and facade.GetSneatDB(ctx) -- which RequireCentreMember needs
// -- can only find the DB if it is on that chain.
func realRequest(t *testing.T, ctx context.Context, method, url string, body any) *http.Request {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("failed to marshal request body: %v", err)
	}
	r := httptest.NewRequest(method, url, bytes.NewReader(raw))
	r.ContentLength = int64(len(raw))
	r.Header.Set("Content-Type", "application/json")
	return r.WithContext(ctx)
}

func TestHandleCreateNotice_MemberSucceeds(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Hall closed Friday", Body: "The hall is closed Friday."})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200, body: %s", w.Code, w.Body.String())
	}
	var got noticeResponse
	if err := json.NewDecoder(w.Body).Decode(&got); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if got.ID == "" {
		t.Error("response carries an empty id")
	}
	if got.NoticeDbo == nil || got.Title != "Hall closed Friday" {
		t.Errorf("response body = %+v, want the created notice", got)
	}
	if got.AuthorID != memberRouteMember {
		t.Errorf("AuthorID = %q, want the caller %q", got.AuthorID, memberRouteMember)
	}
}

func TestHandleCreateNotice_NonMemberIsForbidden(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteOutside))

	req := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: "Body"})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusForbidden {
		t.Errorf("status = %d, want 403, body: %s", w.Code, w.Body.String())
	}
}

// TestHandleUpdateNoticeContentAndPin_NonAuthorPlainMemberIsForbidden drives
// the founder's 2026-09-02 author-or-staff policy through the REAL route,
// exercising returnNoticeError's facade.ErrForbidden branch specifically --
// distinct from TestHandleCreateNotice_NonMemberIsForbidden above, whose 403
// comes from facade.ErrUnauthorized (not a member at all). Here
// memberRouteOutside IS a member of the centre, and IS a member of the
// notice's own space at http level, just neither the notice's author nor
// centre staff.
func TestHandleUpdateNoticeContentAndPin_NonAuthorPlainMemberIsForbidden(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember, memberRouteOutside)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	createReq := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Original", Body: "Original body."})
	createW := httptest.NewRecorder()
	handleCreateNotice(createW, createReq)
	var created noticeResponse
	if err := json.NewDecoder(createW.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode create response: %v", err)
	}

	stubVerification(t, memberCtx(ctx, memberRouteOutside))
	updateURL := "/v0/communitycentrum/spaces/centre_limerick/notices/" + created.ID
	updateReq := putJSON(t, updateURL, map[string]any{"title": "Hijacked", "body": "Hijacked body."})
	updateW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(updateW, updateReq)

	if updateW.Code != http.StatusForbidden {
		t.Fatalf("status = %d, want 403, body: %s", updateW.Code, updateW.Body.String())
	}
	var body struct {
		Error struct {
			Code    string `json:"code"`
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.NewDecoder(updateW.Body).Decode(&body); err != nil {
		t.Fatalf("failed to decode error response: %v", err)
	}
	if body.Error.Code != "forbidden" {
		t.Errorf("error code = %q, want \"forbidden\"", body.Error.Code)
	}
	if body.Error.Message != "only the notice's author or centre staff may make this change" {
		t.Errorf("error message = %q, want the author-or-staff message (not the membership one)", body.Error.Message)
	}
}

// TestHandleUpdateNoticeContentAndPin_StaffMayEditAnothersNotice is the
// success half: a caller holding a staff role (facade4invitus.
// AuthorityConferringSpaceMemberRoles) may edit a notice authored by someone
// else, through the same real route.
func TestHandleUpdateNoticeContentAndPin_StaffMayEditAnothersNotice(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember, memberRouteStaffCandidate)
	grantMemberRouteStaffRole(t, ctx, memberRouteStaffCandidate, "admin")
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	createReq := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Original", Body: "Original body."})
	createW := httptest.NewRecorder()
	handleCreateNotice(createW, createReq)
	var created noticeResponse
	if err := json.NewDecoder(createW.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode create response: %v", err)
	}

	stubVerification(t, memberCtx(ctx, memberRouteStaffCandidate))
	updateURL := "/v0/communitycentrum/spaces/centre_limerick/notices/" + created.ID
	updateReq := putJSON(t, updateURL, map[string]any{"title": "Staff edit", "body": "Staff edit body."})
	updateW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(updateW, updateReq)

	if updateW.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200, body: %s", updateW.Code, updateW.Body.String())
	}
	var updated noticeResponse
	if err := json.NewDecoder(updateW.Body).Decode(&updated); err != nil {
		t.Fatalf("failed to decode update response: %v", err)
	}
	if updated.Title != "Staff edit" {
		t.Errorf("Title = %q, want the staff edit to apply", updated.Title)
	}
}

// TestHandleCreateNotice_OverCapTitleIsBadRequest_RealDecodePath is the
// direct fix for MB-1 (review round): the FIRST version of this test used
// stubVerification, whose own decode function wrote a hard-coded 400 on a
// failed Validate() -- so it could not fail for the reason its name claimed.
// Measured in production terms, the real bug was an over-cap Title raising a
// 500 (plus a monitoring.CaptureError) via apicore.DecodeRequestBody ->
// httpserver.HandleError, because the request DTO delegated straight to
// NoticeDbo.Validate()'s bad-RECORD error, which
// validation.IsBadRequestError does not match. This test drives the REAL
// pipeline (see asMember) so it would have failed against the original code
// and passes only because notice_requests.go's DTOs now raise their own
// bad-REQUEST error.
func TestHandleCreateNotice_OverCapTitleIsBadRequest_RealDecodePath(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	asMember(t, memberRouteMember)

	overCap := strings.Repeat("x", models4communitycentrum.MaxNoticeTitleRunes+1)
	req := realRequest(t, ctx, http.MethodPost, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: overCap, Body: "Body"})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400 (the REAL apicore.DecodeRequestBody -> httpserver.HandleError path, not a stub), body: %s", w.Code, w.Body.String())
	}
}

// TestHandleCreateNotice_OverCapBodyIsBadRequest_RealDecodePath is MB-1's
// second required case: an over-cap Body, through the real decode path.
func TestHandleCreateNotice_OverCapBodyIsBadRequest_RealDecodePath(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	asMember(t, memberRouteMember)

	overCap := strings.Repeat("x", models4communitycentrum.MaxNoticeBodyRunes+1)
	req := realRequest(t, ctx, http.MethodPost, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: overCap})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

// TestHandleSetNoticeStatus_UnknownStatusIsBadRequest_RealDecodePath is
// MB-1's third required case: an unknown Status value, through the real
// decode path. UpdateNoticeStatusRequest.Validate() already raised the
// correct bad-request error even before the review round, but this test
// closes the same real-pipeline gap the other two cover.
func TestHandleSetNoticeStatus_UnknownStatusIsBadRequest_RealDecodePath(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	asMember(t, memberRouteMember)

	req := realRequest(t, ctx, http.MethodPut, updateNoticeStatusURL, models4communitycentrum.UpdateNoticeStatusRequest{Status: "pending-moderation"})
	w := httptest.NewRecorder()
	handleSetNoticeStatus(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

// TestHandleUpdateNoticeContentAndPin_TopLevelNullBodyIsBadRequest_RealDecodePath
// is R-2 (re-review round, post 160452c): a literal top-level JSON `null`
// body used to unmarshal into UpdateNoticeRequest's presence-detecting map as
// a nil map with NO error, so every *Set flag stayed false -- indistinguishable
// from `{}` -- and the route returned 200 for a no-op update instead of
// refusing an obviously-malformed body with 400. Driven through the real
// decode path (asMember, not stubVerification) so it would have failed
// against the original UnmarshalJSON, the same structural requirement MB-1
// established.
func TestHandleUpdateNoticeContentAndPin_TopLevelNullBodyIsBadRequest_RealDecodePath(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	asMember(t, memberRouteMember)

	req := realRequest(t, ctx, http.MethodPut, updateNoticeURL, nil)
	w := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400 for a top-level JSON null body, body: %s", w.Code, w.Body.String())
	}
}

// TestHandleCreateNotice_MemberSucceeds_RealDecodePath is the sanity check
// alongside the three cases above: the real pipeline must still accept a
// VALID request and reach the facade, not merely reject invalid ones.
func TestHandleCreateNotice_MemberSucceeds_RealDecodePath(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	asMember(t, memberRouteMember)

	req := realRequest(t, ctx, http.MethodPost, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Hall closed Friday", Body: "The hall is closed Friday."})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200, body: %s", w.Code, w.Body.String())
	}
	var got noticeResponse
	if err := json.NewDecoder(w.Body).Decode(&got); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if got.AuthorID != memberRouteMember {
		t.Errorf("AuthorID = %q, want the caller %q", got.AuthorID, memberRouteMember)
	}
}

func TestHandleCreateNotice_MalformedSpaceIDIsBadRequest(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := postJSON(t, "/v0/communitycentrum/spaces/Not-An-Id/notices", models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: "Body"})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleUpdateNoticeContentAndPin_MemberSucceeds_OneAtomicWrite(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	createReq := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Original", Body: "Original body."})
	createW := httptest.NewRecorder()
	handleCreateNotice(createW, createReq)
	if createW.Code != http.StatusOK {
		t.Fatalf("create status = %d, body: %s", createW.Code, createW.Body.String())
	}
	var created noticeResponse
	if err := json.NewDecoder(createW.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode create response: %v", err)
	}

	pin := time.Date(2026, 9, 5, 10, 0, 0, 0, time.UTC)
	updateURL := "/v0/communitycentrum/spaces/centre_limerick/notices/" + created.ID
	updateReq := putJSON(t, updateURL, map[string]any{"title": "Updated", "body": "Updated body.", "pinnedUntil": pin})
	updateW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(updateW, updateReq)

	if updateW.Code != http.StatusOK {
		t.Fatalf("update status = %d, want 200, body: %s", updateW.Code, updateW.Body.String())
	}
	var updated noticeResponse
	if err := json.NewDecoder(updateW.Body).Decode(&updated); err != nil {
		t.Fatalf("failed to decode update response: %v", err)
	}
	if updated.Title != "Updated" || updated.Body != "Updated body." {
		t.Errorf("Title/Body = %q/%q, want the updated values", updated.Title, updated.Body)
	}
	if updated.PinnedUntil == nil || !updated.PinnedUntil.Equal(pin) {
		t.Errorf("PinnedUntil = %v, want %v", updated.PinnedUntil, pin)
	}
	if updated.AuthorID != created.AuthorID {
		t.Errorf("AuthorID = %q, want it unchanged at %q", updated.AuthorID, created.AuthorID)
	}
}

// TestHandleUpdateNoticeContentAndPin_EmptyBodyDoesNotBlankTheNotice is the
// HTTP-level reproduction of SF-1's finding: a `PUT {}` on an existing,
// pinned notice used to silently blank Title/Body and clear PinnedUntil,
// with a 200. It now leaves everything untouched -- the route decodes an
// UpdateNoticeRequest whose TitleSet/BodySet/PinnedUntilSet are all false
// for `{}`, and the facade honours that.
func TestHandleUpdateNoticeContentAndPin_EmptyBodyDoesNotBlankTheNotice(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	createReq := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Original", Body: "Original body."})
	createW := httptest.NewRecorder()
	handleCreateNotice(createW, createReq)
	var created noticeResponse
	if err := json.NewDecoder(createW.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode create response: %v", err)
	}

	pin := time.Date(2026, 9, 5, 10, 0, 0, 0, time.UTC)
	updateURL := "/v0/communitycentrum/spaces/centre_limerick/notices/" + created.ID
	pinReq := putJSON(t, updateURL, map[string]any{"pinnedUntil": pin})
	pinW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(pinW, pinReq)
	if pinW.Code != http.StatusOK {
		t.Fatalf("pin status = %d, want 200, body: %s", pinW.Code, pinW.Body.String())
	}

	emptyReq := putJSON(t, updateURL, map[string]any{})
	emptyW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(emptyW, emptyReq)
	if emptyW.Code != http.StatusOK {
		t.Fatalf("PUT{} status = %d, want 200 (a no-op update is not itself an error), body: %s", emptyW.Code, emptyW.Body.String())
	}
	var afterEmpty noticeResponse
	if err := json.NewDecoder(emptyW.Body).Decode(&afterEmpty); err != nil {
		t.Fatalf("failed to decode PUT{} response: %v", err)
	}
	if afterEmpty.Title != "Original" {
		t.Errorf("Title = %q after PUT{}, want it unchanged at %q -- SF-1 regression", afterEmpty.Title, "Original")
	}
	if afterEmpty.Body != "Original body." {
		t.Errorf("Body = %q after PUT{}, want it unchanged at %q -- SF-1 regression", afterEmpty.Body, "Original body.")
	}
	if afterEmpty.PinnedUntil == nil || !afterEmpty.PinnedUntil.Equal(pin) {
		t.Errorf("PinnedUntil = %v after PUT{}, want it unchanged at %v -- SF-1 regression", afterEmpty.PinnedUntil, pin)
	}
}

// TestHandleUpdateNoticeContentAndPin_ExplicitNullPinClearsIt proves the one
// field where an explicit JSON null IS a distinct, legal operation.
func TestHandleUpdateNoticeContentAndPin_ExplicitNullPinClearsIt(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	createReq := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Original", Body: "Original body."})
	createW := httptest.NewRecorder()
	handleCreateNotice(createW, createReq)
	var created noticeResponse
	if err := json.NewDecoder(createW.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode create response: %v", err)
	}

	pin := time.Date(2026, 9, 5, 10, 0, 0, 0, time.UTC)
	updateURL := "/v0/communitycentrum/spaces/centre_limerick/notices/" + created.ID
	pinReq := putJSON(t, updateURL, map[string]any{"pinnedUntil": pin})
	pinW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(pinW, pinReq)
	if pinW.Code != http.StatusOK {
		t.Fatalf("pin status = %d, want 200, body: %s", pinW.Code, pinW.Body.String())
	}

	clearReq := putJSON(t, updateURL, map[string]any{"pinnedUntil": nil})
	clearW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(clearW, clearReq)
	if clearW.Code != http.StatusOK {
		t.Fatalf("clear status = %d, want 200, body: %s", clearW.Code, clearW.Body.String())
	}
	var cleared noticeResponse
	if err := json.NewDecoder(clearW.Body).Decode(&cleared); err != nil {
		t.Fatalf("failed to decode clear response: %v", err)
	}
	if cleared.PinnedUntil != nil {
		t.Errorf("PinnedUntil = %v after an explicit null, want nil", cleared.PinnedUntil)
	}
	if cleared.Title != "Original" || cleared.Body != "Original body." {
		t.Errorf("Title/Body = %q/%q after a pin-only clear, want them unchanged", cleared.Title, cleared.Body)
	}
}

// TestHandleUpdateNoticeContentAndPin_ExplicitBlankTitleIsRefused proves
// Title still cannot be blanked through the route, even though the route is
// now partial-update-shaped: a PRESENT, blank Title is a real invalid value,
// not "leave unchanged".
func TestHandleUpdateNoticeContentAndPin_ExplicitBlankTitleIsRefused(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	createReq := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Original", Body: "Original body."})
	createW := httptest.NewRecorder()
	handleCreateNotice(createW, createReq)
	var created noticeResponse
	if err := json.NewDecoder(createW.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode create response: %v", err)
	}

	updateURL := "/v0/communitycentrum/spaces/centre_limerick/notices/" + created.ID
	blankReq := putJSON(t, updateURL, map[string]any{"title": ""})
	blankW := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(blankW, blankReq)
	if blankW.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400 for an explicit blank Title, body: %s", blankW.Code, blankW.Body.String())
	}
}

func TestHandleUpdateNoticeContentAndPin_UnknownNoticeIDIsNotFound(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := putJSON(t, "/v0/communitycentrum/spaces/centre_limerick/notices/does-not-exist", map[string]any{"title": "Title", "body": "Body"})
	w := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(w, req)

	if w.Code != http.StatusNotFound {
		t.Errorf("status = %d, want 404, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleSetNoticeStatus_MemberArchivesAndRestores(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	createReq := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: "Body"})
	createW := httptest.NewRecorder()
	handleCreateNotice(createW, createReq)
	var created noticeResponse
	if err := json.NewDecoder(createW.Body).Decode(&created); err != nil {
		t.Fatalf("failed to decode create response: %v", err)
	}

	statusURL := "/v0/communitycentrum/spaces/centre_limerick/notices/" + created.ID + "/status"
	archiveReq := putJSON(t, statusURL, models4communitycentrum.UpdateNoticeStatusRequest{Status: models4communitycentrum.NoticeStatusArchived})
	archiveW := httptest.NewRecorder()
	handleSetNoticeStatus(archiveW, archiveReq)
	if archiveW.Code != http.StatusOK {
		t.Fatalf("archive status = %d, want 200, body: %s", archiveW.Code, archiveW.Body.String())
	}
	var archived noticeResponse
	if err := json.NewDecoder(archiveW.Body).Decode(&archived); err != nil {
		t.Fatalf("failed to decode archive response: %v", err)
	}
	if archived.Status != models4communitycentrum.NoticeStatusArchived {
		t.Errorf("Status = %q, want archived", archived.Status)
	}

	restoreReq := putJSON(t, statusURL, models4communitycentrum.UpdateNoticeStatusRequest{Status: models4communitycentrum.NoticeStatusPublished})
	restoreW := httptest.NewRecorder()
	handleSetNoticeStatus(restoreW, restoreReq)
	if restoreW.Code != http.StatusOK {
		t.Fatalf("restore status = %d, want 200, body: %s", restoreW.Code, restoreW.Body.String())
	}
}

func TestHandleCreateNotice_PathWithNoSpaceIDSegmentIsBadRequest(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := postJSON(t, "/v0/communitycentrum/notices", models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: "Body"})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleUpdateNoticeContentAndPin_PathWithNoSpaceIDSegmentIsBadRequest(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := putJSON(t, "/v0/communitycentrum/notices/notice_1", map[string]any{"title": "Title", "body": "Body"})
	w := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleSetNoticeStatus_PathWithNoSpaceIDSegmentIsBadRequest(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := putJSON(t, "/v0/communitycentrum/notices/notice_1/status", models4communitycentrum.UpdateNoticeStatusRequest{Status: models4communitycentrum.NoticeStatusArchived})
	w := httptest.NewRecorder()
	handleSetNoticeStatus(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleSetNoticeStatus_PathWithNoNoticeIDAtAllIsBadRequest(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := putJSON(t, "/v0/communitycentrum/spaces/centre_limerick/notices", models4communitycentrum.UpdateNoticeStatusRequest{Status: models4communitycentrum.NoticeStatusArchived})
	w := httptest.NewRecorder()
	handleSetNoticeStatus(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleUpdateNoticeContentAndPin_PathWithNoNoticeIDSegmentIsBadRequest(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := putJSON(t, "/v0/communitycentrum/spaces/centre_limerick/notices", map[string]any{"title": "Title", "body": "Body"})
	w := httptest.NewRecorder()
	handleUpdateNoticeContentAndPin(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400, body: %s", w.Code, w.Body.String())
	}
}

func TestHandleSetNoticeStatus_PathWithNoNoticeIDSegmentIsBadRequest(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	req := putJSON(t, "/v0/communitycentrum/spaces/centre_limerick/notices/status", models4communitycentrum.UpdateNoticeStatusRequest{Status: models4communitycentrum.NoticeStatusArchived})
	w := httptest.NewRecorder()
	handleSetNoticeStatus(w, req)

	// "notices" is followed by "status", which extractNoticeIDFromPath
	// happily returns as the id -- there is no id segment missing here, so
	// this actually reaches the facade and comes back not-found. Kept as a
	// documented case: the path shape alone cannot distinguish "no id" from
	// "id happens to be the literal word status".
	if w.Code != http.StatusNotFound {
		t.Errorf("status = %d, want 404 (there is no notice literally named 'status'), body: %s", w.Code, w.Body.String())
	}
}

// TestReturnNoticeError_UnclassifiedErrorIsInternalServerError proves the
// default branch: an error that is none of ErrUnauthorized/NotFound/a
// validation error maps to 500, not a leaked 200 or a misleading 4xx.
func TestReturnNoticeError_UnclassifiedErrorIsInternalServerError(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteMember))

	original := createNotice
	createNotice = func(_ facade.ContextWithUser, _ coretypes.SpaceID, _, _ string) (string, *models4communitycentrum.NoticeDbo, error) {
		return "", nil, errors.New("the store fell over")
	}
	t.Cleanup(func() { createNotice = original })

	req := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: "Body"})
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Errorf("status = %d, want 500, body: %s", w.Code, w.Body.String())
	}
}

// TestWriteRouteError_EchoesAnAlreadyAcceptedOrigin proves the
// Access-Control-Allow-Origin branch: the Origin header on an error response
// is only ever echoed back for an Origin the platform already accepted
// (apicore.VerifyRequest checked it before this handler ran), and doing so
// early enough that the browser can actually read the error body.
func TestWriteRouteError_EchoesAnAlreadyAcceptedOrigin(t *testing.T) {
	ctx := newMemberRouteSpace(t, memberRouteMember)
	stubVerification(t, memberCtx(ctx, memberRouteOutside))

	req := postJSON(t, createNoticeURL, models4communitycentrum.CreateNoticeRequest{Title: "Title", Body: "Body"})
	req.Header.Set("Origin", "https://noticeboard.cc")
	w := httptest.NewRecorder()
	handleCreateNotice(w, req)

	if w.Code != http.StatusForbidden {
		t.Fatalf("status = %d, want 403, body: %s", w.Code, w.Body.String())
	}
	if got := w.Header().Get("Access-Control-Allow-Origin"); got != "https://noticeboard.cc" {
		t.Errorf("Access-Control-Allow-Origin = %q, want the request's Origin echoed back", got)
	}
}

func TestRegisterRoutes(t *testing.T) {
	var registered []string
	RegisterRoutes(func(method, path string, handler http.HandlerFunc) {
		if handler == nil {
			t.Fatal("registered a nil handler")
		}
		registered = append(registered, method+" "+path)
	})
	want := []string{
		"POST /v0/communitycentrum/spaces/:spaceId/notices",
		"PUT /v0/communitycentrum/spaces/:spaceId/notices/:noticeId",
		"PUT /v0/communitycentrum/spaces/:spaceId/notices/:noticeId/status",
	}
	if len(registered) != len(want) {
		t.Fatalf("registered %v, want %v", registered, want)
	}
	for i, route := range want {
		if registered[i] != route {
			t.Errorf("registered[%d] = %q, want %q", i, registered[i], route)
		}
	}
}
