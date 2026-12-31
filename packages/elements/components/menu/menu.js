// <ray-menu> + <ray-menu-item>, <ray-menu-label>, <ray-menu-divider>:
// a dropdown menu (WAI-ARIA menu button pattern) or, with `context`, a
// context menu opened at the pointer over the trigger area.
//
// Choosing an item fires `ray-select` ({ value, item }) on the menu and
// closes it (unless keep-open). An item of type="checkbox" toggles its
// `checked` first; one of type="radio" checks itself and unchecks the radio
// items of the menu with the same `name`. Before its trigger opens it, the
// menu fires a cancelable `ray-request-open` ({ event }): the place to fill
// items that depend on what was clicked, read only after it.
//
// With `native` and a native host that offers "popup_menu" (core/host.js; a
// std/ui window with core/raylang.js), it opens as the system's menu instead:
// at the pointer on a desktop; on a phone at the point pressed (context) or
// under the trigger. Its items and dividers (not labels nor nested menus),
// with the same ray-select.
//
// From code, openAt(point | element | rect, { focus }) opens it there with no
// trigger (a row of a tree, the pointer): the focus goes to the panel, the
// first or last item, or the checked one, and comes back on close to where it
// was. The pointer moves the focus as it goes over the items, so the pointer
// and the arrow keys light one row, not two.

import { RayElement, css, define } from "../../core/core.js";
import { Floating, floatingStyles } from "../../core/floating.js";
import { applyColor } from "../../core/styles.js";
import { pointRect } from "../../core/position.js";
import { getHost, hostCan } from "../../core/host.js";
import { byKeyboard } from "../../core/focus.js";
import { isRtl } from "../../core/direction.js";

const menuStyles = css`
  .panel { min-width: 12rem; padding: var(--ray-space-1); }
  .panel:focus { outline: none; }
  :host([context]) { display: contents; }
`;

export class RayMenu extends Floating {
  static properties = {
    ...Floating.properties,
    placement: { type: String, reflect: true, default: "bottom-start" },
    offset: { type: Number, default: 4 },
    context: { type: Boolean, reflect: true },
    keepOpen: { type: Boolean, reflect: true },
    native: { type: Boolean, reflect: true },
  };
  static styles = [floatingStyles, menuStyles];
  static haspopup = "menu";
  static template = `<slot name="trigger"></slot><div class="panel" part="dropdown" role="menu" tabindex="-1"><slot></slot></div>`;

  constructor() {
    super();
    this._typed = "";
    this.addEventListener("click", (e) => {
      const item = e.target.closest?.("ray-menu-item");
      if (item && this.items.includes(item)) this._choose(item);
    });
    // The pointer moves the focus (the lit row) as on a system menu; leaving
    // an item, or over a disabled one, the panel keeps it and none is lit.
    this.addEventListener("pointermove", (e) => {
      if (!this.open || e.pointerType === "touch") return;
      const item = e.target.closest?.("ray-menu-item");
      const own = item && this.items.includes(item);
      if (own && !item.disabled) {
        if (document.activeElement !== item) item.focus({ preventScroll: true });
      } else if (this._lit() && (own || (e.target.closest?.("ray-menu") === this && !this.trigger?.contains(e.target)))) {
        // A disabled item, a label, a divider or the panel's padding (not a
        // nested menu, nor the trigger).
        this.panel.focus({ preventScroll: true });
      }
    });
    this.addEventListener("pointerout", (e) => {
      if (!this.open || e.pointerType === "touch") return;
      const item = e.target.closest?.("ray-menu-item");
      if (!item || !this.items.includes(item) || item.contains(e.relatedTarget)) return;
      // Out of the menu: none lit (another row's pointermove lights it).
      if (document.activeElement === item && !this.contains(e.relatedTarget)) this.panel.focus({ preventScroll: true });
    });
  }

