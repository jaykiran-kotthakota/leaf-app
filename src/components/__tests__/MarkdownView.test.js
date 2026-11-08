import React from 'react';
import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import MarkdownView from '../MarkdownView';

const styleOf = (el) => StyleSheet.flatten(el.props.style) || {};

test('~~a~~ renders with line-through', async () => {
  const { getByText } = await render(<MarkdownView body="x ~~gone~~ y" onToggle={() => {}} />);
  expect(styleOf(getByText('gone')).textDecorationLine).toBe('line-through');
});

test('_a_ renders italic and `c` renders monospace', async () => {
  const { getByText } = await render(<MarkdownView body="an _em_ and `code`" onToggle={() => {}} />);
  expect(styleOf(getByText('em')).fontStyle).toBe('italic');
  expect(styleOf(getByText('code')).fontFamily).toMatch(/mono|menlo/i);
});

test('> q renders as a quote', async () => {
  const { getByLabelText, getByText } = await render(<MarkdownView body="> wise words" onToggle={() => {}} />);
  expect(getByLabelText('Quote')).toBeTruthy();
  expect(getByText('wise words')).toBeTruthy();
});

test('--- renders a divider', async () => {
  const { getByLabelText, queryByText } = await render(<MarkdownView body={'a\n---\nb'} onToggle={() => {}} />);
  expect(getByLabelText('Divider')).toBeTruthy();
  expect(queryByText('---')).toBeNull();
});

test('links render their text as a link', async () => {
  const { getByRole } = await render(<MarkdownView body="see [docs](https://x.dev)" onToggle={() => {}} />);
  expect(getByRole('link')).toBeTruthy();
});
