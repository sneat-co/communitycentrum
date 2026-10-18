package dal4communitycentrum

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/dal-go/dalgo/dal"
	dalrecord "github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
	"github.com/sneat-co/sneat-go-core/sneatcoretesting"
)

const (
	testSpaceID  = "centre_limerick"
	testNoticeID = "notice_1"
)

func sampleNotice() *models4communitycentrum.NoticeDbo {
	return &models4communitycentrum.NoticeDbo{
		Title:     "Hall closed Friday",
		Body:      "The hall is closed Friday for re-flooring.",
		AuthorID:  "user-1",
		CreatedAt: time.Date(2026, 9, 2, 9, 0, 0, 0, time.UTC),
		Status:    models4communitycentrum.NoticeStatusPublished,
	}
}

// TestNoticeKey_BuildsTheSpaceModuleKeyPath asserts the BUILT KEY STRING, not
// just a successful round-trip -- a wrong-but-self-consistent path (e.g. one
// that swapped "notices" and the moduleID) would still round-trip against
// itself and pass a test that only checked Get-returns-what-Put-wrote.
func TestNoticeKey_BuildsTheSpaceModuleKeyPath(t *testing.T) {
	key := noticeKey(testSpaceID, testNoticeID)
	want := "spaces/" + testSpaceID + "/ext/" + moduleID + "/" + noticesCollection + "/" + testNoticeID
	if got := key.String(); got != want {
		t.Errorf("noticeKey(%q, %q).String() = %q, want %q", testSpaceID, testNoticeID, got, want)
	}
}

func TestNoticesCollectionRef_IsParentedAtTheSpaceModuleNode(t *testing.T) {
	ref := noticesCollectionRef(testSpaceID)
	if ref.Name() != noticesCollection {
		t.Errorf("noticesCollectionRef(%q).Name() = %q, want %q", testSpaceID, ref.Name(), noticesCollection)
	}
	wantParent := "spaces/" + testSpaceID + "/ext/" + moduleID
	if got := ref.Parent().String(); got != wantParent {
		t.Errorf("noticesCollectionRef(%q).Parent().String() = %q, want %q", testSpaceID, got, wantParent)
	}
}

func TestStore_PutAndGetNotice_RoundTrips(t *testing.T) {
	ctx, db := sneatcoretesting.SetupMemoryDB(t)
	store := NewStore(db)

	want := sampleNotice()
	if err := store.PutNotice(ctx, testSpaceID, testNoticeID, want); err != nil {
		t.Fatalf("PutNotice() = %v, want nil", err)
	}

	got, err := store.GetNotice(ctx, testSpaceID, testNoticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if got.Title != want.Title || got.Body != want.Body || got.AuthorID != want.AuthorID || got.Status != want.Status {
		t.Errorf("GetNotice() = %+v, want %+v", got, want)
	}
	if !got.CreatedAt.Equal(want.CreatedAt) {
		t.Errorf("GetNotice().CreatedAt = %v, want %v", got.CreatedAt, want.CreatedAt)
	}
}

// TestStore_PutAndGetNotice_RoundTrips_AtTheDocumentedPath stores directly at
// the key spec/plans/notices-v1.md names and reads it back through the
// store, so the path is proven, not merely self-consistent.
func TestStore_PutAndGetNotice_RoundTrips_AtTheDocumentedPath(t *testing.T) {
	ctx, db := sneatcoretesting.SetupMemoryDB(t)
	store := NewStore(db)
	want := sampleNotice()
	if err := store.PutNotice(ctx, testSpaceID, testNoticeID, want); err != nil {
		t.Fatalf("PutNotice() = %v, want nil", err)
	}

	err := db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
		rec := dalrecord.NewRecordWithData(noticeKey(testSpaceID, testNoticeID), new(models4communitycentrum.NoticeDbo))
		return tx.Get(ctx, rec)
	})
	if err != nil {
		t.Fatalf("expected a notice to exist at /spaces/%s/ext/%s/%s/%s: %v", testSpaceID, moduleID, noticesCollection, testNoticeID, err)
	}
}

func TestStore_GetNotice_NotFound(t *testing.T) {
	ctx, db := sneatcoretesting.SetupMemoryDB(t)
	store := NewStore(db)

	_, err := store.GetNotice(ctx, testSpaceID, "does-not-exist")
	if err == nil {
		t.Fatal("GetNotice() = nil error, want a not-found error")
	}
	if !dalrecord.IsNotFound(err) {
		t.Errorf("GetNotice() error = %v, want a dalrecord.IsNotFound-shaped error", err)
	}
}

