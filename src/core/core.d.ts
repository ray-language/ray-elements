// Types of the ray-elements core runtime and extension API (core.js, form.js,
// floating.js, styles.js, position.js, focus.js, icons.js, host.js, raylang.js). Hand-written;
// the component declarations are generated after them into ray-elements.d.ts.

export declare const PREFIX: string;
export declare const THEME_EVENT: "ray-theme-change";

export type Theme = "light" | "dark" | "system";
export interface ThemeDetail {
  theme: Theme;
  resolved: "light" | "dark";
  primary: string | null;
}

// --- styles and registration -------------------------------------------------

/** A constructable stylesheet from CSS text, shared by every user of the same text. */
export declare function css(strings: TemplateStringsArray | string, ...values: unknown[]): CSSStyleSheet;
/** The base sheet every component adopts first. */
export declare const hostStyles: CSSStyleSheet;
/** Registers a custom element unless the tag is already taken. */
export declare function define(tag: string, cls: CustomElementConstructor): void;
/** A document-unique id with the given stem. */
export declare function uid(stem?: string): string;

/**
 * App-wide settings. `defaults` apply, per tag, to elements connected afterwards,
 * for the properties their markup and code leave unset.
 */
export declare function configure(options?: { defaults?: Record<string, Record<string, unknown>> }): void;
/** The defaults configure() set for a tag. */
export declare function getDefaults(tag: string): Record<string, unknown>;

// --- theme -------------------------------------------------------------------

export declare function getTheme(el?: Element): Theme;
export declare function resolvedTheme(el?: Element): "light" | "dark";
export declare function setTheme(theme: Theme, options?: { el?: Element; persist?: boolean }): void;
export declare function getPrimary(el?: Element): string | null;
export declare function setPrimary(color: string | null, options?: { el?: Element; persist?: boolean }): void;
export declare function onThemeChange(cb: (detail: ThemeDetail) => void): () => void;
/**
 * Makes any CSS color the primary (data-primary="custom"): hex, rgb(), oklch(),
 * lab(), color(display-p3 …), color-mix()… (clipped to sRGB). Ten OKLCH shades,
 * white or black text by contrast; warns below WCAG AA.
 */
export declare function definePrimary(
  color: string,
  options?: { el?: Element; persist?: boolean },
): { shades: string[]; filled: string; contrast: "white" | "black"; ratio: number; aa: boolean };
/** The color last given to definePrimary() for an element, as "#rrggbb" (null if none). */
export declare function getCustomPrimary(el?: Element): string | null;

// --- icons -------------------------------------------------------------------

/** Replaces or adds icons (SVG markup or an SVGElement); repaints every component. "<name>:filled" is an icon's filled version. */
export declare function setIcons(icons: Record<string, string | SVGElement>): void;
/** The SVG markup of a registered icon ("" if unknown); with filled, its filled version (the outline one without it). */
export declare function getIcon(name: string, options?: { filled?: boolean }): string;
/** The registered icon names; with filled, those that have a filled version. */
export declare function iconNames(options?: { filled?: boolean }): string[];
/** The roles the components draw ("ui.close", "ui.remove", "ui.expand"…) and the glyph each one uses unless the app registers the role. */
export declare function iconAliases(): Record<string, string>;

// --- texts -------------------------------------------------------------------

/** A text of the catalog: a string with "{name}" values, or plural forms chosen by `count`. */
export type StringValue = string | ({ other: string } & Partial<Record<"zero" | "one" | "two" | "few" | "many", string>>);
/**
 * Adds or replaces the texts the components write (stringKeys() lists them),
 * for one language (`lang` matches the nearest lang attribute, "es" also
 * "es-AR") or, without it, for any. Elements on the page update at once.
 *   import es from "@raylang/elements/strings/es"; setStrings(es);
 */
