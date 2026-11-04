export const MAX_REVISIONS = 50;
const MIN_GAP_MS = 60000;
const MEANINGFUL = 20;

/** Store a new revision when the body changed and the last one is at least a minute old. */
export function shouldSnapshot(prev, body, now) {
  if (!prev) return true;
  return prev.body !== body && now - new Date(prev.at) >= MIN_GAP_MS;
}

/** Replacing real content with a blank body is never done silently (a classic sync data-loss bug). */
export function isDestructive(oldBody, newBody) {
  return (oldBody || '').replace(/\s/g, '').length > MEANINGFUL && !(newBody || '').trim();
}
