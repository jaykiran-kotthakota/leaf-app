import { onEnter, toggleTask, applyChange } from '../edit';

const at = (text) => ({ text: text.replace('|', ''), cursor: text.indexOf('|') });

test('continues bullets', () => {
  const { text, cursor } = at('- milk|');
  expect(onEnter(text, cursor)).toEqual({ text: '- milk\n- ', cursor: 9 });
});

test('increments numbered lists', () => {
  const { text, cursor } = at('2. two\n3. three|');
  expect(onEnter(text, cursor).text).toBe('2. two\n3. three\n4. ');
});

test('continues unchecked checkbox even after a checked one', () => {
  expect(onEnter('- [x] done', 10).text).toBe('- [x] done\n- [ ] ');
});

test('enter on an empty list item exits the list', () => {
  expect(onEnter('- milk\n- ', 9)).toEqual({ text: '- milk\n', cursor: 7 });
  expect(onEnter('- [ ] ', 6)).toEqual({ text: '', cursor: 0 });
});

test('plain lines just get a newline', () => {
  expect(onEnter('hello', 5)).toEqual({ text: 'hello\n', cursor: 6 });
});

test('enter in the middle of an item splits it into a new item', () => {
  const { text, cursor } = at('- milk| eggs');
  expect(onEnter(text, cursor)).toEqual({ text: '- milk\n-  eggs', cursor: 9 });
});

test('toggleTask flips only that line', () => {
  expect(toggleTask('a\n- [ ] x\n- [x] y', 1)).toBe('a\n- [x] x\n- [x] y');
  expect(toggleTask('a\n- [ ] x\n- [x] y', 2)).toBe('a\n- [ ] x\n- [ ] y');
  expect(toggleTask('plain', 0)).toBe('plain');
});

test('applyChange detects a typed newline and continues the list', () => {
  expect(applyChange('- a', '- a\n', 3)).toEqual({ text: '- a\n- ', cursor: 6 });
});

test('applyChange expands "[] " at line start into a checkbox', () => {
  expect(applyChange('x\n[]', 'x\n[] ', 4)).toEqual({ text: 'x\n- [ ] ', cursor: 8 });
});

test('applyChange passes other edits through', () => {
  expect(applyChange('ab', 'abc', 2)).toEqual({ text: 'abc', cursor: null });
});

describe('typed shortcuts', () => {
  test('[x] + space expands to a done checkbox', () => {
    expect(applyChange('[x]', '[x] ', 3)).toEqual({ text: '- [x] ', cursor: 6 });
    expect(applyChange('a\n[x]', 'a\n[x] ', 5)).toEqual({ text: 'a\n- [x] ', cursor: 8 });
  });
  test.each(['# ', '## ', '> ', '1. '])('"%s" at line start is kept as typed', (p) => {
    const prev = p.slice(0, -1);
    expect(applyChange(prev, p, prev.length)).toEqual({ text: p, cursor: null });
  });
  test('--- then Enter becomes a divider followed by a fresh line', () => {
    expect(applyChange('a\n---', 'a\n---\n', 5)).toEqual({ text: 'a\n---\n', cursor: 6 });
  });
  test('Enter on a quote line continues the quote', () => {
    expect(applyChange('> a', '> a\n', 3)).toEqual({ text: '> a\n> ', cursor: 6 });
  });
});
