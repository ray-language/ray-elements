// <ray-bottom-nav>: the bottom navigation bar of a phone app (Material's
// navigation bar, the iOS tab bar): three to five destinations, an icon and
// a label each, the current one marked by a pill behind its icon.
//
// Links (<ray-bottom-nav-item href>) mark the page they lead to
// (aria-current="page"); without href it is a control: `value` and
// `change`, like a segmented control. An item with `action` is a button
// (a prominent "New" in the middle): it fires ray-select, it is not a
// destination.
//
// Options, together or apart: variant="floating" (a rounded bar off the
// edges), overlay (in a ray-app-shell, over the content, which scrolls under
// it), glass (translucent and blurred: what scrolls under it shows through) and
// minimize-on-scroll (floating only: it shrinks to a pill with the current
// destination while the content scrolls down; a tap or scrolling up brings
// it back). indicator="bubble" marks the current destination with a capsule
// behind its icon and label that slides to the new one, and packs the items
// tighter.
// native: in a raylang app on a phone (core/raylang.js), the system's tab
// bar takes its place (UITabBar on iOS, Material's on Android): its
// destinations, labels, badges and icons, an item's native-icon
// ("sf:house.fill") first and its own icon drawn as an image otherwise,
// the selected tab in the color of the current item here (`color`, or the
// theme's primary), again when the theme changes. A tap there clicks the
// item, so value, change, links and actions work the same; where the system
// has no bar, this one shows.
// hide-on-scroll slides it away while the content scrolls down (the
// scroller of its ray-app-shell, `scroll-target` or the window); `fixed`
// pins it to the bottom of the window. Clear of the home indicator
// (safe-area inset).

import { RayElement, css, define, defineStrings, onThemeChange } from "../../core/core.js";
import { applyColor, reducedTransparency } from "../../core/styles.js";
import { scrollerOf, watchScroll } from "../../core/scroll.js";
import { duration, easing, motionAllowed } from "../../core/motion.js";
import { getHost, hostCan, onHostChange } from "../../core/host.js";
import { getIcon, hasFilled, onIconsChange } from "../../core/icons.js";
import { parseColor, toHex } from "../../core/color.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "bottom-nav.label": "Main",
  "bottom-nav.badge": "{label}, {badge}",
  "bottom-nav.dot": "{label}, new",
};
defineStrings(STRINGS);

// An item's value: its own, else its href, else its label.
const valueOf = (item) => item.value ?? item.href ?? item.label;

// The stroke of the icons on the page. Read from the bar: with the system's
// bar on screen it is display: none, and WebKit then gives its items no
// inherited custom properties.
const ICON_STROKE = 1.75;
const iconStroke = (nav) => parseFloat(getComputedStyle(nav).getPropertyValue("--ray-bottom-nav-icon-stroke")) || ICON_STROKE;

// The size of the icons drawn for the system's tab bar (a template: only
// their alpha counts), px.
const TAB_ICON_PX = 96;
const tabIcons = new Map();
onIconsChange(() => tabIcons.clear());

/**
 * A registered icon as a PNG in base64 ("" when there is none): its line
 * version, as the page draws the tabs that are not current (the system uses
 * one image for every state), with the page's stroke.
 */
function tabIcon(name, stroke) {
  if (!name || name === "none") return Promise.resolve("");
  const key = `${name} ${stroke}`;
  let png = tabIcons.get(key);
  if (!png) {
    png = drawIcon(getIcon(name), stroke).catch(() => "");
    tabIcons.set(key, png);
  }
  return png;
}

async function drawIcon(markup, stroke) {
  const t = document.createElement("template");
  t.innerHTML = markup;
  const svg = t.content.querySelector("svg");
  if (!svg) return "";
  // The stroke the page gives it (--ray-icon-stroke); an icon's own inline
  // style still wins, as on the page.
  if (stroke) svg.setAttribute("stroke-width", stroke);
  svg.setAttribute("width", TAB_ICON_PX);
  svg.setAttribute("height", TAB_ICON_PX);
  svg.setAttribute("color", "#000");
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TAB_ICON_PX;
  canvas.getContext("2d").drawImage(img, 0, 0, TAB_ICON_PX, TAB_ICON_PX);
  return canvas.toDataURL("image/png").split(",")[1] ?? "";
}

