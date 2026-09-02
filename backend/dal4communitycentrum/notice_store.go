// Package dal4communitycentrum is the dalgo-backed store for NoticeBoard.cc's
// own notices -- the first record this otherwise-compositional product owns
// outright. Every notice is keyed on the standard Sneat space-module path
// (see the const block below), and the store exposes NO query API by design:
// every method addresses one document by key. Listing/sorting is a client
// concern (Task 8 in spec/plans/notices-v1.md, Q3 in its Firestore table).
package dal4communitycentrum

import (
	"context"
	"fmt"

	"github.com/dal-go/dalgo/dal"
	"github.com/dal-go/record"
	"github.com/sneat-co/communitycentrum/backend/models4communitycentrum"
)

// Sneat space-module key convention (mirrors
// eventius/backend/eventius/store_dalgo.go, which builds eventKey the same
// way): an item of a space module lives at
//
//	spaces/{spaceID} -> ext/{moduleID} -> {collection}/{itemID}
//
// For communitycentrum notices that is
// spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}.
const (
	spacesCollection  = "spaces"
	extCollection     = "ext"
	moduleID          = "communitycentrum"
	noticesCollection = "notices"
)

// noticeKey builds the dalgo key for a notice at
// /spaces/{spaceID}/ext/communitycentrum/notices/{noticeID}.
func noticeKey(spaceID, noticeID string) *record.Key {
	spaceKey := record.NewKeyWithID(spacesCollection, spaceID)
	moduleKey := record.NewKeyWithParentAndID(spaceKey, extCollection, moduleID)
	return record.NewKeyWithParentAndID(moduleKey, noticesCollection, noticeID)
}

// noticesCollectionRef is the dalgo collection ref for a space's notices,
// parented at /spaces/{spaceID}/ext/communitycentrum. No query is ever run
// against it in this package (this store has no query API, by design); it
// exists so the exact same subcollection path the Angular client builds
// (Task 8) has one Go-side definition to be checked against, rather than
// being redefined a second time with a chance to drift.
func noticesCollectionRef(spaceID string) dal.CollectionRef {
	spaceKey := record.NewKeyWithID(spacesCollection, spaceID)
	moduleKey := record.NewKeyWithParentAndID(spaceKey, extCollection, moduleID)
	return dal.NewCollectionRef(noticesCollection, "", moduleKey)
}

// Store persists NoticeBoard.cc's own notices. It never lists: every method
// addresses one document by key (spaceID, noticeID).
type Store struct {
	db dal.DB
}

// NewStore returns a Store backed by the given dalgo database.
func NewStore(db dal.DB) *Store {
	return &Store{db: db}
}

// GetNotice reads one notice. The returned error satisfies
// github.com/dal-go/record.IsNotFound when no notice exists at that key.
func (s *Store) GetNotice(ctx context.Context, spaceID, noticeID string) (*models4communitycentrum.NoticeDbo, error) {
	dbo := new(models4communitycentrum.NoticeDbo)
	err := s.db.RunReadonlyTransaction(ctx, func(ctx context.Context, tx dal.ReadTransaction) error {
		rec := record.NewRecordWithData(noticeKey(spaceID, noticeID), dbo)
		if err := tx.Get(ctx, rec); err != nil {
			return err
		}
		if !rec.Exists() {
			return fmt.Errorf("notice %s/%s: %w", spaceID, noticeID, record.ErrRecordNotFound)
		}
		return nil
	})
	if err != nil {
		return nil, fmt.Errorf("failed to read notice: %w", err)
	}
	return dbo, nil
}

// PutNotice creates or fully overwrites a notice at (spaceID, noticeID) in
// one transaction, with no read first. facade4communitycentrum.CreateNotice
// goes through UpdateNotice instead (its mutate callback can tell create from
// edit via the exists flag), so every facade write shares the same single
// transactional core; PutNotice remains as this store's direct create/replace
// primitive for any future caller that has no need for that distinction.
func (s *Store) PutNotice(ctx context.Context, spaceID, noticeID string, dbo *models4communitycentrum.NoticeDbo) error {
	return s.db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		rec := record.NewRecordWithData(noticeKey(spaceID, noticeID), dbo)
		if err := tx.Set(ctx, rec); err != nil {
			return fmt.Errorf("failed to persist notice: %w", err)
		}
		return nil
	})
}

// NoticeMutator receives the notice currently stored at (spaceID, noticeID)
// -- a zero-value *NoticeDbo with exists=false if nothing is stored yet --
// and returns the value UpdateNotice should write, or an error to abort the
// transaction with NOTHING written.
type NoticeMutator func(current *models4communitycentrum.NoticeDbo, exists bool) (*models4communitycentrum.NoticeDbo, error)

// UpdateNotice reads a notice, applies mutate, and writes the result back --
// all inside ONE RunReadwriteTransaction. The read (tx.Get) is HOISTED above
// the write (tx.Set): dalgo2memory's strict, Firestore-emulating profile
// rejects a read issued after a write within the same transaction
// (ErrReadAfterWriteInTransaction), so this ordering is structural, not
// stylistic -- see TestStore_UpdateNotice_HoistsTheReadAboveTheWrite.
func (s *Store) UpdateNotice(ctx context.Context, spaceID, noticeID string, mutate NoticeMutator) (*models4communitycentrum.NoticeDbo, error) {
	var result *models4communitycentrum.NoticeDbo
	err := s.db.RunReadwriteTransaction(ctx, func(ctx context.Context, tx dal.ReadwriteTransaction) error {
		current := new(models4communitycentrum.NoticeDbo)
		rec := record.NewRecordWithData(noticeKey(spaceID, noticeID), current)
		var exists bool
		if err := tx.Get(ctx, rec); err != nil { // hoisted: before any tx.Set below
			if !record.IsNotFound(err) {
				return fmt.Errorf("failed to read notice before update: %w", err)
			}
			exists = false
		} else {
			exists = rec.Exists()
		}

		updated, err := mutate(current, exists)
		if err != nil {
			return err
		}

		updatedRec := record.NewRecordWithData(noticeKey(spaceID, noticeID), updated)
		if err := tx.Set(ctx, updatedRec); err != nil {
			return fmt.Errorf("failed to persist updated notice: %w", err)
		}
		result = updated
		return nil
	})
	if err != nil {
		return nil, err
	}
	return result, nil
}
