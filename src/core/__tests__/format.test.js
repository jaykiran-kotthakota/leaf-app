import { applyFormat } from '../format';

const sel = (start, end = start) => ({ start, end });
const now = new Date(2026, 10, 8, 14, 30);

describe('line kinds', () => {
  test.each([
    ['h1', '# a'], ['h2', '## a'], ['bullet', '- a'], ['numbered', '1. a'], ['checkbox', '- [ ] a'], ['quote', '> a'],
  ])('%s on a single line', (kind, out) => {
    expect(applyFormat('a', sel(0), kind).text).toBe(out);
  });

  test.each([
    ['h1', '# a\n# b'], ['bullet', '- a\n- b'], ['numbered', '1. a\n2. b'], ['checkbox', '- [ ] a\n- [ ] b'], ['quote', '> a\n> b'],
  ])('%s on a multi-line selection', (kind, out) => {
    expect(applyFormat('a\nb', sel(0, 3), kind).text).toBe(out);
  });

  test('empty line with empty selection gets the prefix and the cursor after it', () => {
    expect(applyFormat('', sel(0), 'checkbox')).toEqual({ text: '- [ ] ', selection: sel(6) });
  });

  test('applying the same kind again removes it', () => {
    expect(applyFormat('- a', sel(3), 'bullet')).toEqual({ text: 'a', selection: sel(1) });
  });

  test('replaces another prefix instead of doubling markers', () => {
    expect(applyFormat('- [ ] x', sel(7), 'bullet').text).toBe('- x');
    expect(applyFormat('- x', sel(3), 'checkbox').text).toBe('- [ ] x');
    expect(applyFormat('# x', sel(3), 'quote').text).toBe('> x');
    expect(applyFormat('  1. x', sel(6), 'h2').text).toBe('  ## x');
  });

  test('only touches the selected line', () => {
    expect(applyFormat('a\nb\nc', sel(2), 'h1').text).toBe('a\n# b\nc');
  });
});

describe('inline kinds', () => {
  test.each([['bold', '**'], ['italic', '_'], ['strike', '~~'], ['code', '`']])('%s wraps a selection', (kind, m) => {
    expect(applyFormat('say hi', sel(4, 6), kind)).toEqual({ text: `say ${m}hi${m}`, selection: sel(4 + m.length, 6 + m.length) });
  });
  test.each([['bold', '**'], ['italic', '_'], ['strike', '~~'], ['code', '`']])('%s with no selection inserts a pair', (kind, m) => {
    expect(applyFormat('ab', sel(1), kind)).toEqual({ text: `a${m}${m}b`, selection: sel(1 + m.length) });
  });
  test('multi-line selection is wrapped as a whole', () => {
    expect(applyFormat('a\nb', sel(0, 3), 'bold').text).toBe('**a\nb**');
  });
});

describe('inserts', () => {
  test('divider', () => {
    expect(applyFormat('ab', sel(1), 'divider')).toEqual({ text: 'a\n---\nb', selection: sel(6) });
  });
  test('link uses the selection as text and selects "url"', () => {
    expect(applyFormat('see docs', sel(4, 8), 'link')).toEqual({ text: 'see [docs](url)', selection: sel(11, 14) });
  });
  test('link with no selection', () => {
    expect(applyFormat('', sel(0), 'link')).toEqual({ text: '[text](url)', selection: sel(7, 10) });
  });
  test('date turns the line into a checkbox with today at 09:00', () => {
    expect(applyFormat('call bank', sel(9), 'date', now)).toEqual({ text: '- [ ] call bank @2026-11-08 09:00', selection: sel(33) });
    expect(applyFormat('- [ ] x', sel(7), 'date', now).text).toBe('- [ ] x @2026-11-08 09:00');
    expect(applyFormat('', sel(0), 'date', now).text).toBe('- [ ] @2026-11-08 09:00');
  });
});

describe('indent', () => {
  test('indent adds two spaces to each selected line', () => {
    expect(applyFormat('- a\n- b', sel(0, 7), 'indent').text).toBe('  - a\n  - b');
    expect(applyFormat('- a', sel(3), 'indent')).toEqual({ text: '  - a', selection: sel(5) });
  });
  test('outdent removes up to two spaces', () => {
    expect(applyFormat('  - a\n - b\nc', sel(0, 12), 'outdent').text).toBe('- a\n- b\nc');
    expect(applyFormat('  - a', sel(5), 'outdent')).toEqual({ text: '- a', selection: sel(3) });
  });
});