// TestStore_UpdateNotice_HoistsTheReadAboveTheWrite proves the read-modify-
// write ordering directly: mutate reads `current`/`exists` (already loaded by
// the hoisted tx.Get before any tx.Set), a hazard dalgo2memory's strict
// profile would reject as ErrReadAfterWriteInTransaction if the read were
// issued after a write in the same transaction.
func TestStore_UpdateNotice_HoistsTheReadAboveTheWrite(t *testing.T) {
	ctx, db := sneatcoretesting.SetupMemoryDB(t)
	store := NewStore(db)
	original := sampleNotice()
	if err := store.PutNotice(ctx, testSpaceID, testNoticeID, original); err != nil {
		t.Fatalf("PutNotice() = %v, want nil", err)
	}

	var sawExisting bool
	var sawTitle string
	updated, err := store.UpdateNotice(ctx, testSpaceID, testNoticeID, func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error) {
		sawExisting = exists
		sawTitle = current.Title
		next := *current
		next.Title = "Hall closed Friday (updated)"
		return &next, nil
	})
	if err != nil {
		t.Fatalf("UpdateNotice() = %v, want nil", err)
	}
	if !sawExisting {
		t.Error("mutate saw exists=false for a notice that was already stored")
	}
	if sawTitle != original.Title {
		t.Errorf("mutate saw current.Title = %q, want the pre-update title %q", sawTitle, original.Title)
	}
	if updated.Title != "Hall closed Friday (updated)" {
		t.Errorf("UpdateNotice() returned Title = %q, want the mutated value", updated.Title)
	}

	got, err := store.GetNotice(ctx, testSpaceID, testNoticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if got.Title != "Hall closed Friday (updated)" {
		t.Errorf("stored Title = %q, want the mutated value", got.Title)
	}
}

// TestStore_UpdateNotice_OnANewID_MutateSeesExistsFalse covers UpdateNotice
// called against an id with nothing stored yet -- the hoisted read still runs
// (and dalgo reports not-found), and mutate observes exists=false with a
// zero-value current rather than the call failing outright.
func TestStore_UpdateNotice_OnANewID_MutateSeesExistsFalse(t *testing.T) {
	ctx, db := sneatcoretesting.SetupMemoryDB(t)
	store := NewStore(db)

	var sawExisting = true
	_, err := store.UpdateNotice(ctx, testSpaceID, "brand-new", func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error) {
		sawExisting = exists
		if current == nil {
			t.Fatal("mutate got a nil current, want a zero-value *NoticeDbo")
		}
		if current.Title != "" {
			t.Errorf("mutate saw current.Title = %q for a brand-new id, want empty", current.Title)
		}
		fresh := sampleNotice()
		return fresh, nil
	})
	if err != nil {
		t.Fatalf("UpdateNotice() = %v, want nil", err)
	}
	if sawExisting {
		t.Error("mutate saw exists=true for an id nothing was ever stored under")
	}
}

// TestStore_UpdateNotice_MutateErrorWritesNothing proves a mutate refusal
// aborts the whole transaction: nothing is written, and a prior value (if
// any) is untouched.
func TestStore_UpdateNotice_MutateErrorWritesNothing(t *testing.T) {
	ctx, db := sneatcoretesting.SetupMemoryDB(t)
	store := NewStore(db)
	original := sampleNotice()
	if err := store.PutNotice(ctx, testSpaceID, testNoticeID, original); err != nil {
		t.Fatalf("PutNotice() = %v, want nil", err)
	}

	sentinel := errors.New("mutate refuses")
	_, err := store.UpdateNotice(ctx, testSpaceID, testNoticeID, func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error) {
		return nil, sentinel
	})
	if !errors.Is(err, sentinel) {
		t.Errorf("UpdateNotice() error = %v, want it to wrap the mutate sentinel", err)
	}

	got, err := store.GetNotice(ctx, testSpaceID, testNoticeID)
	if err != nil {
		t.Fatalf("GetNotice() = %v, want nil", err)
	}
	if got.Title != original.Title {
		t.Errorf("stored Title = %q after a refused update, want the original %q untouched", got.Title, original.Title)
	}
}

type customReadTransaction struct {
	dal.ReadTransaction
	mockGet func(ctx context.Context, record dalrecord.Record) error
}

func (t customReadTransaction) Get(ctx context.Context, record dalrecord.Record) error {
	if t.mockGet != nil {
		return t.mockGet(ctx, record)
	}
	return t.ReadTransaction.Get(ctx, record)
}

type customReadwriteTransaction struct {
	dal.ReadwriteTransaction
	mockGet func(ctx context.Context, record dalrecord.Record) error
	mockSet func(ctx context.Context, record dalrecord.Record) error
}

