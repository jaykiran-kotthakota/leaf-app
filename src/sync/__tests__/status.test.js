import { syncSummary } from '../status';

const n = (f) => ({ id: f.id, body: 'x', syncedBody: 'x', ...f });

test('local only when there is no session', () => {
  expect(syncSummary({ notes: [n({ id: 'a' })], connected: false })).toEqual({ state: 'local', label: 'This phone only', pending: 0, tooLarge: 0 });
});

test('counts pending and too-large notes and reports the last sync', () => {
  const notes = [n({ id: 'a' }), n({ id: 'b', body: 'changed' }), n({ id: 'c', syncedBody: undefined }), n({ id: 'd', body: '' , syncedBody: undefined }), n({ id: 'e', syncError: 'too_large', syncedBody: undefined })];
  const s = syncSummary({ notes, connected: true, lastSyncedAt: '2026-11-08T10:00:00.000Z', now: new Date('2026-11-08T10:05:00.000Z') });
  expect(s).toMatchObject({ state: 'error', pending: 2, tooLarge: 1 });
  expect(s.label).toBe('1 note too large to sync · 2 waiting · last synced 5m ago');
});

test('all synced', () => {
  const s = syncSummary({ notes: [n({ id: 'a' })], connected: true, lastSyncedAt: '2026-11-08T10:00:00.000Z', now: new Date('2026-11-08T10:00:20.000Z') });
  expect(s).toEqual({ state: 'ok', label: 'Synced · just now', pending: 0, tooLarge: 0 });
});
