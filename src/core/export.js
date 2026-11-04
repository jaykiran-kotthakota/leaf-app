import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { deriveTitle, deriveTags } from './derive';
import { makeNote } from './model';

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'untitled';

/** One note → `<slug>-<id6>.md` with YAML front-matter, so any Markdown tool can read it. */
export function toMarkdownFile(note) {
  const title = deriveTitle(note.body);
  const meta = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `tags: ${JSON.stringify(deriveTags(note.body))}`,
    `created: ${note.createdAt}`,
    `updated: ${note.updatedAt}`,
    `pinned: ${!!note.pinned}`,
    ...(note.archived ? ['archived: true'] : []),
    '---',
  ].join('\n');
  return { name: `${slug(title)}-${note.id.slice(-6)}.md`, content: `${meta}\n${note.body}` };
}

const FRONT = /^---\n([\s\S]*?)\n---\n?/;

/** Parse a Leaf export, or any plain Markdown file (title falls back to the file name). */
export function fromMarkdownFile(name, content) {
  const m = content.match(FRONT);
  if (!m) {
    const fallback = name.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ').trim();
    const body = /^\s*#\s/.test(content) || !fallback ? content : `# ${fallback}\n${content}`;
    return makeNote({ body });
  }
  const meta = Object.fromEntries(m[1].split('\n').map((l) => {
    const i = l.indexOf(':');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }));
  return makeNote({
    body: content.slice(m[0].length),
    createdAt: meta.created || undefined,
    updatedAt: meta.updated || undefined,
    openedAt: meta.updated || undefined,
    pinned: meta.pinned === 'true',
    archived: meta.archived === 'true',
  });
}

export function exportZip(notes) {
  const files = {};
  notes.filter((n) => !n.deleted).forEach((n) => {
    const f = toMarkdownFile(n);
    files[`leaf-notes/${f.name}`] = strToU8(f.content);
  });
  return zipSync(files, { level: 6 });
}

/** New notes from files, skipping any whose body already exists. */
export function importFiles(files, existing) {
  const seen = new Set(existing.filter((n) => !n.deleted).map((n) => n.body));
  const out = [];
  for (const f of files) {
    const n = fromMarkdownFile(f.name, f.content);
    if (seen.has(n.body)) continue;
    seen.add(n.body);
    out.push(n);
  }
  return out;
}

export function importZip(bytes, existing = []) {
  const files = Object.entries(unzipSync(bytes))
    .filter(([name]) => /\.(md|markdown|txt)$/i.test(name))
    .map(([name, data]) => ({ name: name.split('/').pop(), content: strFromU8(data) }));
  return importFiles(files, existing);
}
