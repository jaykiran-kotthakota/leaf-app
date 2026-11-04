import { lightColors, darkColors } from '../colors';

test('light and dark palettes share the same keys', () => {
  expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
});

test('primary is Leaf sage', () => {
  expect(lightColors.primary).toBe('#4F6B4A');
  expect(darkColors.primary).toBe('#9DBB95');
});
