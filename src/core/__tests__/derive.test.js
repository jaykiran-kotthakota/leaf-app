import { deriveTitle, deriveTags, tagLabels, deriveTasks } from '../derive';
import { makeNote } from '../model';

const now = new Date('2026-11-04T04:30:00Z'); // 10:00 in Kolkata
const tz = 'Asia/Kolkata';

test('makeNote defaults', () => {
  expect(makeNote()).toMatchObject({ id: expect.stringMatching(/^[0-9a-f-]{36}$/), body: '', pinned: false, archived: false });
});

test('title from first non-empty line, markdown stripped', () => {
  expect(deriveTitle('\n\n# Groceries\n- milk')).toBe('Groceries');
  expect(deriveTitle('- [ ] call bank\nmore')).toBe('call bank');
  expect(deriveTitle('')).toBe('');
  expect(deriveTitle('x'.repeat(200))).toHaveLength(80);
});

test('tags: case-insensitive, nested, first-seen label, ignores urls and code', () => {
  const body = '#Work and #work/Clients and https://x.com/#frag and `#notatag` and ##double';
  expect(deriveTags(body)).toEqual(['work', 'work/clients']);
  expect(tagLabels(body)).toEqual({ work: 'Work', 'work/clients': 'work/Clients' });
});

test('heading markers are not tags', () => {
  expect(deriveTags('# Title\n## Sub\ntext #real')).toEqual(['real']);
});

test('tasks with due dates', () => {
  const tasks = deriveTasks('# Todo\n- [ ] call bank tomorrow 5pm\n- [x] done thing\n- [ ] no date', now, tz);
  expect(tasks).toEqual([
    { line: 1, text: 'call bank tomorrow 5pm', title: 'call bank', done: false, dueLocal: '2026-11-05T17:00' },
    { line: 2, text: 'done thing', title: 'done thing', done: true, dueLocal: null },
    { line: 3, text: 'no date', title: 'no date', done: false, dueLocal: null },
  ]);
});
