// Package api4communitycentrum is the sneat-go HTTP surface for
// NoticeBoard.cc's own notices: three authenticated, member-gated write
// routes and NO read route -- reads are a direct client Firestore query
// (REQ:client-read-no-endpoint), so this package never needs a GET. Mirrors
// gametable/backend/gametableext/floor_plan_routes.go's shape.
package api4communitycentrum

import (
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/facade4communitycentrum"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-go-core/apicore"
	"github.com/sneat-co/sneat-go-core/apicore/verify"
	"github.com/sneat-co/sneat-go-core/coretypes"
	"github.com/sneat-co/sneat-go-core/facade"
	"github.com/strongo/logus"
	"github.com/strongo/validation"
)

// The spaceId/noticeId in each path are untrusted lookup keys and nothing
// more. Authorization belongs to facade4communitycentrum.RequireCentreMember,
// which checks the signed-in caller against the Space's membership and its
// enabled modules -- never to the path.
//
// Two things ride on going through apicore.VerifyRequest*, exactly as
// gametable/backend/gametableext/floor_plan_routes.go's own header comment
// explains:
//  1. authentication. dal4spaceus authorizes a NON-EMPTY userID against the
//     space's member list, but does not reject an EMPTY one --
//     verify.AuthenticationRequired(true) here is load-bearing, not
//     decoration.
//  2. CORS. Access-Control-Allow-Origin is set inside apicore.VerifyRequest,
//     so a handler that skips verification also produces responses the
//     browser refuses to read.

// maxNoticeRequestBytes caps a notice write's request body.
//
// The platform default is verify.DefaultMaxJSONRequestSize (7KB) -- far too
// small: Title/Body are capped in RUNES (140/4,000 --
// models4communitycentrum.MaxNoticeTitleRunes/MaxNoticeBodyRunes), and 4,000
// runes of CJK or emoji is up to 16,000 UTF-8 bytes, and up to ~24,000 after
// JSON \uXXXX escaping, plus a 140-rune Title and the request envelope.
// Picking "~4KB" would let the VERIFIER reject legitimate multilingual
// content with a content-length error instead of Validate() rejecting it
// with the cap message -- quietly defeating
// AC:oversized-title-or-body-is-refused-before-the-round-trip in the one case
// where it matters. 32KB is comfortably above the ~24,000-byte worst case;
// gametable's own comparable choice is 256KB (floor_plan_routes.go:41).
const maxNoticeRequestBytes = 32 * 1024

// noticeWriteOptions: authenticated, JSON body, the raised size cap above.
var noticeWriteOptions = verify.Request(
	verify.AuthenticationRequired(true),
	verify.MinimumContentLength(verify.MinJSONRequestSize),
	verify.MaximumContentLength(maxNoticeRequestBytes),
)

// RegisterRoutes wires NoticeBoard.cc's three notice write routes. Exported
// (unlike gametable's own package-private registerRoutes) because
// const4communitycentrum.Extension() -- a different package -- is what passes
// it to extension.RegisterRoutes.
//
// PUT, never PATCH: SneatApiService, the client the frontend calls, has no
// patch() method (sneat-libs/libs/api-public/src/lib/sneat-api.service.ts),
// and PUT is the fleet's existing precedent for a mutating extension route
// (floor_plan_routes.go registers PUT on /v0/gametable/spaces/:spaceId/floor_plan).
// Both PUT bodies here are full replacements of their mutable field set.
func RegisterRoutes(handle func(method, path string, handler http.HandlerFunc)) {
	handle(http.MethodPost, "/v0/communitycentrum/spaces/:spaceId/notices", handleCreateNotice)
	handle(http.MethodPut, "/v0/communitycentrum/spaces/:spaceId/notices/:noticeId", handleUpdateNoticeContentAndPin)
	handle(http.MethodPut, "/v0/communitycentrum/spaces/:spaceId/notices/:noticeId/status", handleSetNoticeStatus)
}

// createNotice, updateNoticeContentAndPin and setNoticeStatus are seams over
// the real facade4communitycentrum.Facade calls -- package-level vars so
// tests can spy on/replace them without touching real dalgo state, exactly
// the pattern apicore.VerifyRequestAndCreateUserContext itself uses. In
// production these ARE the calls; nothing here is a mock of the extension
// backend.
var createNotice = func(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, title, body string) (string, *models4communitycentrum.NoticeDbo, error) {
	return facade4communitycentrum.NewFacade(nil, nil, nil).CreateNotice(ctx, spaceID, title, body)
}

var updateNoticeContentAndPin = func(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID, title, body string, pinnedUntil *time.Time) (*models4communitycentrum.NoticeDbo, error) {
	return facade4communitycentrum.NewFacade(nil, nil, nil).UpdateNoticeContentAndPin(ctx, spaceID, noticeID, title, body, pinnedUntil)
}

var setNoticeStatus = func(ctx facade.ContextWithUser, spaceID coretypes.SpaceID, noticeID string, status models4communitycentrum.NoticeStatus) (*models4communitycentrum.NoticeDbo, error) {
	return facade4communitycentrum.NewFacade(nil, nil, nil).SetNoticeStatus(ctx, spaceID, noticeID, status)
}

// noticeResponse is the JSON shape every write route returns: the notice's
// id (never part of NoticeDbo itself -- the id is the storage KEY, not
// document data) alongside the stored document, using NoticeDbo's own wire
// tags.
type noticeResponse struct {
	ID string `json:"id"`
	*models4communitycentrum.NoticeDbo
}

