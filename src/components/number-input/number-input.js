// <ray-number-input>: a number field (Mantine's NumberInput): + and −
// buttons (hold to repeat), the arrow keys (Shift: ×10), min/max/step,
// a fixed number of decimals, a prefix and a suffix ("$", " kg") drawn
// beside the editable number (never inside it: a phone's number pad has no
// letters to fix) and a thousands separator in the shown text. The value is a number (or empty);
// the form gets its plain digits. format="duration": the value is seconds,
// shown and typed as m:ss (h:mm:ss from an hour).
//
// An ARIA spinbutton: aria-valuenow/min/max/valuetext on the text field.

import { css, define, defineStrings } from "../../core/core.js";
import { sizeStyles, radiusStyles } from "../../core/styles.js";
import { FieldControl, fieldStyles, boxStyles, fieldTemplate } from "../../core/form.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "number-input.increment": "Increment",
  "number-input.decrement": "Decrement",
  "number-input.required": "Please enter a number.",
  "number-input.min": "The minimum is {min}.",
  "number-input.max": "The maximum is {max}.",
};
defineStrings(STRINGS);

const styles = css`
  .control { font-variant-numeric: tabular-nums; }
  /* The text field is the whole box (a tap anywhere focuses it natively).
     A hidden mirror of its text sits under it; the suffix is drawn right
     after the mirror, on top of the field, and takes no pointer events. The
     prefix is a label for the field, before it. */
  .sizer {
    position: relative;
    display: grid;
    grid-template-columns: max-content 1fr;
    align-items: center;
    flex: 1;
    align-self: stretch;
    min-width: 0;
    overflow: hidden;
    font-size: var(--_ifs);
    font-variant-numeric: tabular-nums;
    --_ps: calc(var(--_px) * 0.66);
  }
  .sizer::before {
    content: attr(data-text);
    visibility: hidden;
    white-space: pre;
    padding-inline-start: var(--_ps);
  }
  .sizer > .control { position: absolute; inset: 0; width: 100%; height: 100%; min-height: 0; padding-inline-start: var(--_ps); }
  .affix {
    color: var(--ray-muted-foreground);
    font-size: var(--_ifs);
    white-space: pre;
  }
  .affix[hidden] { display: none; }
  .suffix { position: relative; pointer-events: none; justify-self: start; }
  .prefix { flex: none; align-self: center; padding-inline-start: calc(var(--_px) * 0.66); cursor: text; }
  .section[data-filled] + .prefix { padding-inline-start: 0; }
  .section[data-filled] + .sizer, .prefix:not([hidden]) + .sizer { --_ps: 0px; }
  .steppers {
    display: flex;
    flex-direction: column;
    align-self: stretch;
    flex: none;
    width: calc(var(--_h) * 0.75);
    border-inline-start: 1px solid var(--ray-input);
  }
  :host([hide-controls]) .steppers { display: none; }
  :host([variant="filled"]) .steppers, :host([variant="unstyled"]) .steppers { border-color: transparent; }
  .step {
    display: grid;
    place-items: center;
    flex: 1;
    margin: 0;
    padding: 0;
    color: var(--ray-muted-foreground);
    background: transparent;
    border: 0;
    cursor: pointer;
    --ray-icon-size: 0.8em;
  }
  .step + .step { border-top: 1px solid var(--ray-input); }
  :host([variant="filled"]) .step + .step, :host([variant="unstyled"]) .step + .step { border-color: transparent; }
  .step:hover:not(:disabled) { color: var(--ray-foreground); background: var(--ray-default-hover); }
  .step:disabled { cursor: not-allowed; opacity: 0.4; }
  .up { border-start-end-radius: calc(var(--_r) - 1px); }
  .down { border-end-end-radius: calc(var(--_r) - 1px); }
  /* controls="sides": [−] value [+], each button a square of the field's
     height (44px wide at least on a touch screen), for a finger. */
  :host([controls="sides"]) .steppers { display: contents; }
  :host([controls="sides"]) .step {
    align-self: stretch;
    flex: none;
    /* The box's 1px border on each side takes it from the height. */
    width: calc(var(--_h) - 2px);
    --ray-icon-size: 1.1em;
  }
  :host([controls="sides"]) .step + .step { border-top: 0; }
  :host([controls="sides"]) .down {
    order: -1;
    border-inline-end: 1px solid var(--ray-input);
    border-radius: 0;
    border-start-start-radius: calc(var(--_r) - 1px);
    border-end-start-radius: calc(var(--_r) - 1px);
  }
  :host([controls="sides"]) .up {
    border-inline-start: 1px solid var(--ray-input);
    border-radius: 0;
    border-start-end-radius: calc(var(--_r) - 1px);
    border-end-end-radius: calc(var(--_r) - 1px);
  }
  :host([controls="sides"][variant="filled"]) .step, :host([controls="sides"][variant="unstyled"]) .step { border-color: transparent; }
  :host([controls="sides"]) .sizer:not([data-text]) > .control { text-align: center; }
  @media (pointer: coarse) { :host([controls="sides"]) .step { width: max(calc(var(--_h) - 2px), var(--ray-touch-target, 44px)); } }
`;

