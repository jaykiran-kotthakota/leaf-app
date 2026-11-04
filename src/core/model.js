import { v7 as uuidv7 } from 'uuid';

/**
 * @typedef {{
 *   id: string, body: string, pinned: boolean, archived: boolean,
 *   createdAt: string, updatedAt: string, openedAt: string, deleted?: boolean,
 * }} Note
 * Title, tags and tasks are derived from `body` (see derive.js), never stored.
 */

export const deviceTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

/** @returns {Note} */
export function makeNote(fields) {
  const now = new Date().toISOString();
  return { id: uuidv7(), body: '', pinned: false, archived: false, createdAt: now, updatedAt: now, openedAt: now, ...fields };
}
