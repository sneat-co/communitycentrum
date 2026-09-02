package models4communitycentrum

import (
	"fmt"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"time"
)

// TestNoticeDbo_FirestoreTagsMatchTheWireContract walks NoticeDbo by
// reflection and asserts each field's SERIALIZED firestore (and json) tag
// name against the independently declared wire-name constants
// (spec/plans/notices-v1.md's wire-names table). This is the regression
// guard for the whole Go-writes/JavaScript-reads boundary: dalgo2firestore
// hands the struct to the Firestore client unmodified, and that client
// honours ONLY the firestore tag -- if someone edits a struct tag, this test
// fails; if someone edits a constant instead, this test fails too, so the two
// can never quietly drift apart.
func TestNoticeDbo_FirestoreTagsMatchTheWireContract(t *testing.T) {
	// omitempty matters as much as the name: a stray `firestore:"status,omitempty"`
	// would pass a name-only check and would silently drop Status from the
	// document for its zero value -- the exact class of silent Q1-empties-the-
	// board failure this test exists to prevent (review round, N-6). Title,
	// Body, AuthorID, CreatedAt and Status are always present on a valid
	// notice (NoticeDbo.Validate() refuses a blank Title and an unknown/empty
	// Status), so they must carry NO omitempty; UpdatedAt/LastEditedBy/
	// PinnedUntil are genuinely optional (unset until the first edit / never
	// pinned) and must carry it.
	type wireExpectation struct {
		wireName      string
		wantOmitempty bool
	}
	want := map[string]wireExpectation{
		"Title":        {NoticeFieldTitle, false},
		"Body":         {NoticeFieldBody, false},
		"AuthorID":     {NoticeFieldAuthorID, false},
		"CreatedAt":    {NoticeFieldCreatedAt, false},
		"UpdatedAt":    {NoticeFieldUpdatedAt, true},
		"LastEditedBy": {NoticeFieldLastEditedBy, true},
		"PinnedUntil":  {NoticeFieldPinnedUntil, true},
		"Status":       {NoticeFieldStatus, false},
	}

	typ := reflect.TypeOf(NoticeDbo{})
	if typ.NumField() != len(want) {
		t.Fatalf("NoticeDbo has %d fields, want %d -- update this test's `want` map too", typ.NumField(), len(want))
	}
	for i := 0; i < typ.NumField(); i++ {
		field := typ.Field(i)
		wantField, ok := want[field.Name]
		if !ok {
			t.Errorf("field %s has no wire-name expectation in this test", field.Name)
			continue
		}

		firestoreTag := field.Tag.Get("firestore")
		if firestoreTag == "" {
			t.Errorf("field %s has no firestore tag -- an untagged field is stored under its Go name (%s), breaking the client's query", field.Name, field.Name)
			continue
		}
		gotWire, firestoreRest, _ := strings.Cut(firestoreTag, ",")
		if gotWire != wantField.wireName {
			t.Errorf("field %s firestore tag name = %q, want wire name %q", field.Name, gotWire, wantField.wireName)
		}
		if gotOmitempty := firestoreRest == "omitempty"; gotOmitempty != wantField.wantOmitempty {
			t.Errorf("field %s firestore tag = %q, omitempty = %v, want %v", field.Name, firestoreTag, gotOmitempty, wantField.wantOmitempty)
		}

		jsonTag := field.Tag.Get("json")
		if jsonTag == "" {
			t.Errorf("field %s has no json tag", field.Name)
			continue
		}
		gotJSONName, jsonRest, _ := strings.Cut(jsonTag, ",")
		if gotJSONName != wantField.wireName {
			t.Errorf("field %s json tag name = %q, want wire name %q", field.Name, gotJSONName, wantField.wireName)
		}
		if gotOmitempty := jsonRest == "omitempty"; gotOmitempty != wantField.wantOmitempty {
			t.Errorf("field %s json tag = %q, omitempty = %v, want %v", field.Name, jsonTag, gotOmitempty, wantField.wantOmitempty)
		}
	}

	if NoticeFieldStatus != "status" {
		t.Errorf("NoticeFieldStatus = %q, want exactly %q -- Q1/Q2 filter on this literal", NoticeFieldStatus, "status")
	}
}

