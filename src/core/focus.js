// Focus helpers that see through shadow roots and slots (the flat tree), so
// components made of other components can find what is focusable.

const FOCUSABLE = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "summary",
  "[contenteditable]:not([contenteditable=false])",
  "[tabindex]",
].join(",");

function visible(el) {
  if (typeof el.checkVisibility === "function") return el.checkVisibility({ visibilityProperty: true });
  return el.getClientRects().length > 0;
}

/**
 * Tabbable elements under `root` (an element or a shadow root), in tree
 * order, descending into open shadow roots and slotted content.
 * @returns {HTMLElement[]}
 */
export function tabbables(root, { lightOnly = false } = {}) {
  const out = [];
  const walk = (node) => {
    for (const child of childrenOf(node)) {
      if (!(child instanceof HTMLElement)) continue;
      if (child.matches(FOCUSABLE) && child.tabIndex >= 0 && !child.hasAttribute("inert") && visible(child)) {
        out.push(child);
      }
      if (child.hasAttribute("inert")) continue;
      walk(child);
    }
  };
  if (lightOnly) {
    // Only the root's own (slotted) content, not its shadow root.
    for (const child of root.children) {
      if (!(child instanceof HTMLElement) || child.hasAttribute("inert")) continue;
      if (child.matches(FOCUSABLE) && child.tabIndex >= 0 && visible(child)) out.push(child);
      walk(child);
    }
  } else {
    walk(root);
  }
  return out;
}

function childrenOf(node) {
  if (node instanceof HTMLSlotElement) return node.assignedElements({ flatten: true });
  if (node instanceof Element && node.shadowRoot) return [...node.shadowRoot.children];
  return [...node.children];
}

/**
 * Focuses the first [autofocus] or tabbable element; returns whether
 * something got focus. `lightOnly`: look only at a host's own content.
 */
export function focusFirst(root, { lightOnly = false } = {}) {
  const auto = root.querySelector?.("[autofocus]");
  const target = auto ?? tabbables(root, { lightOnly })[0];
  if (!target) return false;
  target.focus({ preventScroll: true });
  return true;
}

// How the user last interacted: "keyboard" or "pointer" (null before any).
let modality = null;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) modality = "keyboard";
  }, true);
  for (const type of ["pointerdown", "mousedown", "touchstart"]) {
    document.addEventListener(type, () => { modality = "pointer"; }, { capture: true, passive: true });
  }
}

/** Whether the last interaction was with the keyboard. */
export function byKeyboard() {
  return modality === "keyboard";
}

const NOT_TEXT = new Set(["button", "checkbox", "radio", "range", "color", "file", "submit", "reset", "image"]);

/** Whether `el` is a field one types into (where focus belongs to the content). */
export function entersText(el) {
  if (el instanceof HTMLInputElement) return !NOT_TEXT.has(el.type);
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || el.isContentEditable;
}

/**
 * The initial focus of an overlay that opens (a dialog, a drawer, a popover
 * with trap-focus). Its [autofocus] element, or its first tabbable when it is
 * a field to type into or the overlay was opened from the keyboard; else
 * `panel` (focusable with tabindex="-1", no ring), so a tap or a click does
 * not light a ring on a tab or a button (WebKit shows the ring on scripted
 * focus after a tap, which focuses nothing). Tab then reaches the content.
 * Returns whether the content got focus.
 */
export function focusOnOpen(root, panel, { lightOnly = true, exclude = () => false } = {}) {
  const auto = root.querySelector?.("[autofocus]");
  const target = (auto && !exclude(auto) ? auto : null) ?? tabbables(root, { lightOnly }).find((el) => !exclude(el));
  const keyboard = byKeyboard();
  if (target && (target === auto || keyboard || entersText(target))) {
    target.focus({ preventScroll: true, focusVisible: keyboard });
    return true;
  }
  panel?.focus({ preventScroll: true });
  return false;
}