export declare function setStrings(lang: string, strings: Record<string, StringValue>): void;
export declare function setStrings(strings: Record<string, StringValue>): void;
/** A value's taper: linear, or fader (a mixing desk's curve for dB). */
export type Taper = "linear" | "fader";
/** Where `value` sits between min (0) and max (1) with a taper: what ray-slider and ray-meter use. */
export declare function taperPosition(value: number, min: number, max: number, taper?: Taper): number;
/** The value at `position` (0…1) between min and max: taperPosition's inverse. */
export declare function taperValue(position: number, min: number, max: number, taper?: Taper): number;
/** A text in the language of `el` (the page's without one), "{name}" filled from `values`. */
export declare function getString(key: string, el?: Element | null, values?: Record<string, unknown>): string;
/** The key and English text of every text declared so far (the components loaded). */
export declare function stringKeys(): Record<string, StringValue>;
/** Declares texts and their English, keyed "<component>.<text>" (a component module declares its own). */
export declare function defineStrings(texts: Record<string, StringValue>): void;
/** The language of an element: its nearest lang attribute, across shadow roots ("" without one). */
export declare function langOf(el: Element): string;

// --- base classes ------------------------------------------------------------

export interface PropertyOptions {
  type?: StringConstructor | NumberConstructor | BooleanConstructor;
  reflect?: boolean;
  attribute?: string | false;
  default?: unknown;
  /** A text of the catalog (setStrings) as the default, in the element's language. */
  string?: string;
}

/**
 * Base class of ray-elements components. Members whose name starts with `_` or `#`
 * are internal: do not use them, and do not name your own members with `_`.
 */
export declare class RayElement extends HTMLElement {
  static properties: Record<string, PropertyOptions>;
  static styles: CSSStyleSheet[];
  static template: string;
  static delegatesFocus: boolean;
  /** Adds stylesheets to this component and its subclasses, live instances included. */
  static extendStyles(...sheets: CSSStyleSheet[]): void;
  connectedCallback(): void;
  disconnectedCallback(): void;
  attributeChangedCallback(attr: string, old: string | null, value: string | null): void;
  /** Schedules update() for the next microtask. */
  requestUpdate(): void;
  /** Protected: called after property changes with their previous values. */
  protected update(changed: Map<string, unknown>): void;
  /** Protected: sets a declared property without reflecting it (state changed by the user). */
  commitProperty(name: string, value: unknown): boolean;
  /** Protected: whether a declared property has its own value (not the default). */
  hasValue(name: string): boolean;
  /** Protected: fills [data-ray-icon] placeholders from the icon registry. */
  paintIcons(root?: ParentNode): void;
  /** Dispatches a bubbling, composed CustomEvent; false if a listener canceled it. */
  emit<T = unknown>(type: string, detail?: T, options?: { cancelable?: boolean }): boolean;
  /** Protected: a text of the catalog in this element's language, "{name}" filled from `values`. */
  protected t(key: string, values?: Record<string, unknown>): string;
  /** querySelector inside the shadow root. */
  $<E extends Element = HTMLElement>(selector: string): E | null;
}

/** A form-associated ray-elements element (ElementInternals). */
export declare class FormControl extends RayElement {
  static formAssociated: true;
  readonly internals: ElementInternals;
  readonly form: HTMLFormElement | null;
  readonly validity: ValidityState;
  readonly validationMessage: string;
  readonly willValidate: boolean;
  /** Disabled by its own attribute or by a disabled <fieldset>. */
  readonly effectivelyDisabled: boolean;
  checkValidity(): boolean;
  reportValidity(): boolean;
  /** Protected: re-dispatches a non-composed event (e.g. change) from the host. */
  forward(event: Event): void;
  formDisabledCallback(disabled: boolean): void;
}

/**
 * A FormControl around one native control (#control in the shadow root),
 * with label, description, error, required and their ARIA.
 */
export declare class FieldControl extends FormControl {
  /** Spread into `static properties`: name, label, description, error, required, disabled, size, radius, variant. */
  static fieldProperties: Record<string, PropertyOptions>;
  /** The native control in the shadow root. */
  readonly control: HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement;
  name: string | undefined;
  label: string | undefined;
  description: string | undefined;
  error: string | undefined;
  required: boolean | undefined;
  disabled: boolean | undefined;
  size: string;
  radius: string | undefined;
  variant: string;
  descriptionPosition: string;
  /** Protected hook: attach listeners once, on first connection. */
  wire?(): void;
  /** Protected: label, description, error, ARIA and validity (call from update). */
  syncField(): void;
  /** Protected: mirrors the native control's validity into the form. */
  syncValidity(): void;
}
/** The field wrapper markup around `control` (an element with id="control" class="control"). */
export declare function fieldTemplate(control: string, options?: { sections?: boolean }): string;
export declare const fieldStyles: CSSStyleSheet;
export declare const boxStyles: CSSStyleSheet;

