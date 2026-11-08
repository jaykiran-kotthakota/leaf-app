import { profileSummary } from '../profile';

const notes = [
  { id: 'a', body: '# A\n- [ ] one\n- [x] two', createdAt: '2026-10-10T00:00:00Z' },
  { id: 'b', body: '- [ ] three', createdAt: '2026-10-05T00:00:00Z' },
  { id: 'c', body: 'gone', deleted: true, createdAt: '2026-10-01T00:00:00Z' },
];

test('signed out: local, "You", counts notes and open tasks, earliest note as member-since', () => {
  expect(profileSummary({ user: null, displayName: '', notes })).toEqual({
    name: 'You', email: null, photo: null, method: 'local', initials: 'Y',
    memberSince: '2026-10-05T00:00:00Z', counts: { notes: 2, tasksOpen: 2 },
  });
});

test('Google user: custom name wins, else Google name', () => {
  const user = { isAnonymous: false, email: 'jay@example.com', displayName: 'Jay Kiran', photoURL: 'p', metadata: { creationTime: 'Mon, 02 Nov 2026 10:00:00 GMT' } };
  expect(profileSummary({ user, displayName: '', notes })).toMatchObject({ name: 'Jay Kiran', initials: 'JK', method: 'google', email: 'jay@example.com', memberSince: '2026-11-02T10:00:00.000Z' });
  expect(profileSummary({ user, displayName: ' Jaykiran ', notes }).name).toBe('Jaykiran');
});

test('anonymous Firebase user counts as local', () => {
  expect(profileSummary({ user: { isAnonymous: true }, displayName: '', notes: [] })).toMatchObject({ method: 'local', counts: { notes: 0, tasksOpen: 0 }, memberSince: null });
});
