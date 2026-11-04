import { createIndex } from '../index';
import { makeNote } from '../../core/model';

const notes = [
  makeNote({ id: 'a', body: '# Groceries\n- milk\n- eggs #home' }),
  makeNote({ id: 'b', body: '# Meeting notes\nDiscussed the roadmap #work' }),
  makeNote({ id: 'c', body: 'Old idea about gardening', archived: true }),
  makeNote({ id: 'd', body: `${'filler '.repeat(15000)}needle at the very end` }),
];

test('typo tolerant', () => {
  expect(createIndex(notes).search('grocries')[0].id).toBe('a');
});

test('prefix match', () => {
  expect(createIndex(notes).search('groc')[0].id).toBe('a');
});

test('tag filter', () => {
  const ix = createIndex(notes);
  expect(ix.search('', { tag: 'work' }).map((r) => r.id)).toEqual(['b']);
  expect(ix.search('notes', { tag: 'home' })).toEqual([]);
});

test('finds words at the end of a 100 KB note', () => {
  expect(createIndex(notes).search('needle')[0].id).toBe('d');
});

test('archived notes are searchable', () => {
  expect(createIndex(notes).search('gardening')[0].id).toBe('c');
});

test('snippet surrounds the hit', () => {
  const [r] = createIndex(notes).search('roadmap');
  expect(r.snippet).toMatch(/roadmap/);
  expect(r.snippet.length).toBeLessThanOrEqual(90);
});

test('upsert and remove keep the index current', () => {
  const ix = createIndex(notes);
  ix.upsert({ ...notes[0], body: '# Hardware store\n- screws' });
  expect(ix.search('groceries')).toEqual([]);
  expect(ix.search('screws')[0].id).toBe('a');
  ix.remove('a');
  expect(ix.search('screws')).toEqual([]);
});
