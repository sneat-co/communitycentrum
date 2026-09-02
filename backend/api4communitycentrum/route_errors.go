package api4communitycentrum

import (
	"encoding/json"
	"net/http"
)

// writeRouteError writes an error response itself rather than going through
// apicore.ReturnStatus, for the same two reasons
// gametable/backend/gametableext/route_errors.go documents:
//
//  1. ReturnStatus ignores the status code it is given whenever err is
//     non-nil, deriving its own via httpserver.HandleError -- which only ever
//     produces 400, 401 or 500. There is no route through it to a 403 or 404,
//     both of which this package's callers need.
//  2. It writes the status BEFORE Access-Control-Allow-Origin, so the header
//     lands after the header block has flushed and the browser reports an
//     opaque CORS failure instead of the message the handler wrote.
//
// The Origin echoed here was already checked against the extension's known
// hosts by apicore.VerifyRequest before the handler ran -- an unacceptable
// origin never reaches this line.
func writeRouteError(w http.ResponseWriter, r *http.Request, statusCode int, code, message string) {
	if origin := r.Header.Get("Origin"); origin != "" {
		if header := w.Header(); header.Get("Access-Control-Allow-Origin") == "" {
			header.Set("Access-Control-Allow-Origin", origin)
		}
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	_ = json.NewEncoder(w).Encode(map[string]any{
		"error": map[string]string{
			"code":    code,
			"message": message,
		},
	})
}
