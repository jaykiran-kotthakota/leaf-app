import { keyboardGap } from '../keyboard';

test('window not resized (edge-to-edge): gap is the keyboard height', () => {
  // window 2400 tall, keyboard top at y=1500 → bar sits 900 above the bottom
  expect(keyboardGap(2400, 1500)).toBe(900);
});

test('window already resized to end at the keyboard: no extra gap (no double lift)', () => {
  expect(keyboardGap(1500, 1500)).toBe(0);
  expect(keyboardGap(1480, 1500)).toBe(0);
});

test('keyboard hidden: no gap', () => {
  expect(keyboardGap(2400, null)).toBe(0);
});
