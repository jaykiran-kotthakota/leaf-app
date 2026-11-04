const DAY = 86400000;
export const ARCHIVE_AFTER_DAYS = 90;
const MIN_AGE_DAYS = 14;
const COOLDOWN_DAYS = 30;
export const PICKS = 3;

// FNV-1a: a stable pseudo-random order per (day, note) so picks don't change during the day.
function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const lastTouched = (n) => Math.max(Date.parse(n.updatedAt), Date.parse(n.openedAt || n.updatedAt));

/**
 * Three older notes to look at again today.
 * @param {Record<string, string>} shownLog  noteId → 'YYYY-MM-DD' it was last resurfaced
 */
export function pickResurface(notes, day, shownLog) {
  const today = Date.parse(`${day}T12:00:00Z`);
  return notes
    .filter((n) => !n.deleted && !n.pinned && n.body.trim())
    .filter((n) => today - Date.parse(n.createdAt) >= MIN_AGE_DAYS * DAY)
    .filter((n) => !shownLog[n.id] || today - Date.parse(`${shownLog[n.id]}T12:00:00Z`) >= COOLDOWN_DAYS * DAY || shownLog[n.id] === day)
    .sort((a, b) => hash(day + a.id) - hash(day + b.id))
    .slice(0, PICKS);
}

/** Notes nobody has edited or opened for 90 days (still searchable once archived). */
export function autoArchive(notes, now) {
  return notes
    .filter((n) => !n.deleted && !n.pinned && !n.archived)
    .filter((n) => now - lastTouched(n) >= ARCHIVE_AFTER_DAYS * DAY)
    .map((n) => n.id);
}