func handleCreateNotice(w http.ResponseWriter, r *http.Request) {
	var request models4communitycentrum.CreateNoticeRequest
	ctx, err := apicore.VerifyAuthenticatedRequestAndDecodeBody(w, r, noticeWriteOptions, &request)
	if err != nil {
		return // the verifier/decoder already wrote the response
	}
	spaceID, err := extractSpaceIDFromPath(r.URL.Path)
	if err != nil {
		writeRouteError(w, r, http.StatusBadRequest, "bad_request", err.Error())
		return
	}
	noticeID, notice, err := createNotice(ctx, spaceID, request.Title, request.Body)
	if err != nil {
		returnNoticeError(w, r, err)
		return
	}
	apicore.ReturnJSON(ctx, w, r, http.StatusOK, nil, noticeResponse{ID: noticeID, NoticeDbo: notice})
}

func handleUpdateNoticeContentAndPin(w http.ResponseWriter, r *http.Request) {
	var request models4communitycentrum.UpdateNoticeRequest
	ctx, err := apicore.VerifyAuthenticatedRequestAndDecodeBody(w, r, noticeWriteOptions, &request)
	if err != nil {
		return
	}
	spaceID, err := extractSpaceIDFromPath(r.URL.Path)
	if err != nil {
		writeRouteError(w, r, http.StatusBadRequest, "bad_request", err.Error())
		return
	}
	noticeID, err := extractNoticeIDFromPath(r.URL.Path)
	if err != nil {
		writeRouteError(w, r, http.StatusBadRequest, "bad_request", err.Error())
		return
	}
	notice, err := updateNoticeContentAndPin(ctx, spaceID, noticeID, request.Title, request.Body, request.PinnedUntil)
	if err != nil {
		returnNoticeError(w, r, err)
		return
	}
	apicore.ReturnJSON(ctx, w, r, http.StatusOK, nil, noticeResponse{ID: noticeID, NoticeDbo: notice})
}

func handleSetNoticeStatus(w http.ResponseWriter, r *http.Request) {
	var request models4communitycentrum.UpdateNoticeStatusRequest
	ctx, err := apicore.VerifyAuthenticatedRequestAndDecodeBody(w, r, noticeWriteOptions, &request)
	if err != nil {
		return
	}
	spaceID, err := extractSpaceIDFromPath(r.URL.Path)
	if err != nil {
		writeRouteError(w, r, http.StatusBadRequest, "bad_request", err.Error())
		return
	}
	noticeID, err := extractNoticeIDFromPath(r.URL.Path)
	if err != nil {
		writeRouteError(w, r, http.StatusBadRequest, "bad_request", err.Error())
		return
	}
	notice, err := setNoticeStatus(ctx, spaceID, noticeID, request.Status)
	if err != nil {
		returnNoticeError(w, r, err)
		return
	}
	apicore.ReturnJSON(ctx, w, r, http.StatusOK, nil, noticeResponse{ID: noticeID, NoticeDbo: notice})
}

// returnNoticeError maps a facade error onto the status a caller can act on:
// 403 means "you are not a member of this centre (or its Modules do not
// include communitycentrum)", 404 means "no such notice", 400 means "this
// notice is not storable" (an over-cap Title/Body, an unknown Status).
//
// validation.IsValidationError -- not IsBadRequestError -- is used here
// deliberately: NoticeDbo.Validate() (models4communitycentrum/notice.go)
// raises validation.NewErrBadRecordFieldValue, matching invite_dbo.go's own
// DBO-Validate() convention, and that constructor's error chain roots at
// validation's common errValidation ancestor, not at its narrower
// errBadRequest one -- so IsBadRequestError would silently miss it and this
// would 500 instead of 400 on a plain over-cap Title.
func returnNoticeError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, facade.ErrUnauthorized):
		writeRouteError(w, r, http.StatusForbidden, "forbidden", err.Error())
	case dalrecord.IsNotFound(err):
		writeRouteError(w, r, http.StatusNotFound, "not_found", "no such notice")
	case validation.IsValidationError(err):
		writeRouteError(w, r, http.StatusBadRequest, "bad_request", err.Error())
	default:
		// A 500 is an unclassified internal fault; its text can carry wrapped
		// driver messages and dalgo keys, so it is logged and not returned
		// (mirrors gametable/backend/gametableext/floor_plan_routes.go's
		// returnFloorPlanError).
		logus.Errorf(r.Context(), "notice request failed: %v", err)
		writeRouteError(w, r, http.StatusInternalServerError, "internal_error", "the notice request could not be completed")
	}
}

// extractSpaceIDFromPath and extractNoticeIDFromPath pull this package's two
// path parameters out of the raw URL, mirroring
// gametable/backend/gametableext/module.go's extractSpaceIDFromPath.
func extractSpaceIDFromPath(path string) (coretypes.SpaceID, error) {
	id, err := extractPathSegmentAfter(path, "spaces")
	if err != nil {
		return "", err
	}
	return coretypes.SpaceID(id), nil
}

func extractNoticeIDFromPath(path string) (string, error) {
	return extractPathSegmentAfter(path, "notices")
}

func extractPathSegmentAfter(path, marker string) (string, error) {
	parts := strings.Split(strings.Trim(path, "/"), "/")
	for i, part := range parts {
		if part == marker && i+1 < len(parts) && parts[i+1] != "" {
			return parts[i+1], nil
		}
	}
	return "", fmt.Errorf("%s missing in URL path", marker)
}
