import { recentNotesWidgetData, quickNoteWidgetData, tasksWidgetData, MAX_ROWS } from '../data';

const now = new Date('2026-11-17T12:00:00Z');
const tz = 'UTC';
const note = (id, body, extra = {}) => ({
  id, body, pinned: false, archived: false,
  createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-10T00:00:00Z', openedAt: '2026-11-10T00:00:00Z', ...extra,
});

describe('recentNotesWidgetData', () => {
  it('lists pinned first, then most recently updated; drops archived and deleted', () => {
    const notes = [
      note('a', 'Old\nbody', { updatedAt: '2026-11-01T00:00:00Z' }),
      note('b', 'New', { updatedAt: '2026-11-17T11:00:00Z' }),
      note('p', 'Pinned one', { pinned: true, updatedAt: '2026-10-01T00:00:00Z' }),
      note('x', 'Archived', { archived: true, updatedAt: '2026-11-17T11:30:00Z' }),
      note('d', '', { deleted: true, updatedAt: '2026-11-17T11:40:00Z' }),
    ];
    const r = recentNotesWidgetData(notes, now);
    expect(r.items.map((i) => i.id)).toEqual(['p', 'b', 'a']);
    expect(r.items[0]).toMatchObject({ title: 'Pinned one', pinned: true });
    expect(r.items[2].preview).toBe('body');
    expect(r.empty).toBe(false);
  });

  it('caps at 6 rows and reports the rest as more', () => {
    const notes = Array.from({ length: 8 }, (_, i) => note(`n${i}`, `Note ${i}`));
    const r = recentNotesWidgetData(notes, now);
    expect(MAX_ROWS).toBe(6);
    expect(r.items).toHaveLength(6);
    expect(r.more).toBe(2);
  });

  it('is empty with no notes', () => {
    expect(recentNotesWidgetData([], now)).toEqual({ items: [], more: 0, empty: true });
    expect(recentNotesWidgetData(null, now).empty).toBe(true);
  });
});

describe('tasksWidgetData', () => {
  it('orders overdue, today, anytime and drops done tasks', () => {
    const notes = [
      note('n1', 'Shop\n- [ ] milk\n- [x] eggs'),
      note('n2', 'Work\n- [ ] report @2026-11-17 18:00\n- [ ] call bank @2026-11-16 09:00'),
    ];
    const r = tasksWidgetData(notes, now, tz);
    expect(r.items.map((i) => i.noteId + ':' + i.line)).toEqual(['n2:2', 'n2:1', 'n1:1']);
    expect(r.items[0]).toMatchObject({ overdue: true, title: 'Work' });
    expect(r.items[1].overdue).toBe(false);
    expect(r.items[2]).toMatchObject({ text: 'milk', dueLabel: null, overdue: false });
    expect(r.items[1].text).toBe('report @2026-11-17 18:00');
    expect(r.empty).toBe(false);
  });

  it('skips archived notes, caps at 6 and is empty with nothing open', () => {
    const body = ['List', ...Array.from({ length: 9 }, (_, i) => `- [ ] t${i}`)].join('\n');
    const r = tasksWidgetData([note('n', body), note('a', 'A\n- [ ] hidden', { archived: true })], now, tz);
    expect(r.items).toHaveLength(6);
    expect(r.more).toBe(3);
    expect(tasksWidgetData([note('n', '- [x] done')], now, tz)).toEqual({ items: [], more: 0, empty: true });
  });
});

describe('quickNoteWidgetData', () => {
  it('handles no notes', () => {
    expect(quickNoteWidgetData([])).toEqual({ count: 0, lastTitle: null });
  });
  it('counts live notes and names the latest', () => {
    const r = quickNoteWidgetData([note('a', 'First'), note('b', 'Latest', { updatedAt: '2026-11-17T00:00:00Z' }), note('x', 'Arch', { archived: true })]);
    expect(r).toEqual({ count: 2, lastTitle: 'Latest' });
  });
});
