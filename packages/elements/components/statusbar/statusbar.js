// <ray-statusbar> + <ray-statusbar-item>: the bar at the bottom of an editor
// window (ray-sublime): items on the left, items on the right (slot="right").
// An item with `action` is a button; the others are plain text.
//
// When the items do not fit, the bar makes room (overflow="menu", the
// default): first the items with a `short` text show it, then the items go,
// the lowest `priority` first (on a tie, the ones nearest the middle), to a
// "…" menu at the end of the left side that opens them as the bar would (a
// click on the item). `ray-overflow` reports the items set aside.

import { RayElement, css, define, defineStrings } from "../../core/core.js";
import { applyColor } from "../../core/styles.js";
import "../menu/menu.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "statusbar.label": "Status bar",
  "statusbar.more": "More",
};
defineStrings(STRINGS);

const barStyles = css`
  /* size: small steps between a compact editor bar and a roomy one. The
     items inherit the icon size (--_sb-icon) and the item padding. */
  :host { --_h: 1.5rem; --_fs: var(--ray-font-size-xs); --_sb-icon: 0.875rem; --_sb-px: var(--ray-space-2); }
  :host([size="xs"]) { --_h: 1.375rem; --_sb-icon: 0.75rem; --_sb-px: 0.375rem; }
  :host([size="md"]) { --_h: 1.75rem; --_sb-icon: 0.9375rem; --_sb-px: 0.625rem; }
  :host([size="lg"]) { --_h: 2rem; --_fs: var(--ray-font-size-sm); --_sb-icon: 1rem; --_sb-px: var(--ray-space-3); }
  :host {
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    gap: var(--ray-space-4);
    min-height: var(--_h);
    padding: 0 var(--ray-space-2);
    font-size: var(--_fs);
    color: var(--ray-muted-foreground);
    background: var(--ray-subtle);
    border-top: 1px solid var(--ray-border);
    user-select: none;
  }
  :host([variant="accent"]) {
    color: var(--ray-primary-foreground);
    background: var(--ray-primary);
    border-top-color: transparent;
    /* Inherited by the items (no :host-context() in WebKit/Firefox). */
    --_item-hover: rgb(255 255 255 / 0.15);
    --_item-hover-color: var(--ray-primary-foreground);
  }
  .side { display: flex; align-items: stretch; gap: 0.125rem; min-width: 0; }
  /* Measuring: each item at its full width, so an overflow shows. */
  :host([data-measuring]) .side { flex: none; }
  :host([data-measuring]) ::slotted(*) { flex-shrink: 0; }
  ::slotted([data-overflow]) { display: none !important; }
  .more { display: inline-flex; }
  .more[hidden] { display: none; }
  .more-button {
    display: inline-flex;
    align-items: center;
    padding: 0 var(--_sb-px, var(--ray-space-2));
    font: inherit;
    color: inherit;
    background: transparent;
    border: 0;
    border-radius: var(--ray-radius-sm);
    cursor: pointer;
  }
  .more-button:hover { color: var(--_item-hover-color, var(--ray-foreground)); background: var(--_item-hover, var(--ray-accent)); }
  .more-button [data-ray-icon] { width: var(--_sb-icon); height: var(--_sb-icon); }
`;

export class RayStatusbar extends RayElement {
  static properties = {
    variant: { type: String, reflect: true, default: "default" },
    size: { type: String, reflect: true, default: "sm" },
    overflow: { type: String, reflect: true, default: "menu" },
  };
  static styles = [barStyles];
  static template = `<div class="side" part="left"><slot></slot><span class="more" hidden><ray-menu placement="top-start"><button slot="trigger" class="more-button focus-ring" part="more" type="button"><span data-ray-icon="ui.more" aria-hidden="true"></span></button></ray-menu></span></div><div class="side" part="right"><slot name="right"></slot></div>`;

  #name = null;
  #frame = 0;
  #aside = [];
  #ro = null;
  #mo = null;

  constructor() {
    super();
    this.attachInternals().role = "group";
    this.more = this.$(".more");
    this.menu = this.$("ray-menu");
    this.menu.addEventListener("ray-select", (e) => {
      e.stopPropagation();
      const item = e.detail.item._source;
      if (item?.action) item.click();
    });
    for (const slot of this.shadowRoot.querySelectorAll("slot")) slot.addEventListener("slotchange", () => this.fit());
  }