/** Base of trigger + floating panel components (Popover API, anchored placement). */
export declare class Floating extends RayElement {
  /** popover attribute of the panel: "manual" (default; light dismiss and exit animation done by Floating) or "auto" (the browser's, no exit animation). */
  static popoverMode: "auto" | "manual";
  /** Close on Escape and outside presses (default true; tooltips: false). */
  static lightDismiss: boolean;
  /** aria-haspopup of the trigger (null: none). */
  static haspopup: string | null;
  /** Selector of the slot holding the trigger. */
  static triggerSlot: string;
  open: boolean | undefined;
  placement: string;
  offset: number;
  /** The [popover] panel in the shadow root (set on connection). */
  panel: HTMLElement;
  readonly trigger: Element | null;
  /** Whether focus was inside the panel when it started closing. */
  focusWasInside: boolean | undefined;
  show(): void;
  hide(): void;
  toggle(): void;
  /** Places the panel again (scroll and resize already do it). */
  reposition(): void;
  /** Protected hooks. */
  wireTrigger(trigger: Element): void;
  anchorRect(): { left: number; top: number; right: number; bottom: number; width: number; height: number };
  placeOptions(): PlaceOptions;
  popupKind(): string | null;
  toggled(open: boolean): void;
  /** Keyframes the panel leaves with (default: fade + scale 0.97). */
  exitKeyframes(): Keyframe[];
  /** Whether the same pointer gesture just light-dismissed the panel. */
  justClosed(): boolean;
}
export declare const floatingStyles: CSSStyleSheet;

// --- shared styles -----------------------------------------------------------

export declare const COLORS: string[];
export declare const VARIANT_TOKENS: string[];
/** Points an element's --_<variant> properties at a palette color, any CSS color, or the primary. */
export declare function applyColor(el: HTMLElement, color: string | undefined): void;
/** A spacing value as CSS: xs…xl as its --ray-space token, a bare number as px, else a CSS length; null when empty. */
export declare function spaceValue(value: string | number | undefined): string | null;
/** :host size scale: --_h, --_fs, --_px, --_gap by [size]. */
export declare const sizeStyles: CSSStyleSheet;
/** :host radius: --_r by [radius]. */
export declare const radiusStyles: CSSStyleSheet;
/** [data-variant] backgrounds/colors from the --_<variant> properties. */
export declare const variantStyles: CSSStyleSheet;
/** The backdrop of modal overlays: --ray-overlay and --ray-overlay-blur on dialog::backdrop. */
export declare const overlayStyles: CSSStyleSheet;
/** CSS text that applies `rules` with less transparency asked for (prefers-reduced-transparency, or --ray-reduce-transparency: 1 from the raylang host); interpolate it into a css`` block. */
export declare function reducedTransparency(rules: string): string;
// --- motion and light dismiss ------------------------------------------------

/** A duration token in ms ("fast" | "base" | "slow"). */
export declare function duration(el: Element, name?: "fast" | "base" | "slow"): number;
/** False with reduced motion, a zero duration token or a hidden page. */
export declare function motionAllowed(el: Element, name?: "fast" | "base" | "slow"): boolean;
/** Plays keyframes (fill: forwards); resolves at once when motion is not allowed. Call cancel() after hiding. */
export declare function play(el: Element, keyframes: Keyframe[], options?: { speed?: "fast" | "base" | "slow"; ease?: "standard" | "in" | "out"; pseudoElement?: string }): { finished: Promise<void>; cancel(): void };
/** Waits for several play() results. */
export declare function playAll(list: Array<{ finished: Promise<void>; cancel(): void }>): { finished: Promise<void>; cancel(): void };
/** Fades and folds an element to zero height. */
export declare function collapseOut(el: Element, options?: { speed?: "fast" | "base" | "slow" }): { finished: Promise<void>; cancel(): void };
/** The default exit of floating panels. */
export declare const POP_OUT: Keyframe[];
/** Registers an open manual panel for Escape / outside-press dismissal; returns the unregister function. */
export declare function dismissable(entry: { panel: Element; owner: Element; trigger?: Element | null; close: (reason: "outside" | "escape" | "replaced") => void }): () => void;

/** Sets --ray-overlay-blur on an element: a number (px), a CSS length or "none"; empty removes it. */
export declare function applyOverlayBlur(el: HTMLElement, value: string | number | null | undefined): void;
/** A ring spinner: <span class="loader">. */
export declare const loaderStyles: CSSStyleSheet;
/** .sr-only: hidden but announced. */
export declare const srOnlyStyles: CSSStyleSheet;