/** A number from text with a prefix/suffix and separators; NaN if none. */
export function parseNumber(text, { decimal = ".", thousands = "" } = {}) {
  let s = String(text ?? "");
  if (thousands) s = s.split(thousands).join("");
  if (decimal !== ".") s = s.split(decimal).join(".");
  const m = s.match(/-?\d*\.?\d+(?:e[+-]?\d+)?|-?\d+\.?/i);
  return m ? Number(m[0]) : NaN;
}

/** A number as text with `decimals`, a thousands separator and a decimal mark. */
export function formatNumber(n, { decimals, thousands = "", decimal = "." } = {}) {
  if (!Number.isFinite(n)) return "";
  let s = decimals !== undefined && decimals !== null ? n.toFixed(decimals) : String(n);
  let [int, frac] = s.split(".");
  if (thousands) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  return frac !== undefined ? `${int}${decimal}${frac}` : int;
}

/** Seconds as m:ss, or h:mm:ss with `hours` (or from an hour); "" if not a number. */
export function formatDuration(seconds, { hours = false } = {}) {
  if (!Number.isFinite(seconds)) return "";
  const sign = seconds < 0 ? "-" : "";
  const t = Math.round(Math.abs(seconds));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = String(t % 60).padStart(2, "0");
  return hours || h > 0 ? `${sign}${h}:${String(m).padStart(2, "0")}:${ss}` : `${sign}${m}:${ss}`;
}

/** Seconds from "m:ss", "h:mm:ss" or a plain number of seconds ("3:", "3:0" while typing); NaN if none. */
export function parseDuration(text) {
  const m = String(text ?? "").replace(/\s+/g, "").match(/^(-?)(\d*)(?::(\d*))?(?::(\d*))?$/);
  if (!m || (m[2] === "" && !m[3])) return NaN;
  const parts = [m[2], m[3], m[4]].filter((p) => p !== undefined).map((p) => Number(p || 0));
  const seconds = parts.reduce((total, p) => total * 60 + p, 0);
  return m[1] ? -seconds : seconds;
}

/** "3 minutes, 15 seconds" in `lang` (Intl), for aria-valuetext. */
export function durationText(seconds, lang) {
  const t = Math.round(Math.abs(seconds));
  const units = [["hour", Math.floor(t / 3600)], ["minute", Math.floor((t % 3600) / 60)], ["second", t % 60]];
  const said = units.filter(([, n], i) => n > 0 || (t === 0 && i === 2));
  const words = said.map(([unit, n]) => new Intl.NumberFormat(lang, { style: "unit", unit, unitDisplay: "long" }).format(n));
  const text = new Intl.ListFormat(lang, { style: "long", type: "unit" }).format(words);
  return seconds < 0 ? `-${text}` : text;
}

