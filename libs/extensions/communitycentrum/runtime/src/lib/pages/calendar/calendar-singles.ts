import type { IHappeningContext, IDateTime } from '@sneat/extension-calendarius-contract';

// Pure, framework-free helpers for the "upcoming singles" list — no Intl/locale
// calls here (those live in the component, which is reactive to the language
// switcher); this file only orders and extracts data.

/** Sortable key: dated slots sort first by date+time; an undated happening
 * (e.g. a title-only planned event) sorts after every dated one. */
function earliestStartKey(happening: IHappeningContext): string {
  const slot = earliestSingleSlot(happening);
  return slot?.date ? `${slot.date}T${slot.time ?? '00:00'}` : '￿';
}

/** Upcoming singles, earliest first. Undated happenings sort last. */
export function sortUpcomingSingles(
  happenings: readonly IHappeningContext[],
): readonly IHappeningContext[] {
  return [...happenings].sort((a, b) =>
    earliestStartKey(a).localeCompare(earliestStartKey(b)),
  );
}

/** The earliest dated slot on a single happening, or undefined if none of its
 * slots carry a date (a title-only planned event has no slots at all). */
export function earliestSingleSlot(
  happening: IHappeningContext,
): IDateTime | undefined {
  const dated = Object.values(happening.brief?.slots ?? {})
    .map((slot) => slot.start)
    .filter((start): start is IDateTime => !!start?.date);
  if (!dated.length) {
    return undefined;
  }
  return dated.sort((a, b) =>
    `${a.date}T${a.time ?? ''}`.localeCompare(`${b.date}T${b.time ?? ''}`),
  )[0];
}

/** Parses a `slots[].start` (date + optional "HH:MM" time) into a real Date
 * for locale formatting. Returns undefined for missing/malformed input rather
 * than an "Invalid Date" reaching the template. */
export function parseSlotStart(start?: IDateTime): Date | undefined {
  if (!start?.date || !/^\d{4}-\d{2}-\d{2}$/.test(start.date)) {
    return undefined;
  }
  const time = start.time && /^\d{2}:\d{2}$/.test(start.time) ? start.time : '00:00';
  const date = new Date(`${start.date}T${time}:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Parses a bare "HH:MM" slot time onto a fixed reference date (UTC), for
 * locale-formatting a recurring slot's time of day with no date attached. */
export function parseTimeOfDay(time?: string): Date | undefined {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) {
    return undefined;
  }
  const [hours, minutes] = time.split(':').map(Number);
  if (hours > 23 || minutes > 59) {
    return undefined;
  }
  return new Date(Date.UTC(2024, 0, 1, hours, minutes));
}
