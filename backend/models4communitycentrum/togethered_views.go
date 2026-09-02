package models4communitycentrum

// This file holds NoticeBoard.cc's thin, read-only VIEW of a ToGethered
// concept — regular activities. NoticeBoard does NOT own a schema for these:
// ToGethered's models4togd already models `regularActivities` +
// `regularOccurrences` (a recurring activity and its expanded instances). See
// the GameTable↔NoticeBoard coordination doc §3.1.
//
// This local view type exists ONLY so the reader port (ports4communitycentrum)
// can return data WITHOUT this module importing togethered/backend's DAL or
// DBOs. The host adapter reads ToGethered and maps its records into this
// primitive. Keep it minimal — presentation, not storage.
//
// There is deliberately no NoticeView here. ToGethered's `regularNotices`
// collection (models4togd.RegularOccurrenceNoticeDbo) is NOT notice content —
// it is a per-(happeningID, date, userID) idempotency receipt ("this member
// has already been sent the occurrence notice"), holding only
// HappeningID/Date/UserID/IntentID/CreatedAt. It has no Title or Body to
// project, so an honest NoticeBoard notice-board view cannot be built on top
// of it. A real notices feature needs its own NoticeBoard-owned model
// (planned separately); see NoticeBoard.cc.md in backstage.

// ActivityView is NoticeBoard's read view of a ToGethered regular activity —
// a recurring community activity (models4togd.RegularActivity), which IS a
// Calendarius recurring happening with a ToGethered overlay. It carries only
// what a centre's weekly timetable renders.
type ActivityView struct {
	// HappeningID is the recurring happening's id.
	HappeningID string `json:"happeningID"`
	// Title is the activity name shown on the timetable.
	Title string `json:"title"`
	// Active reports whether the activity is currently running (not cancelled).
	Active bool `json:"active"`
	// MembersCount is the number of regulars, for a quick "N members" badge.
	MembersCount int `json:"membersCount,omitempty"`
}