  /**
   * Opens the menu at `where` from code, with or without a trigger: a point
   * ({ x, y }, e.g. the pointer), an element or a DOMRect, for this opening
   * only (the trigger and `anchor` place it again the next time). `focus`:
   * "panel" (none lit, the default from a pointer), "first" (the default
   * from the keyboard), "last" or "checked" (the first checked item, else
   * the first). Already open, it moves there. On close the focus goes back
   * to where it was.
   */
  openAt(where, { focus } = {}) {
    if (where instanceof Element) this._at = () => where.getBoundingClientRect();
    else if (where && typeof where.left === "number") this._at = () => where;
    else if (where && typeof where.x === "number") {
      const r = pointRect(where.x, where.y);
      this._at = () => r;
    } else this._at = null;
    this._focusOnOpen = focus ?? (byKeyboard() ? "first" : "panel");
    if (this.open) {
      this.reposition();
      this._focus(this._focusOnOpen);
    } else {
      this.open = true;
    }
  }

  connectedCallback() {
    super.connectedCallback();
    if (!this._keys) {
      this._keys = true;
      this.panel.addEventListener("keydown", (e) => this._menuKey(e));
    }
  }

  popupKind() {
    return this.context ? null : "menu";
  }

  /** The enabled and disabled items of this menu (not of nested menus). */
  get items() {
    return [...this.querySelectorAll("ray-menu-item")].filter((i) => i.closest("ray-menu") === this);
  }

