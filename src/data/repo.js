import AsyncStorage from '@react-native-async-storage/async-storage';
import { MAX_REVISIONS, shouldSnapshot, isDestructive } from '../core/revisions';

const NOTES = 'leaf.notes';
const SETTINGS = 'leaf.settings';
const revKey = (id) => `leaf.revisions.${id}`;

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
    await write(revKey(id), [...revs, { at: now.toISOString(), body }].slice(-MAX_REVISIONS));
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
        map[note.id] = { ...note, updatedAt: now.toISOString() };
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
        map[id] = { ...map[id], ...fields };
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
