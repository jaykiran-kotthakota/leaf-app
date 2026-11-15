import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

const mockSignIn = jest.fn(async () => ({ uid: 'u', linked: true }));
const mockOrder = [];
const mockSignOut = jest.fn(async () => { mockOrder.push('signOut'); });
let mockAccount = null;
let mockAnswer = true;
jest.mock('../../sync/googleAuth', () => ({
  signInWithGoogle: (...a) => mockSignIn(...a), signOutGoogle: (...a) => mockSignOut(...a),
  currentUser: () => (mockAccount ? { isAnonymous: false, email: mockAccount.email, displayName: mockAccount.name } : null),
  saveDisplayName: async () => {},
}));
const mockUpdateSettings = jest.fn(async () => {});
jest.mock('../../data/NotesContext', () => ({ useNotes: () => ({ notes: [{ id: 'a', body: '- [ ] x' }], settings: { displayName: '' }, updateSettings: mockUpdateSettings, cloud: {}, flush: async () => {} }) }));
jest.mock('../../data/backup', () => ({ exportAll: jest.fn(async () => { mockOrder.push('export'); }) }));
jest.mock('../../components/Dialog', () => ({ useDialog: () => ({ confirm: async () => mockAnswer, notify: async () => {} }) }));
import ProfileScreen from '../ProfileScreen';

const nav = { goBack: jest.fn() };
beforeEach(() => { mockOrder.length = 0; jest.clearAllMocks(); });

test('signed out: primary "Sign in with Google" and counts', async () => {
  mockAccount = null;
  const { getByText } = await render(<ProfileScreen navigation={nav} />);
  expect(getByText('Not signed in — this phone only')).toBeTruthy();
  expect(getByText('Open tasks')).toBeTruthy();
  await fireEvent.press(getByText('Sign in with Google'));
  expect(mockSignIn).toHaveBeenCalled();
});

test('signed in: sign out confirms then signs out', async () => {
  mockAccount = { email: 'jay@example.com', name: 'Jay Kiran' };
  mockAnswer = true;
  const { getByText } = await render(<ProfileScreen navigation={nav} />);
  expect(getByText('jay@example.com')).toBeTruthy();
  await fireEvent.press(getByText('Sign out'));
  await waitFor(() => expect(mockOrder).toEqual(['signOut']));
});

test('"Export first" exports before the notes are cleared', async () => {
  mockAccount = { email: 'jay@example.com', name: 'Jay Kiran' };
  mockAnswer = 'extra';
  const { getByText } = await render(<ProfileScreen navigation={nav} />);
  await fireEvent.press(getByText('Sign out'));
  await waitFor(() => expect(mockOrder).toEqual(['export', 'signOut']));
});

test('cancelling sign out does nothing', async () => {
  mockAccount = { email: 'jay@example.com', name: 'Jay Kiran' };
  mockAnswer = false;
  const { getByText } = await render(<ProfileScreen navigation={nav} />);
  await fireEvent.press(getByText('Sign out'));
  await new Promise((r) => setTimeout(r, 10));
  expect(mockOrder).toEqual([]);
});


test('editing the name in modal stores it', async () => {
  const { getByLabelText, getByText } = await render(<ProfileScreen navigation={{ goBack: jest.fn() }} />);
  await fireEvent.press(getByLabelText('Edit profile'));
  await fireEvent.changeText(getByLabelText('Display name'), 'Jay');
  await fireEvent.press(getByText('Save'));
  expect(mockUpdateSettings).toHaveBeenCalledWith({ displayName: 'Jay' });
});

test('back button calls navigation.goBack()', async () => {
  const { getByLabelText } = await render(<ProfileScreen navigation={nav} />);
  await fireEvent.press(getByLabelText('Back'));
  expect(nav.goBack).toHaveBeenCalled();
});
