import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

let mockState;
jest.mock('../../data/NotesContext', () => ({ useNotes: () => mockState }));
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import NotesScreen from '../NotesScreen';

const old = (id) => ({ id, body: `# Old ${id}\nbody`, pinned: false, archived: false, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', openedAt: '2026-01-01T00:00:00.000Z' });
const nav = { navigate: jest.fn() };
const base = { loaded: true, patch: jest.fn(async () => {}), importMany: jest.fn(async () => {}), saveNow: jest.fn(async () => ({ saved: true })), newNote: (f) => ({ id: 'x', ...f }) };

test('empty state offers starter notes', async () => {
  mockState = { ...base, notes: [] };
  const { getByText } = await render(<NotesScreen navigation={nav} />);
  expect(getByText('A blank page.')).toBeTruthy();
  await fireEvent.press(getByText('Add 3 starter notes'));
  expect(base.importMany).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ body: expect.stringContaining('Welcome to Leaf') })]));
});

test('resurface card shows when older notes exist, and Archive patches the note', async () => {
  mockState = { ...base, notes: ['a', 'b', 'c', 'd'].map(old) };
  const { getByText, getAllByLabelText } = await render(<NotesScreen navigation={nav} />);
  expect(getByText('From your archive of thoughts')).toBeTruthy();
  await fireEvent.press(getAllByLabelText(/^Archive /)[0]);
  expect(base.patch).toHaveBeenCalledWith(expect.any(String), { archived: true });
});
