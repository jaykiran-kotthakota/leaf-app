import { startSync } from '../engine';
import { createRepo } from '../../data/repo';
import { makeNote } from '../../core/model';

function memoryStorage() {
  const m = new Map();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); }, removeItem: async (k) => { m.delete(k); } };
}

function fakeRemote() {
  const store = {};
  const subs = new Set();
  const remote = {
    store,
    offline: false,
    profile: null,
    async pull() { if (remote.offline) throw new Error('offline'); return JSON.parse(JSON.stringify(store)); },
    async push(ns) {
      if (remote.offline) throw new Error('offline');
      ns.forEach((n) => { store[n.id] = JSON.parse(JSON.stringify(n)); });
      subs.forEach((cb) => cb(JSON.parse(JSON.stringify(store))));
    },
    subscribe(cb) { subs.add(cb); return () => subs.delete(cb); },
    async setProfile(p) { remote.profile = p; },
  };
  return remote;
}

const device = async (remote) => {
  const repo = createRepo(memoryStorage());
  const sync = await startSync({ repo, remote, onChange: () => {}, debounceMs: 0 });
  return { repo, sync };
};
const bodies = async (d) => (await d.repo.all()).map((n) => n.body).sort();

test('two devices converge after edits on each side', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  const B = await device(remote);
  await A.repo.save(makeNote({ body: 'from A' }));
  await A.sync.flush();
  await B.repo.save(makeNote({ body: 'from B' }));
  await B.sync.flush();
  await A.sync.flush();
  expect(await bodies(A)).toEqual(['from A', 'from B']);
  expect(await bodies(B)).toEqual(['from A', 'from B']);
});

test('sequential edits on two devices never make a false conflict copy', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  const B = await device(remote);
  const n = makeNote({ body: 'v1' });
  await A.repo.save(n);
  await A.sync.flush();
  await A.repo.save({ ...n, body: 'v2' });
  await A.sync.flush();
  await B.repo.save({ ...n, body: 'v3' });
  await B.sync.flush();
  await A.sync.flush();
  expect(await bodies(A)).toEqual(['v3']);
  expect(await bodies(B)).toEqual(['v3']);
});

test('a delete propagates', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  const B = await device(remote);
  const n = makeNote({ body: 'x' });
  await A.repo.save(n);
  await A.sync.flush();
  expect(await B.repo.all()).toHaveLength(1);
  await A.repo.remove(n.id);
  await A.sync.flush();
  expect(await B.repo.all()).toHaveLength(0);
});

test('an edit landing during a remote merge is not lost', async () => {
  const repo = createRepo(memoryStorage());
  let emit;
  const pushed = [];
  const remote = { pull: async () => ({}), push: async (ns) => pushed.push(...ns), subscribe: (cb) => { emit = cb; return () => {}; }, setProfile: async () => {} };
  const sync = await startSync({ repo, remote, debounceMs: 0 });
  emit({});
  await repo.save(makeNote({ body: 'mine' }));
  await sync.flush();
  expect((await repo.all()).map((x) => x.body)).toEqual(['mine']);
  expect(pushed.map((x) => x.body)).toContain('mine');
  sync.stop();
});

test('offline push is retried on the next write', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  remote.offline = true;
  await A.repo.save(makeNote({ body: 'offline' }));
  await A.sync.flush();
  expect(Object.keys(remote.store)).toHaveLength(0);
  remote.offline = false;
  await A.repo.save(makeNote({ body: 'online' }));
  await A.sync.flush();
  expect(Object.values(remote.store).map((n) => n.body).sort()).toEqual(['offline', 'online']);
});

test('a new empty note is never pushed', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  await A.repo.save(makeNote({ body: '' }));
  await A.sync.flush();
  expect(Object.keys(remote.store)).toHaveLength(0);
});

test('a 2 MB body is not pushed, gets syncError too_large and keeps its text', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  const big = makeNote({ body: 'x'.repeat(2_000_000) });
  await A.repo.save(big);
  await A.sync.flush();
  expect(remote.store[big.id]).toBeUndefined();
  const local = (await A.repo.raw())[big.id];
  expect(local.syncError).toBe('too_large');
  // a later remote snapshot must not overwrite the local text
  await remote.push([makeNote({ body: 'other' })]);
  await A.sync.flush();
  expect((await A.repo.get(big.id)).body.length).toBe(2_000_000);
});

test('pushed docs never carry device-only fields', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  const n = makeNote({ body: 'hi' });
  await A.repo.save(n);
  await A.sync.flush();
  expect(remote.store[n.id].syncedBody).toBeUndefined();
  expect(remote.store[n.id].syncError).toBeUndefined();
});

test('both devices edit offline: the conflict copy keeps the local text', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  const B = await device(remote);
  const n = makeNote({ body: 'base' });
  await A.repo.save(n);
  await A.sync.flush();
  remote.offline = true;
  await A.repo.save({ ...n, body: 'base A' });
  await B.repo.save({ ...n, body: 'base B' });
  await A.sync.flush();
  await B.sync.flush();
  remote.offline = false;
  await A.repo.save(makeNote({ body: 'nudge' })); // any write retries the push
  await A.sync.flush();
  await B.repo.save(makeNote({ body: 'nudge2' }));
  await B.sync.flush();
  await A.sync.flush();
  const all = await bodies(B);
  expect(all).toContain('base A');
  expect(all.some((b) => b.startsWith('base B (conflict copy'))).toBe(true);
  expect(await bodies(A)).toEqual(all);
});

test('an unsent local edit survives a failed push followed by a remote edit', async () => {
  const remote = fakeRemote();
  const A = await device(remote);
  const n = makeNote({ body: 'A' });
  await A.repo.save(n);
  await A.sync.flush();
  A.sync.stop(); // simulate the app being offline: edit locally, push fails
  remote.offline = true;
  await A.repo.save({ ...n, body: 'B' });
  const repoA = A.repo;
  const { mergeAll } = require('../merge');
  await repoA.mergeRemote(JSON.parse(JSON.stringify(remote.store)), (l, r) => mergeAll(l, r));
  remote.offline = false;
  remote.store[n.id] = { ...remote.store[n.id], body: 'C', updatedAt: new Date(Date.now() + 1000).toISOString() };
  await repoA.mergeRemote(JSON.parse(JSON.stringify(remote.store)), (l, r) => mergeAll(l, r));
  const all = (await repoA.all()).map((x) => x.body);
  expect(all).toContain('C');
  expect(all.some((b) => b.startsWith('B (conflict copy'))).toBe(true);
});
