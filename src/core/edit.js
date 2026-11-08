// Pure text helpers that make a plain TextInput behave like a list-aware editor.
const ITEM_RE = /^(\s*)(?:([-*])\s+\[[ xX]\]\s|([-*])\s|(\d+)\.\s|(>)\s)(.*)$/;

const lineBounds = (text, cursor) => {
  const start = text.lastIndexOf('\n', cursor - 1) + 1;
  const endIdx = text.indexOf('\n', cursor);
  return { start, end: endIdx === -1 ? text.length : endIdx };
};

/** Enter pressed at `cursor`: continue the current list item, or exit the list if the item is empty. */
export function onEnter(text, cursor) {
  const { start, end } = lineBounds(text, cursor);
  const line = text.slice(start, end);
  const m = line.match(ITEM_RE);
  if (!m) return { text: `${text.slice(0, cursor)}\n${text.slice(cursor)}`, cursor: cursor + 1 };

  const [, indent, taskBullet, bullet, num, quote, content] = m;
  if (!content.trim() && cursor >= end) {
    // Empty item: drop the marker and leave the list.
    const before = text.slice(0, start);
    return { text: before + text.slice(end), cursor: before.length };
  }
  const marker = taskBullet ? `${taskBullet} [ ] ` : bullet ? `${bullet} ` : quote ? '> ' : `${Number(num) + 1}. `;
  const insert = `\n${indent}${marker}`;
  return { text: text.slice(0, cursor) + insert + text.slice(cursor), cursor: cursor + insert.length };
}

/** Flip a checklist line between [ ] and [x]. */
export function toggleTask(body, lineNo) {
  const lines = body.split('\n');
  const line = lines[lineNo];
  if (line === undefined) return body;
  const m = line.match(/^(\s*[-*]\s+\[)( |x|X)(\].*)$/);
  if (!m) return body;
  lines[lineNo] = `${m[1]}${m[2] === ' ' ? 'x' : ' '}${m[3]}`;
  return lines.join('\n');
}

/**
 * Interpret an onChangeText update. `cursor` is where the selection was before the change.
 * Returns the text to show, plus a cursor to move to (null = leave as typed).
 */
export function applyChange(prev, next, cursor) {
  if (next.length === prev.length + 1 && next === `${prev.slice(0, cursor)}\n${prev.slice(cursor)}`) {
    return onEnter(prev, cursor);
  }
  if (next.length === prev.length + 1 && next === `${prev.slice(0, cursor)} ${prev.slice(cursor)}`) {
    const { start } = lineBounds(next, cursor);
    const typed = next.slice(start, cursor + 1);
    if (typed === '[] ' || typed === '[x] ' || typed === '[X] ') {
      const box = typed === '[] ' ? '[ ]' : '[x]';
      const expanded = `${next.slice(0, start)}- ${box} ${next.slice(cursor + 1)}`;
      return { text: expanded, cursor: start + 6 };
    }
  }
  return { text: next, cursor: null };
}
