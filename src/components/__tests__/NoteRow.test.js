import React from 'react';
import { render } from '@testing-library/react-native';
import NoteRow from '../NoteRow';

const note = { id: 'a', body: '# T\nx', pinned: false, archived: false, updatedAt: '2026-11-08T00:00:00.000Z' };

test('a note that is too large to sync shows a cloud-off marker', async () => {
  const { getByLabelText } = await render(<NoteRow note={{ ...note, syncError: 'too_large' }} onPress={() => {}} />);
  expect(getByLabelText('Too large to sync')).toBeTruthy();
});

test('a normal note has no sync marker', async () => {
  const { queryByLabelText } = await render(<NoteRow note={note} onPress={() => {}} />);
  expect(queryByLabelText('Too large to sync')).toBeNull();
});