export class RayNumberInput extends FieldControl {
  /** Enter submits the form (core/form.js). */
  static implicitSubmission = true;
  static properties = {
    ...FieldControl.fieldProperties,
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number, default: 1 },
    decimals: { type: Number },
    // Shadows Element.prefix (the namespace prefix): null when unset, like it.
    prefix: { type: String, default: null },
    suffix: { type: String },
    thousandsSeparator: { type: String, attribute: "thousands-separator" },
    decimalSeparator: { type: String, attribute: "decimal-separator", default: "." },
    placeholder: { type: String },
    hideControls: { type: Boolean, reflect: true, attribute: "hide-controls" },
    controls: { type: String, reflect: true, default: "stack" },
    clamp: { type: String, default: "blur" },
    format: { type: String, reflect: true, default: "number" },
    readonly: { type: Boolean, reflect: true },
  };
  static styles = [sizeStyles, radiusStyles, fieldStyles, boxStyles, styles];
  static template = fieldTemplate(
    `<label class="affix prefix" part="prefix" for="control" hidden></label>` +
      `<span class="sizer"><input id="control" class="control" part="input" role="spinbutton" inputmode="decimal" autocomplete="off" spellcheck="false"><span class="affix suffix" part="suffix" hidden></span></span>` +
      `<span class="steppers" part="controls"><button type="button" class="step up" part="increment" tabindex="-1"><span data-ray-icon="ui.increment"></span></button><button type="button" class="step down" part="decrement" tabindex="-1"><span data-ray-icon="ui.decrement"></span></button></span>`,
  );

  #typing = false;
  #repeat = 0;

  wire() {
    this._default = this.getAttribute("value") !== null ? Number(this.getAttribute("value")) : undefined;
    const c = this.control;
    c.addEventListener("input", () => {
      this.#typing = true;
      this._size();
      const n = this._parse(c.value);
      this.commitProperty("value", Number.isFinite(n) ? (this.clamp === "strict" ? this._clamp(n) : n) : undefined);
      this._commit();
      this._aria();
    });
    c.addEventListener("blur", () => {
      this.#typing = false;
      if (this.value !== undefined && this.clamp !== "none") this._set(this._clamp(this.value), false);
      this._paint();
    });
    c.addEventListener("change", (e) => this.forward(e));
    c.addEventListener("keydown", (e) => this._key(e));
    this.submitOnEnter(c);
    // + and −: a press steps once; held, it repeats faster and faster.
    for (const [sel, dir] of [[".up", 1], [".down", -1]]) {
      const b = this.$(sel);
      b.addEventListener("pointerdown", (e) => {
        if (b.disabled || e.button !== 0) return;
        e.preventDefault();
        // With a mouse the field takes the focus (the arrow keys go on);
        // a finger does not, or the phone's keyboard would open.
        if (e.pointerType === "mouse") c.focus();
        this.stepBy(dir);
        let delay = 400;
        const again = () => {
          this.stepBy(dir);
          delay = Math.max(40, delay * 0.8);
          this.#repeat = setTimeout(again, delay);
        };
        this.#repeat = setTimeout(again, delay);
      });
      for (const ev of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(ev, () => clearTimeout(this.#repeat));
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.#repeat);
  }

  update() {
    const c = this.control;
    this.$(".up").setAttribute("aria-label", this.t("number-input.increment"));
    this.$(".down").setAttribute("aria-label", this.t("number-input.decrement"));
    // Beside the value they read as + and −; stacked, as arrows.
    const sides = this.controls === "sides";
    const icons = [[".up", sides ? "plus" : "ui.increment"], [".down", sides ? "minus" : "ui.decrement"]];
    if (icons.some(([sel, name]) => this.$(`${sel} [data-ray-icon]`).getAttribute("data-ray-icon") !== name)) {
      for (const [sel, name] of icons) this.$(`${sel} [data-ray-icon]`).setAttribute("data-ray-icon", name);
      this.paintIcons();
    }
    c.readOnly = Boolean(this.readonly);
    // The number pad has no ":".
    c.inputMode = this._duration ? "text" : "decimal";
    if (this.placeholder !== undefined) c.placeholder = this.placeholder;
    for (const name of ["prefix", "suffix"]) {
      const el = this.$(`.${name}`);
      const text = this._duration ? "" : this[name] ?? "";
      el.textContent = text;
      el.hidden = !text;
    }
    if (!this.#typing) this._paint();
    this._size();
    this.syncField();
    this._aria();
    this._commit();
  }

  /** Adds `dir` steps (negative: down) from the current value, clamped; fires input and change. */
  stepBy(dir) {
    if (this.effectivelyDisabled || this.readonly) return;
    const step = this.step || 1;
    const base = this.value ?? (dir > 0 ? (this.min ?? 0) - step : (this.max ?? 0) + step);
    // Round to the step's precision (0.1 + 0.2 stays 0.3).
    const places = Math.max(this._places(step), this._places(base), this.decimals ?? 0);
    const next = Number((base + dir * step).toFixed(places));
    this._set(this._clamp(next), true);
  }

  _places(n) {
    const s = String(n);
    return s.includes(".") ? s.split(".")[1].length : 0;
  }

  _clamp(n) {
    let v = n;
    if (this.min !== undefined && this.min !== null && v < this.min) v = this.min;
    if (this.max !== undefined && this.max !== null && v > this.max) v = this.max;
    return this.decimals !== undefined && this.decimals !== null && !this._duration ? Number(v.toFixed(this.decimals)) : v;
  }

  get _duration() {
    return this.format === "duration";
  }

  _parse(text) {
    if (this._duration) return parseDuration(text);
    let s = String(text ?? "");
    if (this.prefix) s = s.split(this.prefix).join("");
    if (this.suffix) s = s.split(this.suffix).join("");
    return parseNumber(s, { decimal: this.decimalSeparator || ".", thousands: this.thousandsSeparator || "" });
  }

  _set(n, user) {
    const changed = n !== this.value;
    this.commitProperty("value", n);
    this._paint();
    this._commit();
    this._aria();
    if (user && changed) {
      this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      this.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  // The text in the field: separators and decimals, or m:ss. The prefix and
  // suffix are drawn beside it (and stay in messages and aria-valuetext).
  _text() {
    return this._show(this.value, true);
  }

  get _affixed() {
    return !this._duration && Boolean(this.prefix || this.suffix);
  }

  /** Mirrors the field's text so the suffix sits right after it. */
  _size() {
    const sizer = this.$(".sizer");
    if (this._affixed) sizer.dataset.text = this.control.value || this.control.placeholder || "";
    else delete sizer.dataset.text;
  }

  _show(n, bare = false) {
    if (n === undefined || n === null || !Number.isFinite(n)) return "";
    // h:mm:ss when the range reaches an hour, so the width does not jump.
    if (this._duration) return formatDuration(n, { hours: Math.abs(this.max ?? 0) >= 3600 || Math.abs(this.min ?? 0) >= 3600 });
    const num = formatNumber(n, { decimals: this.decimals, thousands: this.thousandsSeparator || "", decimal: this.decimalSeparator || "." });
    return bare ? num : `${this.prefix ?? ""}${num}${this.suffix ?? ""}`;
  }

  _paint() {
    const t = this._text();
    if (this.control.value !== t) this.control.value = t;
    const v = this.value;
    const off = this.effectivelyDisabled || this.readonly;
    this.$(".up").disabled = off || (v !== undefined && this.max !== undefined && v >= this.max);
    this.$(".down").disabled = off || (v !== undefined && this.min !== undefined && v <= this.min);
  }

  _aria() {
    const c = this.control;
    const set = (a, v) => (v === undefined || v === null || Number.isNaN(v) ? c.removeAttribute(a) : c.setAttribute(a, String(v)));
    set("aria-valuenow", this.value);
    set("aria-valuemin", this.min);
    set("aria-valuemax", this.max);
    if (this._duration) set("aria-valuetext", Number.isFinite(this.value) ? durationText(this.value, this.closest("[lang]")?.lang || undefined) : undefined);
    else if (this.prefix || this.suffix || this.thousandsSeparator) set("aria-valuetext", this._show(this.value) || undefined);
    else c.removeAttribute("aria-valuetext");
  }

  _key(e) {
    const big = e.shiftKey ? 10 : 1;
    if (e.key === "ArrowUp") { e.preventDefault(); this.stepBy(big); }
    else if (e.key === "ArrowDown") { e.preventDefault(); this.stepBy(-big); }
    else if (e.key === "PageUp") { e.preventDefault(); this.stepBy(10); }
    else if (e.key === "PageDown") { e.preventDefault(); this.stepBy(-10); }
    else if (e.key === "Home" && this.min !== undefined) { e.preventDefault(); this._set(this.min, true); }
    else if (e.key === "End" && this.max !== undefined) { e.preventDefault(); this._set(this.max, true); }
  }

  _commit() {
    this.internals.setFormValue(this.value === undefined || this.value === null || !Number.isFinite(this.value) ? null : String(this.value));
    const c = this.control;
    let msg = "";
    if (this.required && (this.value === undefined || this.value === null)) msg = this.t("number-input.required");
    else if (this.value !== undefined && this.min !== undefined && this.value < this.min) msg = this.t("number-input.min", { min: this._show(this.min) });
    else if (this.value !== undefined && this.max !== undefined && this.value > this.max) msg = this.t("number-input.max", { max: this._show(this.max) });
    if (msg) this.internals.setValidity(this.value === undefined ? { valueMissing: true } : this.value < (this.min ?? -Infinity) ? { rangeUnderflow: true } : { rangeOverflow: true }, msg, c);
    else this.internals.setValidity({});
  }

  formResetCallback() {
    this.value = this._default;
  }

  formStateRestoreCallback(state) {
    const n = Number(state);
    this.value = state === null || state === "" || !Number.isFinite(n) ? undefined : n;
  }
}

define("ray-number-input", RayNumberInput);
