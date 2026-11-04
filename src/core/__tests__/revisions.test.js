import { shouldSnapshot, isDestructive, MAX_REVISIONS } from '../revisions';

const t = (s) => new Date(`2026-11-04T10:00:${String(s).padStart(2, '0')}Z`);

test('cap is 50', () => expect(MAX_REVISIONS).toBe(50));

test('snapshot when no previous, or changed and ≥60s apart', () => {
  expect(shouldSnapshot(null, 'a', t(0))).toBe(true);
  expect(shouldSnapshot({ at: t(0).toISOString(), body: 'a' }, 'ab', t(30))).toBe(false);
  expect(shouldSnapshot({ at: '2026-11-04T09:58:00.000Z', body: 'a' }, 'ab', t(0))).toBe(true);
  expect(shouldSnapshot({ at: '2026-11-04T09:58:00.000Z', body: 'a' }, 'a', t(0))).toBe(false);
});

test('destructive = real content replaced by blank', () => {
  expect(isDestructive('a'.repeat(21), '   \n')).toBe(true);
  expect(isDestructive('short', '')).toBe(false);
  expect(isDestructive('a'.repeat(21), 'b')).toBe(false);
});
