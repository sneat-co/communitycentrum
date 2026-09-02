package models4communitycentrum

import (
	"go/parser"
	"go/token"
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
	want := map[string]string{
		"Title":        NoticeFieldTitle,
		"Body":         NoticeFieldBody,
		"AuthorID":     NoticeFieldAuthorID,
		"CreatedAt":    NoticeFieldCreatedAt,
		"UpdatedAt":    NoticeFieldUpdatedAt,
		"LastEditedBy": NoticeFieldLastEditedBy,
		"PinnedUntil":  NoticeFieldPinnedUntil,
		"Status":       NoticeFieldStatus,
	}

	typ := reflect.TypeOf(NoticeDbo{})
	if typ.NumField() != len(want) {
		t.Fatalf("NoticeDbo has %d fields, want %d -- update this test's `want` map too", typ.NumField(), len(want))
	}
	for i := 0; i < typ.NumField(); i++ {
		field := typ.Field(i)
		wantWire, ok := want[field.Name]
		if !ok {
			t.Errorf("field %s has no wire-name expectation in this test", field.Name)
			continue
		}

		firestoreTag := field.Tag.Get("firestore")
		if firestoreTag == "" {
			t.Errorf("field %s has no firestore tag -- an untagged field is stored under its Go name (%s), breaking the client's query", field.Name, field.Name)
			continue
		}
		gotWire, _, _ := strings.Cut(firestoreTag, ",")
		if gotWire != wantWire {
			t.Errorf("field %s firestore tag name = %q, want wire name %q", field.Name, gotWire, wantWire)
		}

		jsonTag := field.Tag.Get("json")
		if jsonTag == "" {
			t.Errorf("field %s has no json tag", field.Name)
			continue
		}
		gotJSONName, _, _ := strings.Cut(jsonTag, ",")
		if gotJSONName != wantWire {
			t.Errorf("field %s json tag name = %q, want wire name %q", field.Name, gotJSONName, wantWire)
		}
	}

	if NoticeFieldStatus != "status" {
		t.Errorf("NoticeFieldStatus = %q, want exactly %q -- Q1/Q2 filter on this literal", NoticeFieldStatus, "status")
	}
}

// TestPackageImportsNoToGetheredSymbol is the static-analysis half of
// AC:notice-has-no-togethered-dependency: models4communitycentrum must never
// import models4togd or read/write ToGethered's regularNotices collection.
// ToGethered's RegularOccurrenceNoticeDbo is a per-member delivery-idempotency
// receipt with no Title/Body -- NoticeDbo is this extension's own record.
func TestPackageImportsNoToGetheredSymbol(t *testing.T) {
	files, err := filepath.Glob("*.go")
	if err != nil {
		t.Fatalf("failed to list package source files: %v", err)
	}
	if len(files) == 0 {
		t.Fatal("found no .go files in models4communitycentrum -- test is not actually checking anything")
	}
	fset := token.NewFileSet()
	for _, file := range files {
		f, err := parser.ParseFile(fset, file, nil, parser.ImportsOnly)
		if err != nil {
			t.Fatalf("failed to parse %s: %v", file, err)
		}
		for _, imp := range f.Imports {
			path := strings.Trim(imp.Path.Value, `"`)
			if strings.Contains(strings.ToLower(path), "togd") {
				t.Errorf("%s imports %q -- models4communitycentrum must have no ToGethered dependency", file, path)
			}
		}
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
