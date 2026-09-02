package models4communitycentrum

import (
	"encoding/json"
	"os"
	"reflect"
	"strings"
	"testing"
)

// TestNoticeWireFieldsMatchGoldenFile is the CROSS-LANGUAGE half of the
// wire-name guard spec/plans/notices-v1.md's Task 7 calls for.
//
// FIXED (adversarial review round 1 on communitycentrum#44, SF-1):
// TestNoticeDbo_FirestoreTagsMatchTheWireContract (notice_test.go) compares
// NoticeDbo's *actual* struct tags against Go constants declared IN THIS
// PACKAGE; notice.spec.ts (TS) compares its own constants against string
// literals hard-coded IN THAT TEST FILE. Neither test reads the other
// language's source. A coherent Go-side rename -- change NoticeFieldAuthorID
// *and* the `firestore:"authorID"` tag together, the ordinary way a rename
// happens -- passes BOTH of those tests and the board renders permanently
// empty in production with no error anywhere: exactly the failure class the
// plan's "the silent failure is the wire name, not the index" section
// exists to prevent, and the one property no single-language test can see.
//
// This test closes that gap with a golden file: it reflects NoticeDbo's
// *actual* firestore tags (ground truth -- not the NoticeField* constants,
// which is what the OTHER test already covers) and compares the result
// byte-for-byte against testdata/notice-wire-fields.json, which is checked
// into the repo. notice.spec.ts (TS) reads that SAME file via Node's `fs`
// and asserts its own NOTICE_FIELD_* constants equal it. So:
//   - editing ONLY the Go tag (not the golden file) fails THIS test;
//   - editing ONLY the golden file (not the Go tag) also fails THIS test,
//     because it no longer matches what NoticeDbo actually serializes as;
//   - the golden file can therefore only ever equal Go's live reality, and
//     the TS side is FORCED to track that same file -- so the two can no
//     longer silently drift apart, which is the property notice_test.go and
//     notice.spec.ts's own doc comments claimed but did not actually
//     enforce.
//
// A deliberate, coherent rename updates three things together: the Go
// constant, the struct tag, and this golden file (via UPDATE_GOLDEN=1, or by
// hand) -- and updating the golden file is what then updates the TS side's
// expectation too, in the SAME pull request, not silently in production.
func TestNoticeWireFieldsMatchGoldenFile(t *testing.T) {
	actual := actualNoticeWireFields(t)
	actualJSON, err := json.MarshalIndent(actual, "", "  ")
	if err != nil {
		t.Fatalf("failed to marshal actual wire fields: %v", err)
	}
	actualJSON = append(actualJSON, '\n')

	const goldenPath = "testdata/notice-wire-fields.json"

	if os.Getenv("UPDATE_GOLDEN") == "1" {
		if err := os.WriteFile(goldenPath, actualJSON, 0o644); err != nil {
			t.Fatalf("failed to write golden file %s: %v", goldenPath, err)
		}
		return
	}

	golden, err := os.ReadFile(goldenPath)
	if err != nil {
		t.Fatalf("failed to read golden file %s (run `UPDATE_GOLDEN=1 go test ./models4communitycentrum/...` to create/refresh it): %v", goldenPath, err)
	}

	if string(golden) != string(actualJSON) {
		t.Errorf(
			"testdata/notice-wire-fields.json is stale relative to NoticeDbo's ACTUAL firestore tags. "+
				"notice.spec.ts (TS, this repo's frontend) reads this SAME file as its wire-name source of "+
				"truth, so a mismatch here means the two languages have silently drifted apart. If this "+
				"rename is intentional, run `UPDATE_GOLDEN=1 go test ./models4communitycentrum/...` and "+
				"commit the refreshed file in the SAME change.\n--- golden (%s) ---\n%s\n--- actual (NoticeDbo reflection) ---\n%s",
			goldenPath, golden, actualJSON,
		)
	}
}

// actualNoticeWireFields reflects NoticeDbo's REAL firestore struct tags —
// ground truth for what dalgo2firestore actually hands the Firestore client
// (setter.go's tx.tx.Set(dr, record.Data()), per notice.go's own header
// comment) — keyed by Go field name, value the serialized wire name with any
// `,omitempty` suffix stripped (that flag is already independently pinned by
// TestNoticeDbo_FirestoreTagsMatchTheWireContract; this file's job is only
// the cross-language name itself).
func actualNoticeWireFields(t *testing.T) map[string]string {
	t.Helper()
	typ := reflect.TypeOf(NoticeDbo{})
	fields := make(map[string]string, typ.NumField())
	for i := 0; i < typ.NumField(); i++ {
		field := typ.Field(i)
		tag, ok := field.Tag.Lookup("firestore")
		if !ok {
			t.Fatalf("NoticeDbo field %s has no `firestore` tag", field.Name)
		}
		name, _, _ := strings.Cut(tag, ",")
		if name == "" {
			t.Fatalf("NoticeDbo field %s has an empty firestore tag name", field.Name)
		}
		fields[field.Name] = name
	}
	return fields
}