  connectedCallback() {
    super.connectedCallback();
    this.#ro ??= new ResizeObserver(() => this.fit());
    this.#ro.observe(this);
    // The items' texts change (a line number, a count): fit again.
    this.#mo ??= new MutationObserver(() => this.fit());
    this.#mo.observe(this, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["short", "priority", "hidden", "label"] });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#ro?.disconnect();
    this.#mo?.disconnect();
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  /** The items set aside to the "…" menu (overflow="menu" or "hide"). */
  get overflowItems() {
    return [...this.#aside];
  }

  /** Fits the items to the width, on the next frame (it also follows resizes and text changes). */
  fit() {
    if (this.#frame || !this.isConnected) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this._fit();
    });
  }

  _items() {
    return [...this.children].filter((el) => el.localName === "ray-statusbar-item" && !el.hidden);
  }

  _fit() {
    const items = this._items();
    const before = this.#aside;
    // From the full bar.
    for (const el of items) {
      el.toggleAttribute("data-short", false);
      el.toggleAttribute("data-overflow", false);
    }
    this.more.hidden = true;
    const aside = [];
    if (this.overflow !== "none" && items.length) {
      this.setAttribute("data-measuring", "");
      const fits = () => this.scrollWidth <= this.clientWidth + 1;
      // Who goes first: the lowest priority; on a tie, nearest the middle
      // (the left side from its end, the right side from its start, in turn).
      const left = items.filter((el) => el.slot !== "right").reverse();
      const right = items.filter((el) => el.slot === "right");
      const rank = new Map([...left.map((el, i) => [el, 2 * i]), ...right.map((el, i) => [el, 2 * i + 1])]);
      const order = [...items].sort((a, b) => (Number(a.priority) || 0) - (Number(b.priority) || 0) || rank.get(a) - rank.get(b));
      for (const el of order) {
        if (fits()) break;
        if (el.short) el.toggleAttribute("data-short", true);
      }
      for (const el of order) {
        if (fits()) break;
        el.toggleAttribute("data-overflow", true);
        aside.push(el);
        if (this.overflow === "menu") this.more.hidden = false;
      }
      this.removeAttribute("data-measuring");
    }
    this.#aside = aside;
    if (this.overflow === "menu") this._fillMenu(aside);
    if (aside.length !== before.length || aside.some((el, i) => el !== before[i])) {
      this.emit("ray-overflow", { items: [...aside] });
    }
  }

  // The menu lists them in the bar's order.
  _fillMenu(aside) {
    if (!aside.length) {
      this.menu.open = false;
      this.menu.replaceChildren(this.menu.trigger);
      return;
    }
    const inBar = this._items().filter((el) => aside.includes(el));
    const entries = inBar.map((el) => {
      const mi = document.createElement("ray-menu-item");
      mi._source = el;
      mi.textContent = el.label || el.textContent.trim();
      if (el.color) mi.setAttribute("color", el.color);
      if (!el.action) mi.setAttribute("data-plain", "");
      return mi;
    });
    this.menu.replaceChildren(this.menu.trigger, ...entries);
  }

  update() {
    const more = this.t("statusbar.more");
    const button = this.$(".more-button");
    if (button.getAttribute("aria-label") !== more) {
      button.setAttribute("aria-label", more);
      button.title = more;
    }
    // A default name, in the page's language; an aria-label of the app's stays.
    const own = this.getAttribute("aria-label");
    if (own === null || own === this.#name) {
      this.#name = this.t("statusbar.label");
      if (own !== this.#name) this.setAttribute("aria-label", this.#name);
    }
  }
}

const itemStyles = css`
  :host { display: inline-flex; min-width: 0; }
  .item {
    display: inline-flex;
    align-items: center;
    gap: var(--ray-space-1);
    min-width: 0;
    padding: 0 var(--_sb-px, var(--ray-space-2));
    font: inherit;
    color: inherit;
    white-space: nowrap;
    background: transparent;
    border: 0;
    border-radius: var(--ray-radius-sm);
  }
  .label { overflow: hidden; text-overflow: ellipsis; }
  /* The bar has no room: the short text instead of the content. */
  .short { display: none; }
  :host([data-short]) .short { display: inline; }
  :host([data-short]) .label { display: none; }
  button.item { cursor: pointer; }
  button.item:hover { color: var(--_item-hover-color, var(--ray-foreground)); background: var(--_item-hover, var(--ray-accent)); }
  :host([color]) .item { color: var(--_light-color); }
  .icon { display: inline-flex; }
  .icon:not([data-filled]) { display: none; }
  ::slotted(svg) { width: var(--_sb-icon, 0.875rem); height: var(--_sb-icon, 0.875rem); }
  ::slotted(ray-icon) { --ray-icon-size: var(--_sb-icon, 0.875rem); }
`;

export class RayStatusbarItem extends RayElement {
  static delegatesFocus = true;
  static properties = {
    action: { type: Boolean, reflect: true },
    color: { type: String, reflect: true },
    label: { type: String },
    short: { type: String, reflect: true },
    priority: { type: Number, reflect: true, default: 0 },
  };
  static styles = [itemStyles];

  update() {
    const tag = this.action ? "button" : "span";
    if (!this._el || this._el.localName !== tag) {
      this._el?.remove();
      const el = document.createElement(tag);
      el.className = "item focus-ring";
      el.setAttribute("part", "item");
      if (tag === "button") el.type = "button";
      el.innerHTML = `<span class="icon"><slot name="icon"></slot></span><span class="label"><slot></slot></span><span class="short" part="short"></span>`;
      const slot = el.querySelector('slot[name="icon"]');
      slot.addEventListener("slotchange", () => slot.parentElement.toggleAttribute("data-filled", slot.assignedNodes().length > 0));
      this.shadowRoot.append(el);
      this._el = el;
    }
    if (this.color) applyColor(this, this.color);
    this._el.querySelector(".short").textContent = this.short ?? "";
    // The label names a button whose content is only an icon or a short count.
    if (this.label) {
      this._el.setAttribute("aria-label", this.label);
      this._el.title = this.label;
    } else {
      this._el.removeAttribute("aria-label");
      this._el.removeAttribute("title");
    }
  }
}

define("ray-statusbar", RayStatusbar);
define("ray-statusbar-item", RayStatusbarItem);
