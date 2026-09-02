# Platform defect: sneat-go 404s carry no CORS headers

**Status:** fix staged, not merged. **Owner:** sneat-go. **Found while:** wiring
this repo's Calendar page to live Firestore reads (W2′) and checking what a
frontend actually sees when it calls a route the backend hasn't deployed yet.

## The bug

`sneat-go/pkg/sneatgaeapp/http_routing.go` (`initHTTPRouter`) sets
`router.GlobalOPTIONS` for CORS preflights but never sets `router.NotFound` (or
`router.MethodNotAllowed`) on the `julienschmidt/httprouter` instance every
product backend is built from (`CreateHttpRouter()`,
`pkg/sneatgaeapp/start.go:41-43`). httprouter only calls `GlobalOPTIONS` when
the path is registered for at least one other method. A path with **no**
handler at all — the common case for a route that exists in a frontend build
but hasn't reached this backend yet — falls straight through to `NotFound`,
which, left unset, is the stdlib's bare `http.NotFound`: a 404 with zero CORS
headers.

Every browser request that carries an `Authorization` header triggers a CORS
preflight `OPTIONS` first. That preflight also lands on the unset `NotFound`
handler, so it fails the browser's CORS check before the real request is even
sent — `fetch()` rejects with an opaque, network-error-shaped `TypeError`
(`status === 0`). This makes an unregistered route on the backend
**indistinguishable from a real network/CORS failure**, fleet-wide, in every
Sneat frontend.

Registered routes are unaffected: `wrapHTTPHandler` (http_routing.go) already
runs `allowedOrigin()`/CORS headers for every mounted handler.

## Where this showed up for cc

Not directly — this wave's Calendar page reads Firestore straight from the
client (no new backend read endpoint; see the platform read/write convention
below), so it never calls an unregistered HTTP route. It surfaced only as
background context while checking why an *earlier* draft of this work
considered a backend read endpoint at all, and is recorded here because it's a
real, fleet-wide gap independent of this feature.

## Fix status

Already written and staged, not this repo's to build:
**`sneat-go` PR #1037 — <https://github.com/sneat-co/sneat-go/pull/1037>**
("fix(sneatgaeapp): CORS headers on router.NotFound/MethodNotAllowed"). Sets
`router.NotFound`/`router.MethodNotAllowed` to add `Access-Control-Allow-Origin`
(only for an origin that passes the existing `security.VerifyOrigin`
allow-list) and delegates an `OPTIONS` preflight against an unregistered path
to the same `globalOptionsHandler` a registered route uses. Explicitly held
open for the batched propagation checkpoint — **not merged**, since sneat-go
merges auto-deploy production and merge timing is a separate call. Do not
re-derive or re-open this fix; reference the PR.
