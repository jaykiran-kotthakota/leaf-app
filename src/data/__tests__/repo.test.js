import AsyncStorage from '@react-native-async-storage/async-storage';
import { createRepo } from '../repo';
import { createSaver } from '../saver';
import { makeNote } from '../../core/model';

let repo;
beforeEach(async () => {
  await AsyncStorage.clear();
  repo = createRepo();
});

test('save and read back; tombstones hidden', async () => {
  const n = makeNote({ body: 'hello' });
  await repo.save(n);
  expect((await repo.get(n.id)).body).toBe('hello');
  await repo.remove(n.id);
  expect(await repo.all()).toEqual([]);
});

test('destructive save refused unless forced', async () => {
  const n = makeNote({ body: 'a long note with plenty of words in it' });
  await repo.save(n);
  expect(await repo.save({ ...n, body: '' })).toEqual({ saved: false, reason: 'destructive' });
  expect((await repo.get(n.id)).body).toMatch(/long note/);
  expect(await repo.save({ ...n, body: '' }, { force: true })).toEqual({ saved: true });
});

test('revisions capped at 50, oldest dropped', async () => {
  const n = makeNote({ body: 'v0' });
  let clock = Date.parse('2026-11-04T00:00:00Z');
  const now = () => new Date((clock += 61000));
  for (let i = 0; i < 55; i++) await repo.save({ ...n, body: `v${i}` }, { now: now() });
  const revs = await repo.revisions(n.id);
  expect(revs).toHaveLength(50);
  expect(revs[0].body).toBe('v5');
  expect(revs[49].body).toBe('v54');
});

test('restore brings back an old body and records a revision', async () => {
  const n = makeNote({ body: 'first' });
  await repo.save(n, { now: new Date('2026-11-04T00:00:00Z') });
  await repo.save({ ...n, body: 'second' }, { now: new Date('2026-11-04T00:05:00Z') });
  await repo.restore(n.id, '2026-11-04T00:00:00.000Z', { now: new Date('2026-11-04T00:06:00Z') });
  expect((await repo.get(n.id)).body).toBe('first');
  expect((await repo.revisions(n.id)).map((r) => r.body)).toEqual(['first', 'second', 'first']);
});

test('concurrent saves lose nothing', async () => {
  await Promise.all(Array.from({ length: 10 }, (_, i) => repo.save(makeNote({ body: `n${i}` }))));
  expect(await repo.all()).toHaveLength(10);
});

test('saver: flush writes the pending debounced body immediately', async () => {
  const saver = createSaver(repo, 400);
  const n = makeNote({ body: 'draft' });
  saver.schedule(n);
  expect(await repo.get(n.id)).toBeNull();
  await saver.flush();
  expect((await repo.get(n.id)).body).toBe('draft');
});

test('100 KB note saves fast', async () => {
  const n = makeNote({ body: 'word '.repeat(20000) + 'needle' });
  const t0 = Date.now();
  await repo.save(n);
  expect(Date.now() - t0).toBeLessThan(50);
});

test('settings default openToCapture true', async () => {
  expect((await repo.settings()).openToCapture).toBe(true);
});
