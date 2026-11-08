import { mergeNote, mergeAll } from '../merge';

const now = new Date(2026, 10, 8, 12, 0);
const base = { id: 'n', body: 'hello', syncedBody: 'hello', pinned: false, archived: false, createdAt: 'c', updatedAt: '2026-11-01T00:00:00.000Z', openedAt: 'o', metaUpdatedAt: '2026-11-01T00:00:00.000Z' };
const remoteOf = (f) => { const { syncedBody, ...r } = { ...base, ...f }; return r; };

test('only local changed: local wins', () => {
  const { note, conflictCopy } = mergeNote({ ...base, body: 'hello world', updatedAt: '2026-11-02T00:00:00.000Z' }, remoteOf({}), now);
  expect(note.body).toBe('hello world');
  expect(note.syncedBody).toBe('hello'); // set by markSynced once pushed
  expect(conflictCopy).toBeNull();
});

test('only remote changed: remote wins', () => {
  const { note, conflictCopy } = mergeNote(base, remoteOf({ body: 'remote edit', updatedAt: '2026-11-02T00:00:00.000Z' }), now);
  expect(note.body).toBe('remote edit');
  expect(note.syncedBody).toBe('remote edit');
  expect(conflictCopy).toBeNull();
});

test('both changed: remote wins in place and local becomes a conflict copy', () => {
  const local = { ...base, body: '# Shop\nlocal', updatedAt: '2026-11-03T00:00:00.000Z' };
  const { note, conflictCopy } = mergeNote(local, remoteOf({ body: '# Shop\nremote', updatedAt: '2026-11-02T00:00:00.000Z' }), now);
  expect(note.body).toBe('# Shop\nremote');
  expect(note.id).toBe('n');
  expect(conflictCopy.id).not.toBe('n');
  expect(conflictCopy.body).toBe('# Shop (conflict copy, 2026-11-08)\nlocal');
  expect(conflictCopy.syncedBody).toBeUndefined();
});

test('both changed to the same text: no conflict', () => {
  const { note, conflictCopy } = mergeNote({ ...base, body: 'same' }, remoteOf({ body: 'same' }), now);
  expect(note.body).toBe('same');
  expect(conflictCopy).toBeNull();
});

test('a note never synced before (no syncedBody) with a different remote body is a conflict', () => {
  const { syncedBody, ...local } = { ...base, body: 'mine' };
  const { conflictCopy } = mergeNote(local, remoteOf({ body: 'theirs' }), now);
  expect(conflictCopy.body).toBe('mine (conflict copy, 2026-11-08)');
});

test('metadata is last-writer-wins on metaUpdatedAt', () => {
  const local = { ...base, pinned: true, metaUpdatedAt: '2026-11-05T00:00:00.000Z' };
  const remote = remoteOf({ archived: true, openedAt: 'r', metaUpdatedAt: '2026-11-04T00:00:00.000Z' });
  const { note } = mergeNote(local, remote, now);
  expect(note).toMatchObject({ pinned: true, archived: false, openedAt: 'o' });
  const { note: n2 } = mergeNote({ ...local, metaUpdatedAt: '2026-11-03T00:00:00.000Z' }, remote, now);
  expect(n2).toMatchObject({ pinned: false, archived: true, openedAt: 'r' });
});

test('tombstones: newer updatedAt wins, ties go to the tombstone', () => {
  const dead = { id: 'n', deleted: true, body: '', updatedAt: '2026-11-02T00:00:00.000Z' };
  expect(mergeNote({ ...base, body: 'edited', updatedAt: '2026-11-03T00:00:00.000Z' }, dead, now).note.deleted).toBeFalsy();
  expect(mergeNote({ ...base, body: 'edited', updatedAt: '2026-11-03T00:00:00.000Z' }, dead, now).note.body).toBe('edited');
  expect(mergeNote({ ...base, updatedAt: '2026-11-01T00:00:00.000Z' }, dead, now).note.deleted).toBe(true);
  expect(mergeNote({ ...base, updatedAt: dead.updatedAt }, dead, now).note.deleted).toBe(true);
  expect(mergeNote(dead, remoteOf({ updatedAt: dead.updatedAt }), now).note.deleted).toBe(true);
});

test('one side missing: the other is taken; a local-only note gets no sync base until pushed', () => {
  expect(mergeNote(undefined, remoteOf({}), now).note.syncedBody).toBe('hello');
  expect(mergeNote({ ...base, syncedBody: undefined }, undefined, now).note.syncedBody).toBeUndefined();
});

test('mergeAll: merges both maps, pushes what the remote lacks, and adds conflict copies', () => {
  const localMap = {
    a: { ...base, id: 'a', body: 'local a', syncedBody: 'a' },
    b: { ...base, id: 'b', body: 'only here' },
  };
  const remoteMap = { a: remoteOf({ id: 'a', body: 'remote a' }), c: remoteOf({ id: 'c', body: 'from cloud' }) };
  const { merged, toPush, conflicts } = mergeAll(localMap, remoteMap, now);
  expect(merged.a.body).toBe('remote a');
  expect(merged.c.body).toBe('from cloud');
  expect(conflicts).toHaveLength(1);
  expect(merged[conflicts[0].id].body).toBe('local a (conflict copy, 2026-11-08)');
  const pushed = toPush.map((n) => n.id).sort();
  expect(pushed).toEqual(['b', conflicts[0].id].sort());
  // syncedBody is device-local bookkeeping and never leaves the phone
  toPush.forEach((n) => expect(n.syncedBody).toBeUndefined());
});

test('a local edit that still has to be pushed keeps its old sync base until the push succeeds', () => {
  const { note } = mergeNote({ ...base, body: 'B', updatedAt: '2026-11-02T00:00:00.000Z' }, remoteOf({}), now);
  expect(note.body).toBe('B');
  expect(note.syncedBody).toBe('hello');
});
