package models4communitycentrum

// This file holds NoticeBoard.cc's thin, read-only VIEW of two ToGethered
// concepts — regular notices and regular activities. NoticeBoard does NOT own a
// schema for these: ToGethered's models4togd already models `regularNotices`
// (a notice attached to a recurring occurrence) and `regularActivities` +
// `regularOccurrences` (a recurring activity and its expanded instances). See
// the GameTable↔NoticeBoard coordination doc §3.1.
//
// These local view types exist ONLY so the reader ports (ports4communitycentrum)
// can return data WITHOUT this module importing togethered/backend's DAL or
// DBOs. The host adapter reads ToGethered and maps its records into these
// primitives. Keep them minimal — presentation, not storage.

// NoticeView is NoticeBoard's read view of a ToGethered regular notice —
// a note pinned to a recurring occurrence (models4togd.RegularOccurrenceNoticeDbo
// / regularNotices collection). It carries only what a community notice board
// renders.
type NoticeView struct {
	// HappeningID is the recurring happening the notice is attached to.
	HappeningID string `json:"happeningID"`
	// Date is the occurrence date (yyyy-mm-dd) the notice concerns.
	Date string `json:"date"`
	// Title is the human-facing notice heading.
	Title string `json:"title,omitempty"`
	// Body is the notice text.
	Body string `json:"body,omitempty"`
}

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
