import { deriveTasks } from './derive';
import { deviceTz } from './model';

const initialsOf = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'Y';

/** What the Profile screen shows. Signed-out and anonymous users are "local" (this phone only). */
export function profileSummary({ user, displayName, notes, now = new Date() }) {
  const google = !!user && !user.isAnonymous;
  const name = (displayName || '').trim() || (google && user.displayName) || 'You';
  const live = notes.filter((n) => !n.deleted);
  const created = google && user.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toISOString()
    : live.map((n) => n.createdAt).filter(Boolean).sort()[0] || null;
  const tasksOpen = live.reduce((sum, n) => sum + deriveTasks(n.body, now, deviceTz()).filter((t) => !t.done).length, 0);
  return {
    name,
    email: google ? user.email || null : null,
    photo: google ? user.photoURL || null : null,
    method: google ? 'google' : 'local',
    initials: initialsOf(name),
    memberSince: created,
    counts: { notes: live.length, tasksOpen },
  };
}
