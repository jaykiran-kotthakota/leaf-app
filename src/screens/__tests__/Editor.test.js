import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

const mockNote = { id: 'n1', body: '# Shop\n- [ ] milk', pinned: false, archived: false, createdAt: 'x', updatedAt: 'x', openedAt: 'x' };
const mockApi = {
  notes: [mockNote], edit: jest.fn(), flush: jest.fn(async () => {}), patch: jest.fn(), remove: jest.fn(),
  newNote: (f) => ({ id: 'new', body: '', pinned: false, archived: false, ...f }),
};
jest.mock('../../data/NotesContext', () => ({ useNotes: () => mockApi }));
import EditorScreen from '../EditorScreen';

const nav = { goBack: jest.fn(), navigate: jest.fn(), addListener: () => () => {} };
beforeEach(() => jest.clearAllMocks());

test('typing schedules a debounced save of the note', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  await fireEvent.changeText(getByLabelText('Note text'), '# Shop\n- [ ] milk\nbread');
  expect(mockApi.edit).toHaveBeenCalledWith(expect.objectContaining({ id: 'n1', body: '# Shop\n- [ ] milk\nbread' }), expect.anything());
});

test('new note is not saved until something is typed', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: {} }} />);
  expect(mockApi.edit).not.toHaveBeenCalled();
  await fireEvent.changeText(getByLabelText('Note text'), 'idea');
  expect(mockApi.edit).toHaveBeenCalledWith(expect.objectContaining({ id: 'new', body: 'idea' }), expect.anything());
});

test('read mode renders tappable checkboxes that toggle the body', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  await fireEvent.press(getByLabelText('Read mode'));
  await fireEvent.press(getByLabelText('Toggle milk'));
  expect(mockApi.edit).toHaveBeenCalledWith(expect.objectContaining({ body: '# Shop\n- [x] milk' }), expect.anything());
});

test('pin uses patch (no revision)', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  await fireEvent.press(getByLabelText('Pin note'));
  expect(mockApi.patch).toHaveBeenCalledWith('n1', { pinned: true });
});
