import { deriveTasks, deriveTitle } from '../core/derive';
import { resolveLocal, localString } from '../core/time';

// iOS keeps at most 64 pending local notifications; same headroom as Nudge.
export const ALERT_BUDGET = 60;

/** Every checklist item across notes, grouped for the Tasks tab. */
export function collectTasks(notes, now, tz) {
  const today = localString(now, tz).slice(0, 10);
  const g = { overdue: [], today: [], upcoming: [], someday: [] };
  for (const n of notes) {
    if (n.deleted) continue;
    for (const t of deriveTasks(n.body, now, tz)) {
      if (t.done) continue;
      const item = { ...t, noteId: n.id, noteTitle: deriveTitle(n.body), at: t.dueLocal ? resolveLocal(t.dueLocal, tz) : null };
      if (!item.at) g.someday.push(item);
      else if (item.at <= now) g.overdue.push(item);
      else if (t.dueLocal.slice(0, 10) === today) g.today.push(item);
      else g.upcoming.push(item);
    }
  }
  const byAt = (a, b) => a.at - b.at;
  g.overdue.sort(byAt);
  g.today.sort(byAt);
  g.upcoming.sort(byAt);
  return g;
}

/** One notification per open, future, dated task, soonest first, within the OS budget. */
export function taskAlerts(notes, now, tz) {
  const { today, upcoming } = collectTasks(notes, now, tz);
  return [...today, ...upcoming].slice(0, ALERT_BUDGET).map((t) => ({
    key: `${t.noteId}:${t.line}:${t.dueLocal}`,
    fireAt: t.at,
    title: t.title,
    body: t.noteTitle ? `From “${t.noteTitle}”` : 'From your notes',
    noteId: t.noteId,
  }));
}

/** Make the OS queue match `alerts` (same diff as Nudge's resync). */
export async function syncTaskNotifications(adapter, alerts) {
  const pending = await adapter.pendingKeys();
  const wanted = new Set(alerts.map((a) => a.key));
  const have = new Set(pending);
  const stale = pending.filter((k) => !wanted.has(k));
  const fresh = alerts.filter((a) => !have.has(a.key));
  for (const k of stale) await adapter.cancel(k).catch(() => {});
  for (const a of fresh) await adapter.schedule(a).catch(() => {});
  return { scheduled: fresh.length, cancelled: stale.length };
}

/** Background sync: only schedules when permission was already granted (never prompts). */
export async function syncIfAllowed(adapter, alerts) {
  if (!(await adapter.hasPermission())) return { scheduled: 0, cancelled: 0 };
  return syncTaskNotifications(adapter, alerts);
}
