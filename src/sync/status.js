import { relativeTime } from '../components/NoteRow';

/** What the Settings sync light says. `notes` are live local notes (with device-only sync fields). */
export function syncSummary({ notes, connected, lastSyncedAt = null, now = new Date() }) {
  const tooLarge = notes.filter((n) => n.syncError === 'too_large').length;
  const pending = notes.filter((n) => n.syncError !== 'too_large' && (n.body || '').trim() !== '' && n.body !== n.syncedBody).length;
  if (!connected) return { state: 'local', label: 'This phone only', pending: 0, tooLarge: 0 };
  const parts = [];
  if (tooLarge) parts.push(`${tooLarge} note${tooLarge === 1 ? '' : 's'} too large to sync`);
  if (pending) parts.push(`${pending} waiting`);
  const when = lastSyncedAt ? relativeTime(lastSyncedAt, now) : null;
  if (!parts.length) return { state: 'ok', label: when ? `Synced · ${when}` : 'Syncing…', pending, tooLarge };
  if (when) parts.push(`last synced ${when}`);
  return { state: tooLarge ? 'error' : 'pending', label: parts.join(' · '), pending, tooLarge };
}