// TestModuleImportsNoToGetheredSymbol is the static-analysis half of
// AC:notice-has-no-togethered-dependency. The AC covers "no code path" in
// this backend module, not "no code path in models4communitycentrum" -- a
// package-scoped version of this test (as it shipped originally, PR #42)
// left the other four new packages unchecked, so it is widened here (review
// round, SF-6) to walk every .go file under the backend module root, not
// just this package's own directory.
//
// ToGethered's RegularOccurrenceNoticeDbo is a per-member
// delivery-idempotency receipt with no Title/Body -- NoticeDbo is this
// extension's own record, and this module must never import models4togd or
// read/write ToGethered's regularNotices collection. (backend/go.mod itself
// already has no togethered require at all, so any accidental import would
// also show up as a go.mod/go.sum diff -- this test is the code-level half
// of that same guarantee, run without shelling out to `go list -deps`.)
func TestModuleImportsNoToGetheredSymbol(t *testing.T) {
	moduleRoot := ".." // backend/models4communitycentrum -> backend/
	if _, err := os.Stat(filepath.Join(moduleRoot, "go.mod")); err != nil {
		t.Fatalf("moduleRoot %q does not look like the backend module root (no go.mod found): %v", moduleRoot, err)
	}

	fset := token.NewFileSet()
	var checked int
	walkErr := filepath.WalkDir(moduleRoot, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() || !strings.HasSuffix(path, ".go") {
			return nil
		}
		checked++
		f, parseErr := parser.ParseFile(fset, path, nil, parser.ImportsOnly)
		if parseErr != nil {
			return fmt.Errorf("failed to parse %s: %w", path, parseErr)
		}
		for _, imp := range f.Imports {
			importPath := strings.Trim(imp.Path.Value, `"`)
			if strings.Contains(strings.ToLower(importPath), "togd") {
				t.Errorf("%s imports %q -- the communitycentrum backend module must have no ToGethered dependency", path, importPath)
			}
		}
		return nil
	})
	if walkErr != nil {
		t.Fatalf("failed to walk the backend module tree: %v", walkErr)
	}
	if checked == 0 {
		t.Fatal("found no .go files under the backend module -- test is not actually checking anything")
	}
}

func validNotice() NoticeDbo {
	return NoticeDbo{
		Title:     strings.Repeat("a", MaxNoticeTitleRunes),
		Body:      strings.Repeat("b", MaxNoticeBodyRunes),
		AuthorID:  "user-1",
		CreatedAt: time.Date(2026, 9, 2, 12, 0, 0, 0, time.UTC),
		Status:    NoticeStatusPublished,
	}
}

func TestNoticeDbo_Validate_TitleCap(t *testing.T) {
	t.Run("exactly at the limit is accepted", func(t *testing.T) {
		n := validNotice()
		if err := n.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil at exactly %d runes", err, MaxNoticeTitleRunes)
		}
	})
	t.Run("one rune over the limit is refused", func(t *testing.T) {
		n := validNotice()
		n.Title += "x"
		if err := n.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for an over-cap Title")
		}
	})
	t.Run("an over-cap Title is refused even with a valid Body", func(t *testing.T) {
		n := validNotice()
		n.Title = strings.Repeat("a", MaxNoticeTitleRunes+1)
		if err := n.Validate(); err == nil {
			t.Error("Validate() = nil, want an error -- Body being valid must not mask an over-cap Title")
		}
	})
	t.Run("multi-byte runes count as one rune each, not one byte each", func(t *testing.T) {
		n := validNotice()
		n.Title = strings.Repeat("界", MaxNoticeTitleRunes) // 3 bytes/rune in UTF-8
		if err := n.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil for %d multi-byte runes at the cap", err, MaxNoticeTitleRunes)
		}
		n.Title += "界"
		if err := n.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for one multi-byte rune over the cap")
		}
	})
}

