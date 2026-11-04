import { parseQuickAdd } from './parse';

const TASK_RE = /^(\s*[-*]\s+\[ \]\s+)(.*)$/;
export const DUE_TOKEN_RE = /\s*@(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})\b/;

/**
 * Freeze a relative due date ("tomorrow 5pm") on an open task line into "@YYYY-MM-DD HH:mm".
 * Without this, "tomorrow" would be re-read relative to every day the note is opened.
 */
export function pinLine(body, lineNo, now, tz) {
  const lines = body.split('\n');
  const m = (lines[lineNo] || '').match(TASK_RE);
  if (!m || DUE_TOKEN_RE.test(m[2])) return body;
  const parsed = parseQuickAdd(m[2], now, tz);
  if (!parsed.dueLocal || parsed.title === m[2].trim()) return body;
  lines[lineNo] = `${m[1]}${parsed.title} @${parsed.dueLocal.replace('T', ' ')}`;
  return lines.join('\n');
}

/** Pin every finished task line; `skipLine` is the one still being typed. */
export function pinAll(body, now, tz, skipLine = -1) {
  let out = body;
  for (let i = 0; i < body.split('\n').length; i++) if (i !== skipLine) out = pinLine(out, i, now, tz);
  return out;
}

/** "@2026-11-05 17:00" → "Thu 5 Nov, 5:00 PM" for display. */
export function formatDueToken(date, time) {
  const d = new Date(`${date}T${time}:00Z`);
  const h = d.getUTCHours();
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${day}, ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * After Enter: pin the line that was just finished (the one above the cursor) and keep the cursor
 * on the new line, shifted by however much pinning shortened or lengthened the text before it.
 */
export function onEnterPin(text, cursor, now, tz) {
  const finished = text.slice(0, cursor).split('\n').length - 2;
  if (finished < 0) return { text, cursor };
  const pinned = pinLine(text, finished, now, tz);
  return { text: pinned, cursor: cursor + (pinned.length - text.length) };
}
