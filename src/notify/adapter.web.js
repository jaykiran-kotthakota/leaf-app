// Web: fire task reminders from timers while a tab is open (no server push for Leaf yet).
const timers = new Map();
const MAX_TIMEOUT = 2 ** 31 - 1;
const supported = () => typeof window !== 'undefined' && 'Notification' in window;

export const adapter = {
  async hasPermission() {
    return supported() && Notification.permission === 'granted';
  },
  async ensurePermission() {
    if (!supported()) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    return (await Notification.requestPermission()) === 'granted';
  },
  async pendingKeys() {
    return [...timers.keys()];
  },
  async schedule(a) {
    const delay = a.fireAt.getTime() - Date.now();
    if (delay > MAX_TIMEOUT) return;
    timers.set(a.key, setTimeout(() => {
      timers.delete(a.key);
      if (supported() && Notification.permission === 'granted') new Notification(a.title, { body: a.body, tag: a.key });
    }, Math.max(0, delay)));
  },
  async cancel(key) {
    clearTimeout(timers.get(key));
    timers.delete(key);
  },
};
