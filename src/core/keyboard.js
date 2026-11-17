/**
 * How far above the bottom of our window the keyboard's top edge is.
 * Works whether or not Android resized the window for the keyboard:
 * resized → window already ends at the keyboard → 0; edge-to-edge (not resized) → keyboard height.
 * @param {number} windowHeight  our root view's height (it starts at the top of the screen)
 * @param {number|null} keyboardTopY  keyboard's top edge in screen coordinates, null when hidden
 */
export function keyboardGap(windowHeight, keyboardTopY) {
  if (keyboardTopY == null) return 0;
  return Math.max(0, Math.round(windowHeight - keyboardTopY));
}
