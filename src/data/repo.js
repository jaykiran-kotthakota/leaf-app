import AsyncStorage from '@react-native-async-storage/async-storage';
import { MAX_REVISIONS, shouldSnapshot, isDestructive } from '../core/revisions';

const NOTES = 'leaf.notes';
const SETTINGS = 'leaf.settings';
const revKey = (id) => `leaf.revisions.${id}`;
// Android AsyncStorage rows are ~2 MB max; keep each note's history well under that.
const MAX_REVISION_BYTES = 1_000_000;

export const DEFAULT_SETTINGS = { openToCapture: true };

// UI, debounced saver and (later) sync all write here; serialize read-modify-write.
let lock = Promise.resolve();
const exclusive = (fn) => {
  const run = lock.then(fn, fn);
  lock = run.catch(() => {});
  return run;
};

/** Local-first note store with per-note revision history. Deletes leave tombstones for sync. */
export function createRepo(storage = AsyncStorage) {
  const read = async (key, fallback) => {
    try {
      const raw = await storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => storage.setItem(key, JSON.stringify(value));
  const listeners = new Set();
  const emit = (ids) => listeners.forEach((fn) => fn(ids));

  const pushRevision = async (id, body, now, force = false) => {
    const revs = await read(revKey(id), []);
    if (!force && !shouldSnapshot(revs[revs.length - 1] || null, body, now)) return;
    const kept = [...revs, { at: now.toISOString(), body }].slice(-MAX_REVISIONS);
    while (kept.length > 1 && JSON.stringify(kept).length > MAX_REVISION_BYTES) kept.shift();
    await write(revKey(id), kept);
  };

  return {
    async all() {
      return Object.values(await read(NOTES, {})).filter((n) => !n.deleted);
    },
    async get(id) {
      const n = (await read(NOTES, {}))[id];
      return n && !n.deleted ? n : null;
    },
    raw() {
      return read(NOTES, {});
    },
    /** @returns {Promise<{saved: boolean, reason?: 'destructive'}>} */
    async save(note, { force = false, now = new Date() } = {}) {
      const res = await exclusive(async () => {
        const map = await read(NOTES, {});
        const prev = map[note.id];
        if (prev && !force && isDestructive(prev.body, note.body)) return { saved: false, reason: 'destructive' };
        // Body saves never overwrite metadata (pin/archive/openedAt) changed since the caller's snapshot.
        map[note.id] = prev ? { ...prev, body: note.body, updatedAt: now.toISOString() } : { ...note, updatedAt: now.toISOString() };
        await write(NOTES, map);
        await pushRevision(note.id, note.body, now);
        return { saved: true };
      });
      if (res.saved) emit([note.id]);
      return res;
    },
    /** Update metadata (pin/archive/openedAt) without touching updatedAt or revisions. */
    async patch(id, fields) {
      await exclusive(async () => {
        const map = await read(NOTES, {});
        if (!map[id]) return;
        map[id] = { ...map[id], ...fields, metaUpdatedAt: new Date().toISOString() };
        await write(NOTES, map);
      });
      emit([id]);
    },
    revisions(id) {
      return read(revKey(id), []);
    },
    async restore(id, at, { now = new Date() } = {}) {
      await exclusive(async () => {
        const rev = (await read(revKey(id), [])).find((r) => r.at === at);
        const map = await read(NOTES, {});
        if (!rev || !map[id]) return;
        map[id] = { ...map[id], body: rev.body, updatedAt: now.toISOString() };
        await write(NOTES, map);
        await pushRevision(id, rev.body, now, true);
      });
      emit([id]);
    },
    async remove(id) {
      await exclusive(async () => {
        const map = await read(NOTES, {});
        map[id] = { id, deleted: true, body: '', updatedAt: new Date().toISOString() };
        await write(NOTES, map);
        await storage.removeItem?.(revKey(id));
      });
      emit([id]);
    },
    async importMany(notes) {
      await exclusive(async () => {
        const map = await read(NOTES, {});
        notes.forEach((n) => { map[n.id] = n; });
        await write(NOTES, map);
      });
      emit(notes.map((n) => n.id));
    },
    /** Merge a remote snapshot under the lock; returns the docs to push. Emits nothing (no push loop). */
    async mergeRemote(remoteMap, mergeAll) {
      const toPush = await exclusive(async () => {
        const { merged, toPush: out } = mergeAll(await read(NOTES, {}), remoteMap);
        await write(NOTES, merged);
        return out;
      });
      return toPush;
    },
    /** After a push: record the pushed body as the sync base (only if it hasn't changed since). */
    markSynced(docs) {
      if (!docs.length) return Promise.resolve();
      return exclusive(async () => {
        const map = await read(NOTES, {});
        docs.forEach((d) => {
          const cur = map[d.id];
          if (!cur || cur.body !== d.body) return;
          const { syncError, ...rest } = cur;
          map[d.id] = { ...rest, syncedBody: d.body };
        });
        await write(NOTES, map);
      });
    },
    markTooLarge(ids) {
      return exclusive(async () => {
        const map = await read(NOTES, {});
        ids.forEach((id) => { if (map[id]) map[id] = { ...map[id], syncError: 'too_large' }; });
        await write(NOTES, map);
      });
    },
    /** Forget every note on this device (Google sign-out on a shared device). */
    clearNotes() {
      return exclusive(async () => {
        const ids = Object.keys(await read(NOTES, {}));
        await write(NOTES, {});
        await Promise.all(ids.map((id) => storage.removeItem?.(revKey(id))));
      }).then(() => emit([]));
    },
    async settings() {
      return { ...DEFAULT_SETTINGS, ...(await read(SETTINGS, {})) };
    },
    saveSettings(patch) {
      return exclusive(async () => write(SETTINGS, { ...DEFAULT_SETTINGS, ...(await read(SETTINGS, {})), ...patch }));
    },
    onWrite(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export const repo = createRepo();
