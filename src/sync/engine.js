import { mergeAll, toRemote } from './merge';

/** Firestore docs max out at 1 MiB; keep a margin for the other fields. */
export const MAX_SYNC_BYTES = 900_000;

export function utf8Bytes(s = '') {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c < 0xdc00) { n += 4; i++; } else n += 3;
  }
  return n;
}

const tooLarge = (n) => !n.deleted && utf8Bytes(n.body) > MAX_SYNC_BYTES;
// The open-to-capture blank note (or any never-synced empty note) stays on the device.
const emptyNew = (n, remoteDoc) => !n.deleted && !(n.body || '').trim() && !remoteDoc && n.syncedBody === undefined;

/**
 * @typedef {{
 *   pull(): Promise<Record<string, object>>,
 *   push(notes: object[]): Promise<void>,
 *   subscribe(cb: (map: Record<string, object>) => void): () => void,
 * }} Remote
 */

/**
 * Two-way sync between the local repo and a Remote. Local stays the source of truth for the UI:
 * remote snapshots are three-way merged in, local writes are pushed (debounced). Offline failures
 * are retried on the next write or snapshot. Returns { stop, flush }.
 */
export async function startSync({ repo, remote, onChange = () => {}, debounceMs = 1000 }) {
  const dirty = new Set();
  let timer = null;
  let running = Promise.resolve();
  const serial = (fn) => (running = running.then(fn).catch((e) => console.warn('sync', e?.code || e)));

  const send = async (docs) => {
    if (docs.length) await remote.push(docs.map(toRemote));
    docs.forEach((d) => dirty.delete(d.id));
    await repo.markSynced(docs);
    onChange();
  };

  const reconcile = async (remoteMap) => {
    const big = [];
    const canPush = (note, local, remoteDoc) => {
      if (tooLarge(note)) { big.push(note.id); return false; }
      return !emptyNew({ ...note, syncedBody: local?.syncedBody }, remoteDoc);
    };
    const toPush = await repo.mergeRemote(remoteMap, (l, r) => mergeAll(l, r, new Date(), canPush));
    if (big.length) await repo.markTooLarge(big);
    await send(toPush);
  };

  const pushDirty = async () => {
    const ids = [...dirty];
    if (!ids.length) return;
    const raw = await repo.raw();
    const docs = ids.map((id) => raw[id]).filter(Boolean);
    const big = docs.filter(tooLarge);
    if (big.length) {
      await repo.markTooLarge(big.map((d) => d.id));
      big.forEach((d) => dirty.delete(d.id));
      onChange();
    }
    const skip = new Set(big);
    docs.filter((d) => emptyNew(d)).forEach((d) => { skip.add(d); dirty.delete(d.id); });
    await send(docs.filter((d) => !skip.has(d)));
  };

  const offWrite = repo.onWrite((ids) => {
    ids.filter((id) => id !== 'settings').forEach((id) => dirty.add(id));
    clearTimeout(timer);
    timer = setTimeout(() => serial(pushDirty), debounceMs);
  });

  await serial(async () => reconcile(await remote.pull()));
  const offRemote = remote.subscribe((map) => serial(() => reconcile(map)));

  return {
    stop() {
      clearTimeout(timer);
      offWrite();
      offRemote();
    },
    /** Push pending writes now and wait for in-flight work (tests, app background). */
    async flush() {
      clearTimeout(timer);
      await serial(pushDirty);
      await running;
    },
  };
}
