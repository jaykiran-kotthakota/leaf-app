// Pure helpers behind the editor's formatting toolbar. All take/return { text, selection }.
const PREFIX_RE = /^(\s*)(#{1,6} |> |[-*] \[[ xX]\] |[-*] |\d+\. )?/;
const LINE_KINDS = { h1: '# ', h2: '## ', bullet: '- ', numbered: '1. ', checkbox: '- [ ] ', quote: '> ' };
const INLINE = { bold: '**', italic: '_', strike: '~~', code: '`' };

const pad = (n) => String(n).padStart(2, '0');
const kindOf = (prefix) => {
  if (!prefix) return null;
  if (prefix === '# ') return 'h1';
  if (prefix === '## ') return 'h2';
  if (prefix === '> ') return 'quote';
  if (/\[/.test(prefix)) return 'checkbox';
  if (/^\d/.test(prefix)) return 'numbered';
  if (/^[-*] $/.test(prefix)) return 'bullet';
  return 'heading';
};

/** Run `fn(line, index)` over each line touched by the selection; keep the cursor/selection sensible. */
function mapLines(text, { start, end }, fn) {
  const first = text.lastIndexOf('\n', start - 1) + 1;
  const endNl = text.indexOf('\n', Math.max(end, start));
  const last = endNl === -1 ? text.length : endNl;
  const lines = text.slice(first, last).split('\n');
  const out = lines.map(fn).join('\n');
  const result = text.slice(0, first) + out + text.slice(last);
  if (start === end && lines.length === 1) {
    // Keep the cursor at the same spot relative to the line's end.
    const fromEnd = last - start;
    const pos = Math.max(first, first + out.length - fromEnd);
    return { text: result, selection: { start: pos, end: pos } };
  }
  return { text: result, selection: { start: first, end: first + out.length } };
}

function lineKind(text, selection, kind) {
  const first = text.lastIndexOf('\n', selection.start - 1) + 1;
  const endNl = text.indexOf('\n', Math.max(selection.end, selection.start));
  const lines = text.slice(first, endNl === -1 ? text.length : endNl).split('\n');
  const all = lines.every((l) => kindOf(l.match(PREFIX_RE)[2]) === kind);
  return mapLines(text, selection, (line, i) => {
    const [whole, indent] = line.match(PREFIX_RE);
    const rest = line.slice(whole.length);
    if (all) return indent + rest;
    const prefix = kind === 'numbered' ? `${i + 1}. ` : LINE_KINDS[kind];
    return indent + prefix + rest;
  });
}

function wrap(text, { start, end }, m) {
  const out = text.slice(0, start) + m + text.slice(start, end) + m + text.slice(end);
  return { text: out, selection: { start: start + m.length, end: end + m.length } };
}

function insert(text, { start, end }, str, selStart, selEnd = selStart) {
  return { text: text.slice(0, start) + str + text.slice(end), selection: { start: start + selStart, end: start + selEnd } };
}

export function applyFormat(text, selection, kind, now = new Date()) {
  if (LINE_KINDS[kind]) return lineKind(text, selection, kind);
  if (INLINE[kind]) return wrap(text, selection, INLINE[kind]);
  const { start, end } = selection;
  switch (kind) {
    case 'divider':
      return insert(text, selection, '\n---\n', 5);
    case 'link': {
      const label = text.slice(start, end) || 'text';
      return insert(text, selection, `[${label}](url)`, label.length + 3, label.length + 6);
    }
    case 'indent':
      return mapLines(text, selection, (l) => `  ${l}`);
    case 'outdent':
      return mapLines(text, selection, (l) => l.replace(/^ {1,2}/, ''));
    case 'date': {
      const stamp = `@${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} 09:00`;
      const res = mapLines(text, { start, end: start }, (line) => {
        const [whole, indent, prefix] = line.match(PREFIX_RE);
        const rest = line.slice(whole.length);
        const head = kindOf(prefix) === 'checkbox' ? indent + prefix : `${indent}- [ ] `;
        return rest ? `${head}${rest} ${stamp}` : `${head}${stamp}`;
      });
      const lineEnd = res.text.indexOf('\n', res.text.lastIndexOf('\n', start - 1) + 1);
      const pos = lineEnd === -1 ? res.text.length : lineEnd;
      return { text: res.text, selection: { start: pos, end: pos } };
    }
    default:
      return { text, selection };
  }
}