const navStyles = css`
  :host {
    display: grid;
    grid-template-rows: 1fr;
    position: relative;
    z-index: 2;
    transition: grid-template-rows var(--ray-duration-base) var(--ray-easing-standard), translate var(--ray-duration-base) var(--ray-easing-standard);
  }
  :host([hidden]) { display: none; }
  /* native: the system's bar is the one on screen. */
  :host([data-native]) { display: none; }
  :host([fixed]) { position: fixed; inset: auto 0 0 0; }
  /* Its border, padding and raised action would still show: clip them. */
  :host([data-concealed="flow"]) { grid-template-rows: 0fr; clip-path: inset(0); }
  :host([data-concealed="over"]) { translate: 0 100%; }
  .fold { min-height: 0; }
  nav {
    box-sizing: border-box;
    position: relative;
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    align-items: stretch;
    padding: var(--ray-space-1) max(var(--ray-space-1), env(safe-area-inset-right, 0px)) max(var(--ray-space-1), env(safe-area-inset-bottom, 0px)) max(var(--ray-space-1), env(safe-area-inset-left, 0px)); /* physical */
    background: var(--ray-bottom-nav, var(--ray-background));
    border-top: 1px solid var(--ray-border);
  }
  :host([variant="floating"]) { padding: 0 var(--ray-space-3) max(var(--ray-space-3), env(safe-area-inset-bottom, 0px)); }
  :host([variant="floating"][data-concealed="flow"]) { padding-bottom: 0; }
  :host([variant="floating"]) nav { --_shadow: var(--ray-shadow-lg); padding-bottom: var(--ray-space-1); border: 1px solid var(--ray-border); border-radius: var(--ray-radius-full); box-shadow: var(--_shadow); overflow: visible; }
  /* The items paint over the bubble. */
  ::slotted(ray-bottom-nav-item) { position: relative; }
  /* indicator="bubble": one capsule behind the current item, placed from the
     bar's edge (--_bx/--_by/--_bw/--_bh, set by #place) and sliding, with a
     slight overshoot, to the next. */
  .bubble {
    position: absolute;
    top: 0;
    left: 0; /* physical */
    width: var(--_bw, 0px);
    height: var(--_bh, 0px);
    translate: var(--_bx, 0px) var(--_by, 0px);
    border-radius: var(--ray-radius-full);
    background-color: var(--ray-bottom-nav-bubble, color-mix(in srgb, var(--ray-foreground) 8%, transparent));
    opacity: 0;
    pointer-events: none;
    transition:
      opacity var(--ray-duration-fast),
      translate calc(var(--ray-duration-slow) * 1.5) cubic-bezier(0.3, 1.25, 0.5, 1),
      width calc(var(--ray-duration-slow) * 1.5) cubic-bezier(0.3, 1.25, 0.5, 1),
      height calc(var(--ray-duration-slow) * 1.5) var(--ray-easing-standard),
      background-color var(--ray-duration-base);
  }
  :host([indicator="bubble"]:not([data-minimized])) .bubble[data-on] { opacity: 1; }
  /* glass: translucent and blurred, so what scrolls under it shows through
     as soft shapes. A material, not an imitation of one system's: tint and
     blur only. --ray-bottom-nav-glass-tint (24%) and -blur (9px) tune it. */
  :host([glass]) nav {
    background: color-mix(in srgb, var(--ray-bottom-nav, var(--ray-background)) var(--ray-bottom-nav-glass-tint, 24%), transparent);
    -webkit-backdrop-filter: blur(var(--ray-bottom-nav-glass-blur, 9px)) saturate(1.8);
    backdrop-filter: blur(var(--ray-bottom-nav-glass-blur, 9px)) saturate(1.8);
    border-color: color-mix(in srgb, var(--ray-foreground) 12%, transparent);
  }
  /* Where WebKit exposes Apple's own material (-apple-visual-effect, private:
     a WKWebView whose app turns on the system appearance), the system's
     glass replaces the blur. Elsewhere this rule does not apply. */
  @supports (-apple-visual-effect: -apple-system-glass-material) {
    :host([glass]) nav {
      -apple-visual-effect: -apple-system-glass-material;
      background: none;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
      box-shadow: var(--_shadow, none);
    }
  }
  /* Less transparency asked for: glass turns into the solid bar. */
  ${reducedTransparency(`
    :host([glass]) nav {
      -apple-visual-effect: none;
      background: var(--ray-bottom-nav, var(--ray-background));
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  `)}
  /* overlay, over the content of a ray-app-shell: the gaps around the bar
     let taps through to the content. */
  :host([data-overlay]) { pointer-events: none; }
  :host([data-overlay]) nav { pointer-events: auto; }
  /* minimize-on-scroll: a pill with the current destination. */
  :host([data-minimized]) nav { width: max-content; grid-auto-columns: auto; padding-bottom: 0; }
  :host([data-minimized]) ::slotted(ray-bottom-nav-item:not([active])) { display: none; }
  @media (prefers-reduced-motion: reduce) { :host, nav, .bubble { transition: none; } }
`;

const itemStyles = css`
  :host {
    display: block;
    min-width: 0;
  }
  :host([hidden]) { display: none; }
  .slot-host { display: contents; }
  .item {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    width: 100%;
    min-height: 3.5rem;
    padding: 0.375rem 0.25rem;
    margin: 0;
    font: inherit;
    color: var(--ray-muted-foreground);
    text-decoration: none;
    background: none;
    border: 0;
    border-radius: var(--ray-radius-md);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color var(--ray-duration-fast);
  }
  .item:focus-visible { outline: var(--ray-focus-ring-width) solid var(--ray-ring); outline-offset: -2px; }
  .item:hover { color: var(--ray-foreground); }
  :host([active]) .item { color: var(--_light-color); }
  :host([disabled]) .item { opacity: 0.45; cursor: not-allowed; }
  .icon-wrap {
    position: relative;
    display: grid;
    place-items: center;
    width: 3.5rem;
    height: 2rem;
    border-radius: var(--ray-radius-full);
    --ray-icon-size: var(--ray-bottom-nav-icon-size, 1.375rem);
    --ray-icon-stroke: var(--ray-bottom-nav-icon-stroke, 1.75);
  }
  .pill {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--_light);
    opacity: 0;
    scale: 0.6 1;
    transition: opacity var(--ray-duration-fast), scale var(--ray-duration-base) var(--ray-easing-standard);
  }
  :host([active]) .pill { opacity: 1; scale: 1; }
  :host([data-indicator="none"]) .pill { display: none; }
  :host([data-indicator="line"]) .pill { inset: auto 1rem -0.25rem; height: 0.1875rem; background: var(--_filled); }
  /* bubble: the bar draws it; the items pack tighter. */
  :host([data-indicator="bubble"]) .pill { display: none; }
  :host([data-indicator="bubble"]) .item { min-height: 3.25rem; gap: 0.125rem; padding: 0.25rem; border-radius: var(--ray-radius-full); }
  :host([data-indicator="bubble"]) .icon-wrap { width: 2.5rem; height: 1.75rem; }
  .icon, ::slotted([slot="icon"]) { position: relative; }
  .icon:empty { display: none; }
  .badge {
    position: absolute;
    top: 0;
    inset-inline-start: calc(50% + 0.375rem);
    min-width: 1rem;
    height: 1rem;
    padding: 0 0.25rem;
    box-sizing: border-box;
    font-size: 0.625rem;
    font-weight: 700;
    line-height: 1rem;
    text-align: center;
    color: #fff;
    background: var(--ray-red-filled);
    border: 2px solid var(--ray-bottom-nav, var(--ray-background));
    border-radius: var(--ray-radius-full);
    box-sizing: content-box;
  }
  .badge:empty:not([data-dot]) { display: none; }
  .badge[data-dot] { min-width: 0; width: 0.5rem; height: 0.5rem; padding: 0; top: 0.25rem; inset-inline-start: calc(50% + 0.5rem); }
  .label {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--ray-font-size-xs);
    font-weight: var(--ray-font-weight-medium, 500);
    line-height: 1.2;
  }
  :host([active]) .label { font-weight: 700; }
  :host([data-labels="active"]:not([active])) .label, :host([data-labels="never"]) .label {
    position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }
  /* action: a raised round button in the bar. */
  :host([action]) .icon-wrap {
    width: 3.25rem;
    height: 3.25rem;
    margin-top: -1.25rem;
    color: var(--_contrast);
    background: var(--_filled);
    box-shadow: var(--ray-shadow-md);
    transition: scale var(--ray-duration-fast);
    --ray-icon-size: 1.5rem;
    --ray-icon-stroke: 2;
  }
  :host([action]) .item:active .icon-wrap { scale: 0.94; }
  :host([action]) .pill { display: none; }
  :host([action]) .item { color: var(--ray-foreground); }
  @media (prefers-reduced-motion: reduce) { .pill { transition: none; } }
`;

export class RayBottomNavItem extends RayElement {
  static properties = {
    value: { type: String, reflect: true },
    label: { type: String },
    icon: { type: String },
    href: { type: String, reflect: true },
    badge: { type: String },
    dot: { type: Boolean, reflect: true },
    active: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    action: { type: Boolean, reflect: true },
    nativeIcon: { type: String, attribute: "native-icon" },
  };
  static styles = [itemStyles];
  static delegatesFocus = true;
  static template = `<span class="slot-host"></span>`;

  #tag = "";

  update(changed) {
    // A link for a destination with href, a button otherwise.
    const tag = this.href && !this.action ? "a" : "button";
    if (tag !== this.#tag) {
      this.#tag = tag;
      const host = this.$(".slot-host");
      host.innerHTML = `<${tag} class="item" part="item"><span class="icon-wrap"><span class="pill" part="indicator"></span><span class="icon" data-ray-icon=""></span><slot name="icon"></slot><span class="badge" part="badge"></span></span><span class="label" part="label"></span></${tag}>`;
      if (tag === "button") host.firstElementChild.type = "button";
    }
    const item = this.$(".item");
    if (tag === "a") {
      if (this.disabled) item.removeAttribute("href");
      else item.setAttribute("href", this.href);
    } else {
      item.disabled = Boolean(this.disabled);
    }
    if (this.active && !this.action) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
    // The current destination draws its icon filled when the bar's
    // active-icon allows it (and the icon has a filled version).
    const icon = this.$(".icon");
    const nav = this.parentElement;
    const fills = nav instanceof RayBottomNav ? nav._fillsActive() : true;
    icon.setAttribute("data-ray-icon", this.icon ?? "");
    icon.toggleAttribute("data-ray-icon-filled", Boolean(this.active && !this.action && fills));
    this.paintIcons();
    this.$(".label").textContent = this.label ?? "";
    const badge = this.$(".badge");
    badge.textContent = this.dot ? "" : (this.badge ?? "");
    badge.toggleAttribute("data-dot", Boolean(this.dot));
    // The badge is read with the label ("Messages, 3").
    if (this.badge && !this.dot) item.setAttribute("aria-label", this.t("bottom-nav.badge", { label: this.label ?? "", badge: this.badge }));
    else if (this.dot) item.setAttribute("aria-label", this.t("bottom-nav.dot", { label: this.label ?? "" }));
    else item.removeAttribute("aria-label");
    if (nav instanceof RayBottomNav) {
      // Another icon can change what the bar's auto active-icon decides.
      if (changed.has("icon") || changed.has("action")) nav.requestUpdate();
      nav._nativeSync();
    }
  }
}

export class RayBottomNav extends RayElement {
  static properties = {
    value: { type: String, reflect: true },
    label: { type: String, string: "bottom-nav.label" },
    labels: { type: String, reflect: true, default: "always" },
    indicator: { type: String, reflect: true, default: "pill" },
    activeIcon: { type: String, reflect: true, attribute: "active-icon", default: "auto" },
    color: { type: String, reflect: true },
    variant: { type: String, reflect: true, default: "default" },
    hideOnScroll: { type: Boolean, reflect: true, attribute: "hide-on-scroll" },
    minimizeOnScroll: { type: Boolean, reflect: true, attribute: "minimize-on-scroll" },
    overlay: { type: Boolean, reflect: true },
    glass: { type: Boolean, reflect: true },
    fixed: { type: Boolean, reflect: true },
    scrollTarget: { type: String, attribute: "scroll-target" },
    native: { type: Boolean, reflect: true },
  };
  static styles = [navStyles];
  // The row that closes is .fold (no padding, no border: it can reach 0).
  static template = `<div class="fold"><nav part="nav"><span class="bubble" part="bubble"></span><slot></slot></nav></div>`;

  #stop = null;
  #lock = 0;
  #morph = null;
  #placed = null;
  // The system's tab bar (native): what it was last given, and since when it shows.
  #nativeQueued = false;
  #nativeSent = "";
  #nativeRun = 0;
  #nativeOn = false;
  #nativePending = 0;
  #stopTab = null;
  #stopHost = null;
  #stopTheme = null;
  #stopIcons = null;
  #accentSent = "";
  #nativeCleared = false;
  #onPageHide = (e) => this.#pageHide(e);
  #onPageShow = (e) => {
    // Back from the page cache: the system's bar went away with the page.
    if (!e.persisted) return;
    this.#nativeSent = "";
    this._nativeSync();
  };

  constructor() {
    super();
    // A new size moves the bubble at once (no slide).
    new ResizeObserver(() => this.#place(false)).observe(this.$("nav"));
    this.$("slot").addEventListener("slotchange", () => this._sync());
    // hidden takes the system's bar away too.
    new MutationObserver(() => this._nativeSync()).observe(this, { attributes: true, attributeFilter: ["hidden"] });
    this.addEventListener("click", (e) => {
      // Minimized, a tap brings the whole bar back first.
      if (this.hasAttribute("data-minimized")) {
        e.preventDefault();
        e.stopPropagation();
        this.#minimize(false);
        return;
      }
      const item = e.target.closest?.("ray-bottom-nav-item");
      if (!item || item.parentElement !== this || item.disabled) return;
      if (item.action) {
        this.emit("ray-select", { value: valueOf(item) ?? "" });
        return;
      }
      const value = valueOf(item);
      if (value !== undefined && value !== this.value) {
        this.commitProperty("value", value);
        this.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  }

  /** The destinations and actions, in order. */
  get items() {
    return [...this.children].filter((el) => el.localName === "ray-bottom-nav-item");
  }

  connectedCallback() {
    super.connectedCallback();
    queueMicrotask(() => this._watch());
    this.#stopHost ??= onHostChange(() => this._nativeSync());
    this.#stopTheme ??= onThemeChange(() => this._nativeSync());
    // A filled version added later can change what auto decides.
    this.#stopIcons ??= onIconsChange(() => { for (const item of this.items) item.requestUpdate(); });
    addEventListener("pagehide", this.#onPageHide);
    addEventListener("pageshow", this.#onPageShow);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#stop?.();
    this.#stop = null;
    this.#stopHost?.();
    this.#stopHost = null;
    this.#stopTheme?.();
    this.#stopTheme = null;
    this.#stopIcons?.();
    this.#stopIcons = null;
    removeEventListener("pagehide", this.#onPageHide);
    removeEventListener("pageshow", this.#onPageShow);
    this._nativeSync();
  }

  // Leaving the page: the system's bar goes with it (the next page may have
  // none, or its own).
  #pageHide() {
    if (!(this.#nativeOn || this.#nativePending)) return;
    getHost()?.tabBar?.([]).catch(() => {});
    this.#tint(getHost(), "");
    this.#nativeOff();
  }

  update(changed) {
    this.$("nav").setAttribute("aria-label", this.label || this.t("bottom-nav.label"));
    this._sync();
    if (["hideOnScroll", "minimizeOnScroll", "scrollTarget", "fixed", "variant", "overlay"].some((k) => changed.has(k))) this._watch();
  }

  /**
   * Whether the current destination draws its icon filled. line: never;
   * filled: when its icon has a filled version; auto: only when every
   * destination's icon has one, so the bar never mixes the two styles.
   * Icons put in the icon slot are drawn as they are and do not count.
   */
  _fillsActive() {
    if (this.activeIcon === "line") return false;
    if (this.activeIcon === "filled") return true;
    return this.items.filter((i) => !i.action && i.icon && i.icon !== "none").every((i) => hasFilled(i.icon));
  }

  // Marks the current item. Without a value: the link to this page, or
  // the first destination of a control.
  _sync() {
    const items = this.items;
    if (this.value === undefined) {
      const here = items.find((i) => i.href && !i.action && new URL(i.href, document.baseURI).pathname === location.pathname);
      if (here) this.commitProperty("value", valueOf(here));
      // A control (no links) starts on its first destination.
      else if (items.length && !items.some((i) => i.href)) {
        const first = items.find((i) => !i.action && !i.disabled);
        if (first) this.commitProperty("value", valueOf(first));
      }
    }
    for (const item of items) {
      item.active = !item.action && valueOf(item) !== undefined && valueOf(item) === this.value;
      item.setAttribute("data-labels", this.hasAttribute("data-minimized") ? "never" : this.labels || "always");
      item.setAttribute("data-indicator", this.indicator || "pill");
      applyColor(item, this.color);
      // active-icon, or the set of destinations (auto), may have changed.
      item.requestUpdate();
    }
    this.#place(true);
    this._nativeSync();
  }

  /** Brings the system's tab bar up to date (native), once per task. */
  _nativeSync() {
    if (this.#nativeQueued) return;
    this.#nativeQueued = true;
    queueMicrotask(() => {
      this.#nativeQueued = false;
      this.#pushNative();
    });
  }

  async #pushNative() {
    const run = ++this.#nativeRun;
    const host = getHost();
    if (!(this.native && this.isConnected && !this.hidden && hostCan("tab_bar"))) {
      // Also while a call is on its way: the system's bar may be up already.
      // A native bar that starts hidden takes away one an earlier page left.
      const left = this.native && this.isConnected && hostCan("tab_bar") && !this.#nativeCleared;
      if (this.#nativeOn || this.#nativePending || left) {
        this.#nativeCleared = true;
        host?.tabBar?.([]).catch(() => {});
      }
      this.#tint(host, "");
      this.#nativeOff();
      return;
    }
    const items = this.items;
    const stroke = iconStroke(this);
    const tabs = await Promise.all(items.map(async (i) => ({
      title: i.label ?? "",
      icon: i.nativeIcon ?? "",
      image: await tabIcon(i.icon, stroke),
      badge: i.dot ? "•" : (i.badge ?? ""),
      enabled: !i.disabled,
    })));
    const selected = items.findIndex((i) => i.active);
    const sent = JSON.stringify([tabs, selected]);
    if (run !== this.#nativeRun) return;
    if (sent === this.#nativeSent) {
      // The same tabs (a theme change): only the color may be new.
      if (this.#nativeOn) this.#tint(host, this.#accent());
      return;
    }
    this.#nativeSent = sent;
    // A sync that starts while this call is on its way, with the same tabs,
    // leaves the rest to it: so this one finishes whenever what it sent is
    // still what the bar should show (#nativeSent), even if it is not the
    // last run. Newer tabs, or the bar turned off, change #nativeSent.
    this.#nativePending++;
    try {
      await host.tabBar(tabs, selected);
    } catch {
      // No system bar here (a desktop, an older shell): this one shows.
      if (this.#nativeSent === sent) this.#nativeOff(sent);
      return;
    } finally {
      this.#nativePending--;
    }
    if (this.#nativeSent !== sent) return;
    this.#nativeOn = true;
    this.setAttribute("data-native", "");
    this.#stopTab ??= host.onTab((index) => this.#tapped(index));
    this.#tint(host, this.#accent());
  }

  // The system's accent (the selected tab), when it changed; "" gives the
  // app's default back.
  #tint(host, color) {
    if (color === this.#accentSent || !hostCan("accent")) return;
    this.#accentSent = color;
    host.setAccent(color).catch(() => {});
  }

  // "#rrggbb" of the current item's color here ("" when it cannot be read).
  #accent() {
    const probe = document.createElement("span");
    applyColor(probe, this.color);
    probe.style.color = "var(--_light-color)";
    this.shadowRoot.append(probe);
    try {
      const rgb = parseColor(getComputedStyle(probe).color);
      return rgb ? toHex(rgb) : "";
    } finally {
      probe.remove();
    }
  }

  // The page's bar again; `sent` (what failed) is not tried until it changes.
  #nativeOff(sent = "") {
    this.#nativeOn = false;
    this.#nativeSent = sent;
    this.#stopTab?.();
    this.#stopTab = null;
    this.removeAttribute("data-native");
  }

  // A tap on the system's bar clicks the item: value and change, its link,
  // or its action (after which the bar marks the current destination again).
  #tapped(index) {
    const item = this.items[index];
    item?.shadowRoot?.querySelector(".item")?.click();
    this.#nativeSent = "";
    this._nativeSync();
  }

  // Puts the bubble behind the current item: sliding
  // there from the last one (`slide`), at once otherwise.
  #place(slide) {
    const bubble = this.$(".bubble");
    const item = this.indicator === "bubble" && !this.hasAttribute("data-minimized") ? this.items.find((i) => i.active) : null;
    if (!item) {
      bubble.removeAttribute("data-on");
      this.#placed = null;
      return;
    }
    const nav = this.$("nav");
    const n = nav.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    if (!r.width || !nav.offsetWidth) return;
    // Measured in the bar's own pixels, before any scale on it or above.
    const kx = n.width / nav.offsetWidth;
    const ky = n.height / nav.offsetHeight;
    const box = {
      "--_bx": (r.left - n.left) / kx - nav.clientLeft,
      "--_by": (r.top - n.top) / ky - nav.clientTop,
      "--_bw": r.width / kx,
      "--_bh": r.height / ky,
    };
    bubble.setAttribute("data-on", "");
    // Already there: nothing to place, and a slide under way keeps going.
    if (Object.entries(box).every(([k, v]) => Math.abs(parseFloat(bubble.style.getPropertyValue(k)) - v) < 0.5)) {
      this.#placed = item;
      return;
    }
    const move = slide && this.#placed && this.#placed !== item && motionAllowed(this, "slow");
    if (!move) bubble.style.transition = "none";
    for (const [k, v] of Object.entries(box)) bubble.style.setProperty(k, `${v}px`);
    if (!move) {
      bubble.getBoundingClientRect();
      bubble.style.transition = "";
    }
    this.#placed = item;
  }

  /** Whether it floats over the content of its ray-app-shell (overlay). */
  #over() {
    return Boolean(this.overlay) && this.parentElement?.localName === "ray-app-shell";
  }

  // To the pill and back: the bar's width and height morph from what they
  // were, and the destinations that come back fade in as it opens.
  #minimize(on) {
    if (on === this.hasAttribute("data-minimized")) return;
    const nav = this.$("nav");
    const from = nav.getBoundingClientRect();
    this.toggleAttribute("data-minimized", on);
    this._sync();
    if (!this.isConnected || !motionAllowed(this, "slow")) return;
    const to = nav.getBoundingClientRect();
    if (!from.width || !to.width) return;
    const ms = duration(this, "slow");
    const ease = easing(this, "standard");
    this.#morph?.cancel();
    this.#morph = nav.animate(
      [{ width: `${from.width}px`, height: `${from.height}px` }, { width: `${to.width}px`, height: `${to.height}px` }],
      { duration: ms, easing: ease },
    );
    if (!on) {
      for (const item of this.items) {
        if (!item.active) item.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: ms, easing: "ease-out" });
      }
    }
  }

  _watch() {
    this.#stop?.();
    this.#stop = null;
    this.removeAttribute("data-concealed");
    this.#minimize(false);
    this.toggleAttribute("data-overlay", this.#over());
    const minimize = Boolean(this.minimizeOnScroll) && this.variant === "floating";
    if (!this.isConnected || !(this.hideOnScroll || minimize)) return;
    const scroller = scrollerOf(this, this.scrollTarget);
    // Over the content (fixed, the window's, or floating in a shell) it
    // slides away; in the flow it folds, giving its room to the content.
    const mode = this.fixed || scroller === window || this.#over() ? "over" : "flow";
    const away = () => (minimize ? this.hasAttribute("data-minimized") : this.hasAttribute("data-concealed"));
    const set = (on) => {
      if (minimize) this.#minimize(on);
      else if (on) this.setAttribute("data-concealed", mode);
      else this.removeAttribute("data-concealed");
    };
    this.#stop = watchScroll(scroller, ({ y, direction }) => {
      const on = direction === "down" && y > 24;
      if (y <= 0) { set(false); return; }
      if (on === away() || performance.now() < this.#lock) return;
      this.#lock = performance.now() + 400;
      set(on);
    });
  }
}

define("ray-bottom-nav-item", RayBottomNavItem);
define("ray-bottom-nav", RayBottomNav);
