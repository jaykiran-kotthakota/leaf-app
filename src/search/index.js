import MiniSearch from 'minisearch';
import { deriveTitle, deriveTags } from '../core/derive';

const SNIPPET_RADIUS = 40;

const toDoc = (n) => ({ id: n.id, title: deriveTitle(n.body), body: n.body, tags: deriveTags(n.body).join(' ') });

function snippet(body, terms) {
  const lower = body.toLowerCase();
  const hit = terms.map((t) => lower.indexOf(t.toLowerCase())).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  if (hit == null) return body.slice(0, SNIPPET_RADIUS * 2).replace(/\s+/g, ' ').trim();
  const start = Math.max(0, hit - SNIPPET_RADIUS);
  const text = body.slice(start, hit + SNIPPET_RADIUS).replace(/\s+/g, ' ').trim();
  return `${start > 0 ? '…' : ''}${text}${hit + SNIPPET_RADIUS < body.length ? '…' : ''}`;
}

/** In-memory fuzzy index over all notes (archived included). */
export function createIndex(notes) {
  const bodies = new Map();
  const ms = new MiniSearch({
    fields: ['title', 'body', 'tags'],
    storeFields: [],
    searchOptions: { boost: { title: 3, tags: 2 }, fuzzy: 0.2, prefix: true },
  });
  const add = (n) => {
    if (n.deleted) return;
    bodies.set(n.id, n.body);
    ms.add(toDoc(n));
  };
  notes.forEach(add);

  return {
    /** @returns {{ id: string, score: number, snippet: string }[]} */
    search(q, { tag } = {}) {
      const tagged = (id) => !tag || deriveTags(bodies.get(id)).includes(tag.toLowerCase());
      if (!q.trim()) {
        return [...bodies.keys()].filter(tagged).map((id) => ({ id, score: 0, snippet: snippet(bodies.get(id), []) }));
      }
      return ms.search(q)
        .filter((r) => tagged(r.id))
        .map((r) => ({ id: r.id, score: r.score, snippet: snippet(bodies.get(r.id), r.terms) }));
    },
    upsert(n) {
      if (bodies.has(n.id)) ms.discard(n.id);
      bodies.delete(n.id);
      add(n);
    },
    remove(id) {
      if (!bodies.has(id)) return;
      ms.discard(id);
      bodies.delete(id);
    },
  };
}
