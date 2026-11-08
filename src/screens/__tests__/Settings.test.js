import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { DialogProvider } from '../../components/Dialog';

const mockNotes = { notes: [{ id: 'a', body: 'x' }], settings: {}, updateSettings: jest.fn(), importMany: jest.fn(async () => {}) };
jest.mock('../../data/NotesContext', () => ({ useNotes: () => mockNotes }));
jest.mock('../../data/backup', () => ({ exportAll: jest.fn(async () => {}), pickImport: jest.fn() }));
jest.mock('../../components/UpdateCard', () => () => null);
jest.mock('../../components/AccountCard', () => () => null);
import { exportAll, pickImport } from '../../data/backup';
import SettingsScreen from '../SettingsScreen';

const mount = () => render(<DialogProvider><SettingsScreen /></DialogProvider>);

test('a finished export shows a toast, not a dialog', async () => {
  const { getByText, findByText, queryByText } = await mount();
  await fireEvent.press(getByText('Export all notes'));
  expect(await findByText('Exported 1 note')).toBeTruthy();
  expect(queryByText('OK')).toBeNull();
});

test('a finished import shows a toast', async () => {
  pickImport.mockResolvedValueOnce([{ id: 'b' }, { id: 'c' }]);
  const { getByText, findByText } = await mount();
  await fireEvent.press(getByText('Import notes'));
  expect(await findByText('Added 2 notes')).toBeTruthy();
});

test('a failed export shows an in-app dialog', async () => {
  exportAll.mockRejectedValueOnce(new Error('disk full'));
  const { getByText, findByText } = await mount();
  await fireEvent.press(getByText('Export all notes'));
  expect(await findByText("Export didn't finish")).toBeTruthy();
  await fireEvent.press(getByText('OK'));
  await waitFor(() => expect(() => getByText("Export didn't finish")).toThrow());
});
