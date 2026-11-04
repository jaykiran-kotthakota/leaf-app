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

test('pressing Enter after a dated task pins the date and continues the list', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: {} }} />);
  const input = getByLabelText('Note text');
  await fireEvent.changeText(input, '- [ ] call bank tomorrow 5pm');
  await fireEvent(input, 'selectionChange', { nativeEvent: { selection: { start: 28, end: 28 } } });
  await fireEvent.changeText(input, '- [ ] call bank tomorrow 5pm\n');
  const last = mockApi.edit.mock.calls.at(-1)[0].body;
  expect(last).toMatch(/^- \[ \] call bank @\d{4}-\d{2}-\d{2} 17:00\n- \[ \] $/);
});

test('a new note pinned before typing keeps the pin on first save', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: {} }} />);
  await fireEvent.press(getByLabelText('Pin note'));
  await fireEvent.changeText(getByLabelText('Note text'), 'idea');
  expect(mockApi.edit).toHaveBeenLastCalledWith(expect.objectContaining({ body: 'idea', pinned: true }), expect.anything());
});
