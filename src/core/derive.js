import { parseQuickAdd } from './parse';
import { DUE_TOKEN_RE } from './dates';

const TITLE_MAX = 80;
const TASK_RE = /^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/;
// A tag starts after whitespace/line start: #word, #nested/word. Not ## (heading) or url fragments.
const TAG_RE = /(^|\s)#([\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*)/gu;

const stripCode = (body) => body.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ');

export function deriveTitle(body) {
  const line = (body || '').split('\n').find((l) => l.trim());
  if (!line) return '';
  return line
    .replace(/^\s*(#{1,6}\s+|[-*]\s+\[[ xX]\]\s+|[-*]\s+|\d+\.\s+)/, '')
    .replace(TAG_RE, '$1')
    .replace(DUE_TOKEN_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TITLE_MAX);
}

function tagMatches(body) {
  return [...stripCode(body || '').matchAll(TAG_RE)].map((m) => m[2]);
}

/** Unique lower-cased tag keys in first-seen order. */
export function deriveTags(body) {
  return [...new Set(tagMatches(body).map((t) => t.toLowerCase()))];
}

/** Display label per tag key, as first written. */
export function tagLabels(body) {
  const labels = {};
  for (const t of tagMatches(body)) {
    const key = t.toLowerCase();
    if (!(key in labels)) labels[key] = t;
  }
  return labels;
}

/** Checklist lines with optional natural-language due dates ("call bank tomorrow 5pm"). */
export function deriveTasks(body, now, tz) {
  const tasks = [];
  (body || '').split('\n').forEach((raw, line) => {
    const m = raw.match(TASK_RE);
    if (!m) return;
    const text = m[2].trim();
    const done = m[1] !== ' ';
    const pinned = text.match(DUE_TOKEN_RE);
    if (pinned) {
      tasks.push({ line, text, title: text.replace(DUE_TOKEN_RE, '').trim(), done, dueLocal: `${pinned[1]}T${pinned[2]}` });
      return;
    }
    // Unpinned (still being typed, or imported): read relative to now; the editor pins it when the line is finished.
    const parsed = done ? null : parseQuickAdd(text, now, tz);
    tasks.push({ line, text, title: parsed ? parsed.title : text, done, dueLocal: parsed ? parsed.dueLocal : null });
  });
  return tasks;
}