  wireTrigger(t) {
    if (this.context) {
      t.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (!this._requestOpen(e)) return;
        this._point = pointRect(e.clientX, e.clientY);
        this._focusOnOpen = byKeyboard() ? "first" : "panel";
        const openNow = () => {
          if (this.open) this.reposition();
          else this.open = true;
        };
        // The system's menu; the page's when the system cannot show one.
        if (this._native()) {
          this.popupNative().catch(openNow);
          return;
        }
        // macOS/Linux fire contextmenu on press: the release that follows,
        // outside the just-opened panel, would light-dismiss it. Open after it.
        if (e.buttons & 2) {
          window.addEventListener("pointerup", () => setTimeout(openNow, 0), { once: true, capture: true });
        } else {
          openNow();
        }
      });
      return;
    }
    t.addEventListener("click", (e) => {
      if (this._native()) {
        if (!this._requestOpen(e)) return;
        this.popupNative().catch(() => {
          this._focusOnOpen = byKeyboard() ? "first" : "panel";
          this.open = true;
        });
        return;
      }
      if (!this.open && (this.justClosed() || !this._requestOpen(e))) return;
      this._focusOnOpen = byKeyboard() ? "first" : "panel";
      this.toggle();
    });
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        this._focusOnOpen = e.key === "ArrowDown" ? "first" : "last";
        if (this.open) this._focus(this._focusOnOpen);
        else if (this._requestOpen(e)) this.open = true;
      }
    });
  }

  /**
   * Fires ray-request-open before the trigger opens the menu; false when a
   * listener cancelled it. It comes before the items are read: an app's own
   * listener on the trigger may run after the menu's.
   */
  _requestOpen(event) {
    return this.emit("ray-request-open", { event }, { cancelable: true });
  }

  _native() {
    return Boolean(this.native) && hostCan("popup_menu");
  }

  /**
   * Opens the items as the system's menu (needs a native host): at the
   * pointer on a desktop, at the point pressed or under the trigger on a
   * phone; resolves to the chosen item, or null when dismissed.
   */
  async popupNative() {
    if (!hostCan("popup_menu")) return null;
    const entries = [...this.querySelectorAll("ray-menu-item, ray-menu-divider")].filter((el) => el.closest("ray-menu") === this);
    const items = entries.map((el) => (el.localName === "ray-menu-divider"
      ? { separator: true }
      : { title: itemLabel(el), enabled: !el.disabled, ...(el.checkable ? { checked: Boolean(el.checked) } : {}) }));
    // Where a phone anchors it (a desktop opens it at the pointer): the point
    // of a context menu, else the trigger's bottom start corner.
    const r = this.anchorRect();
    const at = { x: Math.round(isRtl(this) ? r.right : r.left), y: Math.round(r.bottom) };
    const index = await getHost().popupMenu(items, at);
    const item = index === null || index === undefined ? null : entries[index];
    if (!item || item.localName !== "ray-menu-item") return null;
    this._choose(item);
    return item;
  }

  anchorRect() {
    if (this._at) return this._at();
    return this.context && this._point ? this._point : super.anchorRect();
  }

  // A context menu's trigger is the area it serves: a press there, outside
  // the panel, closes it like a system context menu (a right click reopens
  // it at the new point).
  triggerDismisses() {
    return Boolean(this.context);
  }

  toggled(open) {
    if (open) {
      // Where the focus goes back on close (a menu opened from code, or a
      // context menu, has no button to return to).
      const before = deepActive();
      if (before && !this.contains(before) && before !== document.body) this._returnTo = before;
      this._focus(this._focusOnOpen ?? "first");
    } else {
      this._point = null;
      this._at = null;
      const back = this._returnTo;
      this._returnTo = null;
      // Focus back when it was inside the menu: to the trigger, else to
      // where it was before it opened.
      if (!this.focusWasInside) return;
      const to = (!this.context && this.trigger) || (back?.isConnected ? back : null);
      to?.focus({ preventScroll: true });
    }
  }

  // Whether one of its items has the focus.
  _lit() {
    return this.items.includes(document.activeElement);
  }

  _enabled() {
    return this.items.filter((i) => !i.disabled);
  }

  // Opened by a tap or a click, the panel takes the focus and no item is
  // marked (as a system menu opened with the mouse); the arrow keys then
  // reach the items. Opened from the keyboard, the first (or last) item.
  _focus(which) {
    const items = this._enabled();
    if (!items.length || which === "panel") {
      this.panel.focus();
      return;
    }
    const current = items.indexOf(document.activeElement);
    let i;
    if (which === "checked") i = Math.max(0, items.findIndex((it) => it.checkable && it.checked));
    else if (which === "first") i = 0;
    else if (which === "last") i = items.length - 1;
    else if (which === "next") i = current < 0 ? 0 : (current + 1) % items.length;
    else i = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length;
    items[i].focus();
  }

  _menuKey(e) {
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); this._focus("next"); return;
      case "ArrowUp": e.preventDefault(); this._focus("prev"); return;
      case "Home": e.preventDefault(); this._focus("first"); return;
      case "End": e.preventDefault(); this._focus("last"); return;
      case "Tab": this.open = false; return;
      case "Enter":
      case " ": {
        const item = e.target.closest?.("ray-menu-item");
        if (item) {
          e.preventDefault();
          this._choose(item);
        }
        return;
      }
      default:
        this._typeahead(e);
    }
  }

  // Typing letters jumps to the next item starting with them.
  _typeahead(e) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    clearTimeout(this._typedTimer);
    this._typed += e.key.toLowerCase();
    this._typedTimer = setTimeout(() => { this._typed = ""; }, 500);
    const items = this._enabled();
    const current = items.indexOf(document.activeElement);
    const start = Math.max(0, current);
    const order = current < 0 ? items : [...items.slice(start + (this._typed.length === 1 ? 1 : 0)), ...items.slice(0, start + 1)];
    const hit = order.find((i) => i.textContent.trim().toLowerCase().startsWith(this._typed));
    hit?.focus();
  }

  _choose(item) {
    if (item.disabled) return;
    if (item.type === "checkbox") item.checked = !item.checked;
    else if (item.type === "radio") {
      for (const other of this.items) {
        if (other !== item && other.type === "radio" && (other.name ?? "") === (item.name ?? "")) other.checked = false;
      }
      item.checked = true;
    }
    this.emit("ray-select", { value: item.value ?? item.textContent.trim(), item });
    if (!this.keepOpen && !item.keepOpen) this.open = false;
  }
}

// The focused element, inside shadow roots too.
function deepActive() {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
}

