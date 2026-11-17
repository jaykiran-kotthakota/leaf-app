import { deriveTitle } from '../core/derive';
import { collectTasks } from '../notify/tasks';

/** Widgets show at most this many rows, then "+N more". */
export const MAX_ROWS = 6;

const live = (notes) => (notes || []).filter((n) => n && !n.deleted && !n.archived);
const byUpdated = (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '');

function preview(body) {
  const lines = (body || '').split('\n').filter((l) => l.trim());
  return (lines[1] || '').replace(/^\s*(#{1,6}\s+|[-*]\s+\[[ xX]\]\s+|[-*]\s+)/, '').trim().slice(0, 120);
}

function ago(iso, now) {
  const mins = Math.max(0, Math.round((now - new Date(iso)) / 60000));
  if (!Number.isFinite(mins)) return '';
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  if (mins < 60 * 24) return `${Math.floor(mins / 60)}h`;
  if (mins < 60 * 24 * 7) return `${Math.floor(mins / 1440)}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const page = (all) => ({ items: all.slice(0, MAX_ROWS), more: Math.max(0, all.length - MAX_ROWS), empty: all.length === 0 });

/** Recent notes: pinned first, then most recently updated. */
export function recentNotesWidgetData(notes, now) {
  const sorted = live(notes).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || byUpdated(a, b));
  return page(sorted.map((n) => ({
    id: n.id,
    title: deriveTitle(n.body) || 'Untitled',
    preview: preview(n.body),
    updatedLabel: ago(n.updatedAt, now),
    pinned: !!n.pinned,
  })));
}

/** Quick capture: note count and the latest note's title. */
export function quickNoteWidgetData(notes) {
  const sorted = live(notes).sort(byUpdated);
  return { count: sorted.length, lastTitle: sorted.length ? deriveTitle(sorted[0].body) || 'Untitled' : null };
}

/** Open tasks: overdue, today, upcoming, then anytime. `text` is the raw line text, for matching on tick. */
export function tasksWidgetData(notes, now, tz) {
  const g = collectTasks(live(notes), now, tz);
  const row = (overdue) => (t) => ({
    noteId: t.noteId,
    line: t.line,
    text: t.text,
    label: t.title,
    title: t.noteTitle || 'Untitled',
    dueLabel: t.at ? t.at.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: tz }) : null,
    overdue,
  });
  return page([...g.overdue.map(row(true)), ...g.today.map(row(false)), ...g.upcoming.map(row(false)), ...g.someday.map(row(false))]);
}
