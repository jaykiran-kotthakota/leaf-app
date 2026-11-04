import { collectTasks, taskAlerts, syncTaskNotifications, ALERT_BUDGET } from '../tasks';
import { makeNote } from '../../core/model';

const tz = 'UTC';
const now = new Date('2026-11-04T10:00:00Z');
const note = (id, body) => makeNote({ id, body });

const notes = [
  note('a', '# Errands\n- [ ] pay rent yesterday 9am\n- [ ] call bank today 5pm\n- [x] done today 1pm'),
  note('b', '- [ ] dentist tomorrow 3pm\n- [ ] read a book'),
];

test('buckets: overdue, today, upcoming, someday; done excluded', () => {
  const g = collectTasks(notes, now, tz);
  expect(g.overdue.map((t) => t.title)).toEqual(['pay rent']);
  expect(g.today.map((t) => t.title)).toEqual(['call bank']);
  expect(g.upcoming.map((t) => t.title)).toEqual(['dentist']);
  expect(g.someday.map((t) => t.title)).toEqual(['read a book']);
  expect(g.today[0]).toMatchObject({ noteId: 'a', line: 2 });
});

test('only future open tasks get alerts', () => {
  const keys = taskAlerts(notes, now, tz).map((a) => a.key);
  expect(keys).toEqual(['a:2:2026-11-04T17:00', 'b:0:2026-11-05T15:00']);
});

test('alert content names the task and note', () => {
  expect(taskAlerts(notes, now, tz)[0]).toMatchObject({ title: 'call bank', body: 'From “Errands”', fireAt: new Date('2026-11-04T17:00:00Z') });
});

test('editing a task line changes its key', () => {
  const edited = [note('a', '# Errands\n- [ ] pay rent yesterday 9am\n- [ ] call bank today 6pm')];
  expect(taskAlerts(edited, now, tz).map((a) => a.key)).toEqual(['a:2:2026-11-04T18:00']);
});

test('alert budget is 60', () => {
  const many = [note('m', Array.from({ length: 80 }, (_, i) => `- [ ] t${i} in ${i + 1} hours`).join('\n'))];
  expect(ALERT_BUDGET).toBe(60);
  expect(taskAlerts(many, now, tz)).toHaveLength(60);
});

test('sync diff schedules new and cancels stale', async () => {
  const pending = new Map([['old', {}], ['a:2:2026-11-04T17:00', {}]]);
  const adapter = { pendingKeys: async () => [...pending.keys()], schedule: async (a) => pending.set(a.key, a), cancel: async (k) => pending.delete(k) };
  const res = await syncTaskNotifications(adapter, taskAlerts(notes, now, tz));
  expect(res).toEqual({ scheduled: 1, cancelled: 1 });
  expect([...pending.keys()].sort()).toEqual(['a:2:2026-11-04T17:00', 'b:0:2026-11-05T15:00']);
});