// The text of an item without its left and right sections (icon, shortcut).
function itemLabel(item) {
  return [...item.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE || (n.nodeType === Node.ELEMENT_NODE && !n.slot))
    .map((n) => n.textContent)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

const itemStyles = css`
  :host {
    display: flex;
    align-items: center;
    gap: var(--ray-space-2);
    min-height: var(--ray-control-height-xs);
    padding: 0 var(--ray-space-2);
    font-size: var(--ray-font-size-sm);
    color: var(--ray-popover-foreground);
    border-radius: var(--ray-radius-sm);
    cursor: default;
    user-select: none;
    outline: none;
  }
  /* The lit row is the focused one: the pointer moves the focus (ray-menu). */
  :host(:focus) { background: var(--ray-accent); color: var(--ray-accent-foreground); }
  :host([color]) { color: var(--_light-color); }
  :host([color]:focus) { background: var(--_light); color: var(--_light-color); }
  :host([disabled]) { color: var(--ray-muted-foreground); background: transparent; cursor: not-allowed; opacity: 0.6; }
  .label { flex: 1; white-space: nowrap; }
  /* A checkbox or radio item keeps a column for its mark, checked or not. */
  .mark { display: none; flex: none; width: 1rem; height: 1rem; visibility: hidden; }
  :host([type="checkbox"]) .mark, :host([type="radio"]) .mark { display: inline-flex; }
  :host([checked]) .mark { visibility: visible; }
  .section { display: inline-flex; align-items: center; color: var(--ray-muted-foreground); }
  :host([color]) .section { color: inherit; }
  .section:not([data-filled]) { display: none; }
  .right { margin-inline-start: var(--ray-space-6); font-size: var(--ray-font-size-xs); }
  ::slotted(svg) { width: 1rem; height: 1rem; }
`;

export class RayMenuItem extends RayElement {
  static properties = {
    value: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    color: { type: String, reflect: true },
    type: { type: String, reflect: true, default: "item" },
    checked: { type: Boolean, reflect: true },
    name: { type: String, reflect: true },
    keepOpen: { type: Boolean, reflect: true },
  };
  static styles = [itemStyles];
  static template = `<span class="mark" part="mark" aria-hidden="true" data-ray-icon="ui.checked"></span><span class="section left" part="left-section"><slot name="left"></slot></span><span class="label" part="label"><slot></slot></span><span class="section right" part="right-section"><slot name="right"></slot></span>`;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.internals.role = "menuitem";
    for (const slot of this.shadowRoot.querySelectorAll("slot[name]")) {
      slot.addEventListener("slotchange", () => slot.parentElement.toggleAttribute("data-filled", slot.assignedNodes().length > 0));
    }
  }

  /** Whether it is a checkbox or radio item. */
  get checkable() {
    return this.type === "checkbox" || this.type === "radio";
  }

  update() {
    this.tabIndex = -1;
    this.internals.role = this.type === "checkbox" ? "menuitemcheckbox" : this.type === "radio" ? "menuitemradio" : "menuitem";
    this.internals.ariaChecked = this.checkable ? String(Boolean(this.checked)) : null;
    this.internals.ariaDisabled = this.disabled ? "true" : "false";
    if (this.color) applyColor(this, this.color);
  }
}

const labelStyles = css`
  :host {
    display: block;
    padding: var(--ray-space-2) var(--ray-space-2) var(--ray-space-1);
    font-size: var(--ray-font-size-xs);
    font-weight: var(--ray-font-weight-medium);
    color: var(--ray-muted-foreground);
  }
`;

export class RayMenuLabel extends RayElement {
  static styles = [labelStyles];
  static template = `<slot></slot>`;
  constructor() {
    super();
    this.attachInternals().role = "presentation";
  }
}

const dividerStyles = css`
  :host { display: block; height: 1px; margin: var(--ray-space-1) calc(var(--ray-space-1) * -1); background: var(--ray-border); }
`;

export class RayMenuDivider extends RayElement {
  static styles = [dividerStyles];
  constructor() {
    super();
    this.attachInternals().role = "separator";
  }
}

define("ray-menu", RayMenu);
define("ray-menu-item", RayMenuItem);
define("ray-menu-label", RayMenuLabel);
define("ray-menu-divider", RayMenuDivider);