// --- positioning and focus ---------------------------------------------------

export interface PlaceOptions {
  /** side[-align]: top|bottom|left|right, -start|-end; on top/bottom, -start/-end follow the writing direction. */
  placement?: string;
  offset?: number;
  padding?: number;
  flip?: boolean;
  matchWidth?: boolean;
}
export declare function place(
  anchor: { left: number; top: number; right: number; bottom: number; width: number; height: number },
  floating: HTMLElement,
  options?: PlaceOptions,
): string;
export declare function pointRect(x: number, y: number): DOMRectReadOnly;
export declare function autoUpdate(anchor: Element | object, floating: HTMLElement, update: () => void): () => void;
/** Tabbable elements under root, through shadow roots and slots. */
export declare function tabbables(root: Element | ShadowRoot, options?: { lightOnly?: boolean }): HTMLElement[];
/** Focuses the first [autofocus] or tabbable element; whether something got focus. */
export declare function focusFirst(root: Element | ShadowRoot, options?: { lightOnly?: boolean }): boolean;
/** Whether the element lays out right to left (dir="rtl" on it or an ancestor). */
export declare function isRtl(el: Element): boolean;
/** An arrow key as the reading direction sees it: right to left, ArrowLeft comes back as "ArrowRight" and the reverse. */
export declare function inlineKey(key: string, el: Element): string;

// --- charts (core/charts.js) -----------------------------------------------------

/** Number of series colors (--ray-chart-1 … --ray-chart-8). */
export declare const CHART_SERIES: number;
/** The chart tokens resolved to concrete colors for the theme of an element. */
export interface ChartTheme {
  scheme: "light" | "dark";
  /** Series colors, in order (#rrggbb). */
  series: string[];
  background: string;
  grid: string;
  axis: string;
  text: string;
  tooltip: { background: string; text: string; border: string };
  font: { family: string; size: number };
}
export declare function chartTheme(el?: Element): ChartTheme;
/** Calls cb with the new chart theme whenever the theme changes; returns a stop function. */
export declare function onChartThemeChange(cb: (theme: ChartTheme) => void, el?: Element): () => void;
/** Any CSS color (oklch(), display-p3… clipped to sRGB) with an alpha, as rgba(): withAlpha("#1c7ed6", 0.2). Throws a TypeError for a string that is not a color. */
export declare function withAlpha(color: string, alpha: number): string;

// --- scrolling ---------------------------------------------------------------

/** The scroller of an element: `target`, else the content of its ray-app-shell or ray-scroll-area, else the window. */
export declare function scrollerOf(el: Element, target?: Element | string | null): Element | Window;
/** Calls cb with the scroll position and direction ("down" | "up") once per frame; returns a stop function. */
export declare function watchScroll(scroller: Element | Window, cb: (state: { y: number; direction: "up" | "down" }) => void, options?: { tolerance?: number }): () => void;

// --- native host (core/host.js, core/raylang.js) -----------------------------

