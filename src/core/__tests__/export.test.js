import { toMarkdownFile, fromMarkdownFile, exportZip, importZip, importFiles } from '../export';
import { makeNote } from '../model';

const notes = [
  makeNote({ id: '01a1b2c3-0000-7000-8000-000000000001', body: '# Groceries\n- [ ] milk\n- [x] eggs #home', pinned: true, createdAt: '2026-10-01T10:00:00.000Z', updatedAt: '2026-11-01T10:00:00.000Z' }),
  makeNote({ id: '01a1b2c3-0000-7000-8000-000000000002', body: '# Groceries\nsecond list with "quotes": and colons #Work', createdAt: '2026-10-02T10:00:00.000Z', updatedAt: '2026-11-02T10:00:00.000Z' }),
  makeNote({ id: '01a1b2c3-0000-7000-8000-000000000003', body: '', createdAt: '2026-10-03T10:00:00.000Z', updatedAt: '2026-11-03T10:00:00.000Z' }),
];

test('file has YAML front-matter and body', () => {
  const f = toMarkdownFile(notes[0]);
  expect(f.name).toBe('groceries-000001.md');
  expect(f.content).toBe('---\ntitle: "Groceries"\ntags: ["home"]\ncreated: 2026-10-01T10:00:00.000Z\nupdated: 2026-11-01T10:00:00.000Z\npinned: true\n---\n# Groceries\n- [ ] milk\n- [x] eggs #home');
});

test('file names are unique and slug-safe', () => {
  const names = notes.map((n) => toMarkdownFile(n).name);
  expect(new Set(names).size).toBe(3);
  expect(names[2]).toBe('untitled-000003.md');
  names.forEach((n) => expect(n).toMatch(/^[a-z0-9-]+\.md$/));
});

test('zip round trip keeps bodies, timestamps and pins', () => {
  const back = importZip(exportZip(notes));
  const pick = (n) => ({ body: n.body, createdAt: n.createdAt, updatedAt: n.updatedAt, pinned: n.pinned });
  expect(back.map(pick).sort((a, b) => a.createdAt.localeCompare(b.createdAt))).toEqual(notes.map(pick));
});

test('plain markdown without front-matter imports with file name as title fallback', () => {
  const n = fromMarkdownFile('shopping-list.md', 'milk\nbread');
  expect(n.body).toBe('# shopping list\nmilk\nbread');
});

test('importing the same note twice does not duplicate it', () => {
  const files = notes.map(toMarkdownFile);
  expect(importFiles(files, notes)).toEqual([]);
  expect(importFiles(files, [])).toHaveLength(3);
});
