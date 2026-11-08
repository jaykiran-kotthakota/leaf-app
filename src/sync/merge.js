import { makeNote } from '../core/model';

const META = ['pinned', 'archived', 'openedAt'];
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Append a suffix to the note's first line (its derived title). */
function retitle(body, suffix) {
  const nl = body.indexOf('\n');
  return nl === -1 ? `${body}${suffix}` : `${body.slice(0, nl)}${suffix}${body.slice(nl)}`;
}

/** The copy that goes to the server: `syncedBody` is this device's bookkeeping only. */
export function toRemote(note) {
  const { syncedBody, syncError, ...rest } = note;
  return rest;
}

const synced = (n) => ({ ...n, syncedBody: n.body });

/**
 * Three-way merge of one note against `local.syncedBody` (the body as of the last sync).
 * Never drops text: when both sides changed, remote wins in place and local becomes a new note.
 * @returns {{ note: object, conflictCopy: object|null }}
 */
export function mergeNote(local, remote, now = new Date()) {
  if (!local) return { note: synced(remote), conflictCopy: null };
  // Not on the server yet: the sync base is only set once a push succeeds (repo.markSynced).
  if (!remote) return { note: local, conflictCopy: null };

  const lt = local.updatedAt || '';
  const rt = remote.updatedAt || '';
  if (local.deleted || remote.deleted) {
    let winner;
    if (lt === rt) winner = local.deleted ? local : remote;
    else winner = lt > rt ? local : remote;
    return { note: synced(toRemote(winner)), conflictCopy: null };
  }

  const base = local.syncedBody;
  const localChanged = base === undefined ? true : local.body !== base;
  const remoteChanged = base === undefined ? true : remote.body !== base;
  let body;
  let updatedAt;
  let conflictCopy = null;
  let pendingPush = false;
  if (local.body === remote.body) {
    body = remote.body;
    updatedAt = lt > rt ? lt : rt;
  } else if (localChanged && !remoteChanged) {
    body = local.body;
    updatedAt = lt;
    pendingPush = true; // keep the old base until the push succeeds
  } else if (!localChanged) {
    body = remote.body;
    updatedAt = rt;
  } else {
    body = remote.body;
    updatedAt = rt;
    conflictCopy = synced(makeNote({ body: retitle(local.body, ` (conflict copy, ${ymd(now)})`), pinned: false }));
    delete conflictCopy.syncedBody; // a brand-new local note: pushed on this sync
  }

  const metaSrc = (local.metaUpdatedAt || '') > (remote.metaUpdatedAt || '') ? local : remote;
  const meta = Object.fromEntries(META.map((k) => [k, metaSrc[k]]));
  const note = { ...toRemote(remote), ...meta, metaUpdatedAt: metaSrc.metaUpdatedAt, body, updatedAt, syncedBody: pendingPush ? base : body };
  if (note.metaUpdatedAt === undefined) delete note.metaUpdatedAt;
  return { note, conflictCopy };
}

// Key-order independent comparison (Firestore doesn't preserve field order).
const stable = (v) => (Array.isArray(v) ? v.map(stable)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => [k, stable(v[k])]))
    : v);
const sameDoc = (a, b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));

/**
 * Merge whole collections. `toPush` holds remote-shaped docs the server doesn't already have
 * verbatim; `conflicts` are new conflict-copy notes (also in `merged` and `toPush`).
 */
export function mergeAll(localMap, remoteMap, now = new Date(), canPush = () => true) {
  const merged = {};
  const toPush = [];
  const conflicts = [];
  for (const id of new Set([...Object.keys(localMap), ...Object.keys(remoteMap)])) {
    const { note, conflictCopy } = mergeNote(localMap[id], remoteMap[id], now);
    merged[id] = note;
    if (!remoteMap[id] || !sameDoc(toRemote(note), remoteMap[id])) {
      // Held back (too large, empty): keep the old sync base so the next merge still sees a local change.
      if (canPush(note, localMap[id], remoteMap[id])) toPush.push(toRemote(note));
      else merged[id] = { ...note, syncedBody: localMap[id]?.syncedBody, ...(localMap[id]?.syncError ? { syncError: localMap[id].syncError } : {}) };
    }
    if (conflictCopy) {
      merged[conflictCopy.id] = conflictCopy;
      conflicts.push(conflictCopy);
      if (canPush(conflictCopy, undefined, undefined)) toPush.push(toRemote(conflictCopy));
      else merged[conflictCopy.id] = conflictCopy;
    }
  }
  return { merged, toPush, conflicts };
}