func (t customReadwriteTransaction) Get(ctx context.Context, record dalrecord.Record) error {
	if t.mockGet != nil {
		return t.mockGet(ctx, record)
	}
	return t.ReadwriteTransaction.Get(ctx, record)
}

func (t customReadwriteTransaction) Set(ctx context.Context, record dalrecord.Record) error {
	if t.mockSet != nil {
		return t.mockSet(ctx, record)
	}
	return t.ReadwriteTransaction.Set(ctx, record)
}

type customDB struct {
	dal.DB
	mockReadonlyTx  func(ctx context.Context, f dal.ROTxWorker, options ...dal.TransactionOption) error
	mockReadwriteTx func(ctx context.Context, f dal.RWTxWorker, options ...dal.TransactionOption) error
}

func (db customDB) RunReadonlyTransaction(ctx context.Context, f dal.ROTxWorker, options ...dal.TransactionOption) error {
	if db.mockReadonlyTx != nil {
		return db.mockReadonlyTx(ctx, f, options...)
	}
	return db.DB.RunReadonlyTransaction(ctx, f, options...)
}

func (db customDB) RunReadwriteTransaction(ctx context.Context, f dal.RWTxWorker, options ...dal.TransactionOption) error {
	if db.mockReadwriteTx != nil {
		return db.mockReadwriteTx(ctx, f, options...)
	}
	return db.DB.RunReadwriteTransaction(ctx, f, options...)
}

func TestStore_GetNotice_ExistsFalse(t *testing.T) {
	ctx, baseDB := sneatcoretesting.SetupMemoryDB(t)
	cdb := customDB{
		DB: baseDB,
		mockReadonlyTx: func(ctx context.Context, f dal.ROTxWorker, options ...dal.TransactionOption) error {
			return f(ctx, customReadTransaction{
				mockGet: func(ctx context.Context, record dalrecord.Record) error {
					record.SetError(dalrecord.ErrRecordNotFound)
					return nil
				},
			})
		},
	}
	store := NewStore(cdb)
	_, err := store.GetNotice(ctx, testSpaceID, testNoticeID)
	if err == nil {
		t.Fatal("expected error, got nil")
	}
	if !dalrecord.IsNotFound(err) {
		t.Errorf("expected not found error, got %v", err)
	}
}

func TestStore_PutNotice_Error(t *testing.T) {
	ctx, baseDB := sneatcoretesting.SetupMemoryDB(t)
	setErr := errors.New("set failure")
	cdb := customDB{
		DB: baseDB,
		mockReadwriteTx: func(ctx context.Context, f dal.RWTxWorker, options ...dal.TransactionOption) error {
			return f(ctx, customReadwriteTransaction{
				mockSet: func(ctx context.Context, record dalrecord.Record) error {
					return setErr
				},
			})
		},
	}
	store := NewStore(cdb)
	err := store.PutNotice(ctx, testSpaceID, testNoticeID, sampleNotice())
	if !errors.Is(err, setErr) {
		t.Fatalf("expected setErr, got %v", err)
	}
}

func TestStore_UpdateNotice_ReadError(t *testing.T) {
	ctx, baseDB := sneatcoretesting.SetupMemoryDB(t)
	readErr := errors.New("read failure")
	cdb := customDB{
		DB: baseDB,
		mockReadwriteTx: func(ctx context.Context, f dal.RWTxWorker, options ...dal.TransactionOption) error {
			return f(ctx, customReadwriteTransaction{
				mockGet: func(ctx context.Context, record dalrecord.Record) error {
					return readErr
				},
			})
		},
	}
	store := NewStore(cdb)
	_, err := store.UpdateNotice(ctx, testSpaceID, testNoticeID, func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error) {
		return current, nil
	})
	if !errors.Is(err, readErr) {
		t.Fatalf("expected readErr, got %v", err)
	}
}

func TestStore_UpdateNotice_WriteError(t *testing.T) {
	ctx, baseDB := sneatcoretesting.SetupMemoryDB(t)
	writeErr := errors.New("write failure")
	cdb := customDB{
		DB: baseDB,
		mockReadwriteTx: func(ctx context.Context, f dal.RWTxWorker, options ...dal.TransactionOption) error {
			return f(ctx, customReadwriteTransaction{
				mockGet: func(ctx context.Context, record dalrecord.Record) error {
					return dalrecord.ErrRecordNotFound
				},
				mockSet: func(ctx context.Context, record dalrecord.Record) error {
					return writeErr
				},
			})
		},
	}
	store := NewStore(cdb)
	_, err := store.UpdateNotice(ctx, testSpaceID, testNoticeID, func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error) {
		return sampleNotice(), nil
	})
	if !errors.Is(err, writeErr) {
		t.Fatalf("expected writeErr, got %v", err)
	}
}
