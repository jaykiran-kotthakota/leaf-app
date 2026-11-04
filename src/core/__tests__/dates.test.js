import { pinLine, pinAll } from '../dates';
import { deriveTasks, deriveTitle } from '../derive';

const tz = 'Asia/Kolkata';
const mon = new Date('2026-11-02T04:30:00Z'); // Mon 10:00 IST
const fri = new Date('2026-11-06T04:30:00Z'); // Fri 10:00 IST

test('pinLine turns a relative due date into a fixed @date token', () => {
  expect(pinLine('x\n- [ ] call bank tomorrow 5pm', 1, mon, tz)).toBe('x\n- [ ] call bank @2026-11-03 17:00');
});

test('pinned tasks keep their date days later (no rolling "tomorrow")', () => {
  const body = pinAll('- [ ] call bank tomorrow 5pm', mon, tz);
  expect(deriveTasks(body, fri, tz)[0]).toMatchObject({ title: 'call bank', dueLocal: '2026-11-03T17:00' });
});

test('lines without a date, done tasks and already-pinned lines are untouched', () => {
  const body = '- [ ] read a book\n- [x] done tomorrow\n- [ ] dentist @2026-11-10 15:00\nplain tomorrow';
  expect(pinAll(body, mon, tz)).toBe(body);
});

test('title ignores tags', () => {
  expect(deriveTitle('# Q4 planning #work\nx')).toBe('Q4 planning');
});