// TestNoticeDbo_Validate_TitleIsRequired covers SF-1 from the review round: a
// notice could previously be created (or edited into) a permanently blank
// card. Title is always required, trimmed; Body may legitimately be empty
// (a short notice needs no body) -- see notice_requests.go's doc comment for
// why the two are decided differently.
func TestNoticeDbo_Validate_TitleIsRequired(t *testing.T) {
	cases := []struct {
		name    string
		title   string
		wantErr bool
	}{
		{"empty title is refused", "", true},
		{"whitespace-only title is refused", "   \t\n  ", true},
		{"a real title is accepted", "Hall closed Friday", false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			n := validNotice()
			n.Title = c.title
			err := n.Validate()
			if c.wantErr && err == nil {
				t.Errorf("Validate() = nil, want an error for Title %q", c.title)
			}
			if !c.wantErr && err != nil {
				t.Errorf("Validate() = %v, want nil for Title %q", err, c.title)
			}
		})
	}
}

// TestNoticeDbo_Validate_BodyMayBeEmpty documents the deliberate asymmetry
// with Title: an empty Body is a legitimate notice (e.g. "AGM cancelled"
// needs no elaboration).
func TestNoticeDbo_Validate_BodyMayBeEmpty(t *testing.T) {
	n := validNotice()
	n.Body = ""
	if err := n.Validate(); err != nil {
		t.Errorf("Validate() = %v, want nil for an empty Body", err)
	}
}

func TestNoticeDbo_Validate_BodyCap(t *testing.T) {
	t.Run("exactly at the limit is accepted", func(t *testing.T) {
		n := validNotice()
		if err := n.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil at exactly %d runes", err, MaxNoticeBodyRunes)
		}
	})
	t.Run("one rune over the limit is refused", func(t *testing.T) {
		n := validNotice()
		n.Body += "x"
		if err := n.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for an over-cap Body")
		}
	})
	t.Run("an over-cap Body is refused even with a valid Title", func(t *testing.T) {
		n := validNotice()
		n.Body = strings.Repeat("b", MaxNoticeBodyRunes+1)
		if err := n.Validate(); err == nil {
			t.Error("Validate() = nil, want an error -- Title being valid must not mask an over-cap Body")
		}
	})
	t.Run("multi-byte runes count as one rune each, not one byte each", func(t *testing.T) {
		n := validNotice()
		n.Body = strings.Repeat("界", MaxNoticeBodyRunes)
		if err := n.Validate(); err != nil {
			t.Errorf("Validate() = %v, want nil for %d multi-byte runes at the cap", err, MaxNoticeBodyRunes)
		}
		n.Body += "界"
		if err := n.Validate(); err == nil {
			t.Error("Validate() = nil, want an error for one multi-byte rune over the cap")
		}
	})
}

func TestNoticeDbo_Validate_Status(t *testing.T) {
	cases := []struct {
		name    string
		status  NoticeStatus
		wantErr bool
	}{
		{"published is known", NoticeStatusPublished, false},
		{"archived is known", NoticeStatusArchived, false},
		{"empty is refused", "", true},
		{"an unknown value is refused", "pending-moderation", true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			n := validNotice()
			n.Status = c.status
			err := n.Validate()
			if c.wantErr && err == nil {
				t.Errorf("Validate() = nil, want an error for status %q", c.status)
			}
			if !c.wantErr && err != nil {
				t.Errorf("Validate() = %v, want nil for status %q", err, c.status)
			}
		})
	}
}

func TestIsValidNoticeStatus(t *testing.T) {
	if !IsValidNoticeStatus(NoticeStatusPublished) {
		t.Error("IsValidNoticeStatus(published) = false, want true")
	}
	if !IsValidNoticeStatus(NoticeStatusArchived) {
		t.Error("IsValidNoticeStatus(archived) = false, want true")
	}
	if IsValidNoticeStatus("") {
		t.Error("IsValidNoticeStatus(\"\") = true, want false")
	}
	if IsValidNoticeStatus("draft") {
		t.Error(`IsValidNoticeStatus("draft") = true, want false`)
	}
}