/** A file a native host chose: a path on disk, with the File fields components read. */
export declare class HostFile {
  constructor(init: { path: string; name?: string; size?: number; type?: string; lastModified?: number });
  readonly path: string;
  readonly name: string;
  readonly size: number;
  readonly type: string;
  readonly lastModified: number;
}
export interface FileFilter {
  name: string;
  extensions: string[];
}
/** What the program around the page can do natively; components use it when it is there. */
export interface Host {
  name: string;
  can(op: "pick_files" | "pick_path" | "confirm" | "menu_items" | "run_menu" | "popup_menu" | "window_colors" | "set_edited" | "haptic" | "share" | "tab_bar" | "accent" | (string & {})): boolean;
  pickFiles?(options?: { title?: string; multiple?: boolean; directory?: string; filters?: FileFilter[] }): Promise<HostFile[]>;
  pickPath?(options?: { mode?: "open" | "folder" | "save"; title?: string; directory?: string; suggested?: string; filters?: FileFilter[] }): Promise<string | null>;
  menuItems?(): Promise<HostMenuItem[]>;
  runMenu?(tag: string): Promise<true>;
  popupMenu?(items: { title?: string; enabled?: boolean; checked?: boolean; separator?: boolean }[], at?: { x: number; y: number }): Promise<number | null>;
  setEdited?(edited: boolean): Promise<true>;
  setWindowColors?(colors: { background?: string; titlebar?: string }): Promise<true>;
  haptic?(kind: HapticKind): Promise<true>;
  share?(data: { text?: string; files?: string[] }): Promise<true>;
  /** The system tab bar (up to 5 tabs; [] removes it); `selected` is an index. */
  tabBar?(items: { title?: string; icon?: string; image?: string; badge?: string; enabled?: boolean }[], selected?: number): Promise<true>;
  /** Calls `cb(index)` on a tap on a tab of that bar; returns the unsubscribe function. */
  onTab?(cb: (index: number) => void): () => void;
  /** The app's accent on the system's pieces of a phone app ("#rrggbb"; "" = the app's default). */
  setAccent?(color: string): Promise<true>;
  /** Set when the page runs under a transparent title bar (px). */
  titlebar?: { height: number; inset: number } | null;
  confirm?(options?: { title?: string; message?: string; confirmLabel?: string; cancelLabel?: string; style?: "" | "info" | "warning" | "error" }): Promise<boolean>;
}
/** An item of the app's native menu bar, as a host lists it. */
export interface HostMenuItem {
  /** The menu's title; for an item of a submenu, its path ("File › Open Recent"). */
  menu: string;
  tag: string;
  title: string;
  /** A chord such as "cmd+shift+s" (cmd: ⌘ on macOS, Ctrl elsewhere); "" for none. */
  shortcut: string;
  enabled: boolean;
  checked: boolean;
}
export declare function setHost(host: Host | null): void;
export declare function getHost(): Host | null;
export declare function hostCan(op: string): boolean;
/** Calls cb whenever the host changes; returns the unsubscribe function. */
export declare function onHostChange(cb: (host: Host | null) => void): () => void;
/** The title bar the page runs under ({ height, inset } px), or null. */
export declare function titlebar(): { height: number; inset: number } | null;
/** A system haptic: an impact, a picker's tick, or a notification pattern. */
export type HapticKind = "light" | "medium" | "heavy" | "soft" | "rigid" | "selection" | "success" | "warning" | "error";
/** Turns the components' haptics on or off (off by default). */
export declare function setHaptics(on: boolean): void;
/** Whether the components' haptics are on. */
export declare function hapticsEnabled(): boolean;
/** Plays a system haptic through the host, only with haptics on and a host that offers it; at most one of a kind every 50 ms. True when it was asked for. */
export declare function haptic(kind?: HapticKind): boolean;
/** Shares a text, a link or files: the system share sheet through the host, else the browser's, else the clipboard. `files` (paths) reach the host only. */
export declare function share(data: { text?: string; url?: string; title?: string; files?: string[] }): Promise<"shared" | "copied" | null>;
/** Copies a text to the clipboard; true when it worked. */
export declare function copyText(text: string): Promise<boolean>;
/** Makes el drag the window under a host's title bar (data-ray-drag); returns the undo function. */
export declare function dragRegion(el: Element): () => void;
export interface EditTracker {
  readonly dirty: boolean;
  /** Takes the current values as saved. */
  clean(): void;
  check(): void;
  stop(): void;
}
/** Follows whether a form has unsaved changes; with a host, the window shows it. */
export declare function trackEdits(form: HTMLFormElement, options?: { onChange?: (dirty: boolean) => void }): EditTracker;
/** The MIME type of a file name, from its extension ("" when unknown). */
export declare function typeOfName(name: string): string;
/** The file dialog filters of an accept list ([] = any file); `name` defaults to the extensions. */
export declare function acceptFilters(accept: string | null | undefined, name?: string): FileFilter[];
/** The extensions of a MIME type or pattern ("image/*"). */
export declare function extensionsOfType(type: string): string[];

/** The version of the ray-elements bridge protocol the page speaks. */
export declare const PROTOCOL: number;
export interface RaylangHost extends Host {
  name: "raylang";
  platform: string;
  version: string;
}
/**
 * In a std/ui window whose program calls elements/bridge's handle(), installs the
 * raylang host; null in a browser or when the program does not answer in `timeout` ms.
 */
export declare function enableRaylang(options?: { timeout?: number; ray?: unknown; windowColors?: boolean; haptics?: boolean }): Promise<RaylangHost | null>;
