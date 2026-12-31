// <ray-tooltip label="…">: a short hint shown on hover and focus of its
// child. The label also becomes the child's accessible description.
//
// <ray-tooltip for-titles>, once per page and with no child, is the tooltip
// of every element with a `title` (or `data-tooltip`) attribute, in shadow
// roots too: shown on hover and keyboard focus, so a finished interface
// gets it without wrapping each element. While the pointer is over one, its
// title is set aside (no native tooltip on top) and put back on leaving.
// Going from one to the next while it shows, the next shows at once.

import { css, define, uid } from "../../core/core.js";
import { Floating, floatingStyles } from "../../core/floating.js";
import { applyColor } from "../../core/styles.js";

const styles = css`
  :host { display: inline-flex; }
  .panel {
    max-width: 20rem;
    padding: var(--ray-space-1) var(--ray-space-2);
    font-size: var(--ray-font-size-xs);
    line-height: var(--ray-line-height-sm);
    /* Light: the inverted slab. Dark: a raised gray with light text, not a
       white slab that glares on the dark page (as the system tooltips). */
    color: light-dark(var(--ray-background), var(--ray-foreground));
    background: light-dark(var(--ray-foreground), var(--ray-raised));
    border: 0;
    border-radius: var(--ray-radius-sm);
    box-shadow: var(--ray-shadow-sm);
    pointer-events: none;
    white-space: normal;
    overflow: visible;
  }
  .panel[data-colored] { color: var(--_contrast); background: var(--_filled); }
`;

export class RayTooltip extends Floating {
  static properties = {
    ...Floating.properties,
    label: { type: String },
    placement: { type: String, reflect: true, default: "top" },
    offset: { type: Number, default: 6 },
    openDelay: { type: Number, default: 300 },
    closeDelay: { type: Number, default: 0 },
    color: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    forTitles: { type: Boolean, reflect: true, attribute: "for-titles" },
  };
  static styles = [floatingStyles, styles];
  static popoverMode = "manual";
  static lightDismiss = false;
  static haspopup = null;
  static triggerSlot = "slot:not([name])";
  static template = `<slot></slot><div class="panel" part="tooltip" role="tooltip"></div>`;

  constructor() {
    super();
    this._open = () => this._schedule(true);
    this._close = () => this._schedule(false);
    this._esc = (e) => { if (e.key === "Escape") this._schedule(false, 0); };
    this._target = null;
    this._delegate = {
      pointerover: (e) => { if (e.pointerType !== "touch") this._enter(titled(e.composedPath()[0], this._target), true); },
      // Where the pointer goes: the same element (a child of it), the next
      // one (at once, while it shows) or none.
      pointerout: (e) => { if (e.pointerType !== "touch" && this._target) this._enter(titled(e.relatedTarget, this._target), true); },
      focusin: (e) => this._enter(titled(e.composedPath()[0], this._target), false),
      focusout: () => this._enter(null),
      pointerdown: () => this._enter(null, false, 0),
    };
  }

  // The delegated tooltip moves to `el` (null: it leaves).
  _enter(el, byPointer = false, delay) {
    if (el === this._target) return;
    this._restore();
    this._target = el ?? null;
    if (!el) {
      this._schedule(false, delay);
      return;
    }
    const text = el.getAttribute("data-tooltip") || el.getAttribute("title") || "";
    if (byPointer && el.hasAttribute("title")) {
      // Set aside, so the native tooltip does not show over ours.
      this._title = el.getAttribute("title");
      el.removeAttribute("title");
    }
    this.anchor = el;
    this.label = text;
    // Warm: from one to the next while it shows, at once (the update moves it).
    if (this.open && text) clearTimeout(this._timer);
    else this._schedule(true);
  }

  _restore() {
    const el = this._target;
    if (el && this._title !== undefined && !el.hasAttribute("title")) el.setAttribute("title", this._title);
    this._title = undefined;
  }

  _listen(on) {
    if (on === Boolean(this._listening)) return;
    this._listening = on;
    for (const [type, fn] of Object.entries(this._delegate)) {
      if (on) document.addEventListener(type, fn, true);
      else document.removeEventListener(type, fn, true);
    }
    if (!on) this._enter(null, false, 0);
  }

  wireTrigger(t) {
    // The description lives in the light DOM (an unassigned, unrendered child)
    // so the trigger can reference it by id.
    if (!this._desc) {
      this._desc = document.createElement("span");
      this._desc.slot = "description";
      this._desc.id = uid("tooltip");
      this._desc.hidden = true;
      this.append(this._desc);
    }
    const ids = new Set((t.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean));
    ids.add(this._desc.id);
    t.setAttribute("aria-describedby", [...ids].join(" "));
  }

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener("pointerenter", this._open);
    this.addEventListener("pointerleave", this._close);
    this.addEventListener("focusin", this._open);
    this.addEventListener("focusout", this._close);
    this.addEventListener("pointerdown", this._close);
    document.addEventListener("keydown", this._esc);
    if (this.forTitles) this._listen(true);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("keydown", this._esc);
    this._listen(false);
    clearTimeout(this._timer);
  }

  update(changed) {
    if (this.isConnected) this._listen(Boolean(this.forTitles));
    this.panel.textContent = this.label ?? "";
    if (this._desc) this._desc.textContent = this.label ?? "";
    this.panel.toggleAttribute("data-colored", Boolean(this.color));
    if (this.color) applyColor(this.panel, this.color);
    if ((this.disabled || !this.label) && this.open) this.commitProperty("open", false);
    super.update(changed);
  }

  _schedule(open, delay = open ? this.openDelay : this.closeDelay) {
    clearTimeout(this._timer);
    if (open && (this.disabled || !this.label)) return;
    const apply = () => { this.open = open; };
    if (delay > 0) this._timer = setTimeout(apply, delay);
    else apply();
  }
}

// The nearest element from `node` up (through slots and open shadow roots,
// as an event's path) with a title or data-tooltip, or null; none inside a
// ray-tooltip (a wrapped child has its own). `current` counts as titled:
// its title is set aside while it shows.
function titled(node, current) {
  for (let n = node; n; n = n.assignedSlot ?? n.parentNode ?? n.host) {
    if (!(n instanceof Element)) continue;
    if (n === current) return n;
    if (n.localName === "ray-tooltip") return null;
    if (n.hasAttribute("data-tooltip") || n.getAttribute("title")) return n;
  }
  return null;
}

define("ray-tooltip", RayTooltip);
