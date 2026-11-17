import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

const mockNote = { id: 'n1', body: '# Shop\n- [ ] milk', pinned: false, archived: false, createdAt: 'x', updatedAt: 'x', openedAt: 'x' };
const mockApi = {
  notes: [mockNote], edit: jest.fn(), flush: jest.fn(async () => {}), patch: jest.fn(), remove: jest.fn(),
  newNote: (f) => ({ id: 'new', body: '', pinned: false, archived: false, ...f }),
};
jest.mock('../../data/NotesContext', () => ({ useNotes: () => mockApi }));
import EditorScreen from '../EditorScreen';

const nav = { goBack: jest.fn(), navigate: jest.fn(), addListener: () => () => {} };
beforeEach(() => jest.clearAllMocks());

test('an existing note opens in view mode', async () => {
  const { queryByLabelText, getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  expect(queryByLabelText('Note text')).toBeNull();
  expect(getByLabelText('Toggle milk')).toBeTruthy();
});

test('a new note opens in edit mode with autofocus', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: {} }} />);
  expect(getByLabelText('Note text').props.autoFocus).toBe(true);
});

test('tapping the body in view mode switches to edit mode', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  await fireEvent.press(getByLabelText('Edit note body'));
  expect(getByLabelText('Note text')).toBeTruthy();
});

test('tapping a checkbox toggles and stays in view mode', async () => {
  const { getByLabelText, queryByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  await fireEvent.press(getByLabelText('Toggle milk'), { stopPropagation: jest.fn() });
  expect(mockApi.edit).toHaveBeenCalledWith(expect.objectContaining({ body: '# Shop\n- [x] milk' }), expect.anything());
  expect(queryByLabelText('Note text')).toBeNull();
});

test('the toolbar button toggles between modes', async () => {
  const { getByLabelText, queryByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  await fireEvent.press(getByLabelText('Edit mode'));
  expect(getByLabelText('Note text')).toBeTruthy();
  await fireEvent.press(getByLabelText('Read mode'));
  expect(queryByLabelText('Note text')).toBeNull();
});

test('typing schedules a debounced save of the note', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  await fireEvent.press(getByLabelText('Edit mode'));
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

test('format bar shows only in edit mode and applies a format at the cursor', async () => {
  const { getByLabelText, queryByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} />);
  expect(queryByLabelText('Format: Heading 1')).toBeNull();
  await fireEvent.press(getByLabelText('Edit mode'));
  const input = getByLabelText('Note text');
  await fireEvent(input, 'selectionChange', { nativeEvent: { selection: { start: 0, end: 6 } } });
  await fireEvent.press(getByLabelText('Format: Bullet list'));
  expect(mockApi.edit).toHaveBeenLastCalledWith(expect.objectContaining({ body: '- Shop\n- [ ] milk' }), expect.anything());
});

test('delete asks with an in-app dialog, then removes the note', async () => {
  const { DialogProvider } = require('../../components/Dialog');
  const { getByLabelText, findByText } = await render(<DialogProvider><EditorScreen navigation={nav} route={{ params: { id: 'n1' } }} /></DialogProvider>);
  await fireEvent.press(getByLabelText('Delete'));
  expect(await findByText('Delete note?')).toBeTruthy();
  expect(mockApi.remove).not.toHaveBeenCalled();
  await fireEvent.press(getByLabelText('Delete note'));
  await waitFor(() => expect(mockApi.remove).toHaveBeenCalledWith('n1'));
  expect(nav.goBack).toHaveBeenCalled();
});

test('the checklist template opens a new note in edit mode with "- [ ] "', async () => {
  const { getByLabelText } = await render(<EditorScreen navigation={nav} route={{ params: { template: 'checklist' } }} />);
  const input = getByLabelText('Note text');
  expect(input.props.value).toBe('- [ ] ');
  expect(input.props.autoFocus).toBe(true);
});
