import AsyncStorage from '@react-native-async-storage/async-storage';
import { createRepo } from '../repo';
import { makeNote } from '../../core/model';
import { onEnterPin } from '../../core/dates';
import { syncIfAllowed } from '../../notify/tasks';

let repo;
beforeEach(async () => {
  await AsyncStorage.clear();
  repo = createRepo();
});

test('I1/I2: a body save from a stale snapshot keeps pin/archive/openedAt set since', async () => {
  const n = makeNote({ body: 'hello there' });
  await repo.save(n);
  await repo.patch(n.id, { pinned: true, archived: true, openedAt: '2026-11-04T12:00:00.000Z' });
  await repo.save({ ...n, body: 'hello there, edited' }); // stale snapshot: pinned false, archived false
  expect(await repo.get(n.id)).toMatchObject({ body: 'hello there, edited', pinned: true, archived: true, openedAt: '2026-11-04T12:00:00.000Z' });
});

test('I3: Enter pins only the finished line and the cursor stays on the new line', () => {
  const tz = 'UTC';
  const now = new Date('2026-11-04T10:00:00Z');
  const before = '- [ ] old next friday 5pm\n- [ ] call bank tomorrow 5pm\n- [ ] ';
  const cursor = before.length;
  const res = onEnterPin(before, cursor, now, tz);
  expect(res.text).toBe('- [ ] old next friday 5pm\n- [ ] call bank @2026-11-05 17:00\n- [ ] ');
  expect(res.text.slice(0, res.cursor).endsWith('- [ ] ')).toBe(true);
  expect(res.cursor).toBe(res.text.length);
});

test('I4: background sync never prompts for permission', async () => {
  const adapter = { hasPermission: jest.fn(async () => false), ensurePermission: jest.fn(), pendingKeys: async () => [], schedule: jest.fn(), cancel: jest.fn() };
  await syncIfAllowed(adapter, [{ key: 'k', fireAt: new Date() }]);
  expect(adapter.ensurePermission).not.toHaveBeenCalled();
  expect(adapter.schedule).not.toHaveBeenCalled();
});

test('I5: revisions are capped by size, and deleting a note drops its history', async () => {
  const n = makeNote({ body: 'x' });
  let clock = Date.parse('2026-11-04T00:00:00Z');
  for (let i = 0; i < 20; i++) await repo.save({ ...n, body: `${i}`.padEnd(100_000, 'z') }, { now: new Date((clock += 61000)) });
  const revs = await repo.revisions(n.id);
  expect(JSON.stringify(revs).length).toBeLessThanOrEqual(1_000_000);
  expect(revs.at(-1).body.startsWith('19')).toBe(true);
  await repo.remove(n.id);
  expect(await repo.revisions(n.id)).toEqual([]);
});
