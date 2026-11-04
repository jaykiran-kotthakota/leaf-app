import { pickResurface, autoArchive, ARCHIVE_AFTER_DAYS } from '../resurface';
import { makeNote } from '../model';

const DAY = 86400000;
const now = new Date('2026-11-04T10:00:00Z');
const ago = (d) => new Date(now.getTime() - d * DAY).toISOString();
const n = (id, ageDays, extra = {}) => makeNote({ id, body: `note ${id}`, createdAt: ago(ageDays), updatedAt: ago(ageDays), openedAt: ago(ageDays), ...extra });

const notes = [n('a', 30), n('b', 40), n('c', 50), n('d', 60), n('e', 70), n('young', 3), n('pinned', 80, { pinned: true }), n('empty', 90, { body: '' })];

test('same day → same picks; 3 picks', () => {
  const p1 = pickResurface(notes, '2026-11-04', {});
  expect(p1).toHaveLength(3);
  expect(pickResurface(notes, '2026-11-04', {}).map((x) => x.id)).toEqual(p1.map((x) => x.id));
});

test('different days usually differ', () => {
  const days = ['2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07'].map((d) => pickResurface(notes, d, {}).map((x) => x.id).join());
  expect(new Set(days).size).toBeGreaterThan(1);
});

test('never young, pinned, empty, or shown in the last 30 days', () => {
  const shown = { a: '2026-10-20', b: '2026-09-01' };
  for (const day of ['2026-11-04', '2026-11-05', '2026-11-06']) {
    const ids = pickResurface(notes, day, shown).map((x) => x.id);
    expect(ids).not.toContain('young');
    expect(ids).not.toContain('pinned');
    expect(ids).not.toContain('empty');
    expect(ids).not.toContain('a');
  }
});

test('auto-archive after 90 untouched days, never pinned or already archived', () => {
  expect(ARCHIVE_AFTER_DAYS).toBe(90);
  const list = [n('old', 91), n('fresh', 10), n('oldpin', 120, { pinned: true }), n('done', 200, { archived: true }), n('opened', 120, { openedAt: ago(5) })];
  expect(autoArchive(list, now)).toEqual(['old']);
});
