// The on-screen keyboard: --ray-keyboard-inset on <html> is how much of the
// bottom of the layout viewport it covers (unset when nothing does). iOS
// lays the keyboard over the page without resizing it, so position: fixed
// at the bottom ends up under the keyboard; a bottom drawer adds this to
// its inset and rises with it. Android resizes the page instead: there it
// stays unset. Only the visual viewport tells, so it is measured from it.

/** Smaller gaps are not a keyboard (a toolbar settling, rounding). */
const MIN_PX = 40;

/**
 * The px of the layout viewport's bottom that the visual viewport leaves
 * out: the keyboard, when the page is not zoomed (zoom also shrinks it).
 * @param {{ height: number, offsetTop: number, scale: number }} vv
 * @param {number} innerHeight
 */
export function keyboardInset(vv, innerHeight) {
  if (!vv || Math.abs(vv.scale - 1) > 0.01) return 0;
  const covered = Math.round(innerHeight - vv.height - vv.offsetTop);
  return covered >= MIN_PX ? covered : 0;
}

let last = 0;

function measure() {
  const px = keyboardInset(window.visualViewport, window.innerHeight);
  if (px === last) return;
  last = px;
  const root = document.documentElement.style;
  if (px) root.setProperty("--ray-keyboard-inset", `${px}px`);
  else root.removeProperty("--ray-keyboard-inset");
}

if (typeof window !== "undefined" && window.visualViewport) {
  window.visualViewport.addEventListener("resize", measure);
  window.visualViewport.addEventListener("scroll", measure);
}
