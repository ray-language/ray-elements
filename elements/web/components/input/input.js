// <ray-input>: a text field with label, description and error (Mantine's
// TextInput). Takes part in <form> under `name`.

import { css, define, defineStrings } from "../../core/core.js";
import { sizeStyles, radiusStyles } from "../../core/styles.js";
import { FieldControl, fieldStyles, boxStyles, fieldTemplate } from "../../core/form.js";
import { syncHighlight, textLayerStyles } from "../../core/textlayer.js";
import { syncComplete, completeStyles } from "../../core/complete.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "input.suggestions": "Suggestions",
};
defineStrings(STRINGS);

const styles = css`
  .control[type="search"]::-webkit-search-cancel-button { cursor: pointer; }
  .control[type="number"] { font-variant-numeric: tabular-nums; }
  /* Pickers: the field's own height and font, not the browser's. */
  .control[type="time"], .control[type="date"], .control[type="datetime-local"] { font-variant-numeric: tabular-nums; }
  .control::-webkit-date-and-time-value { text-align: start; min-height: 1lh; }
  .control::-webkit-calendar-picker-indicator { cursor: pointer; opacity: 0.6; }
`;

// Attributes copied as-is to the inner <input>.
const PASSTHROUGH = ["placeholder", "autocomplete", "inputmode", "pattern", "min", "max", "step", "minlength", "maxlength", "spellcheck", "autocapitalize", "autocorrect", "enterkeyhint", "list"];
// Of those, the ones that are also properties: the attribute sets the
// property, and update() writes the property to the inner <input>.
const PROPERTIES = ["placeholder", "autocomplete"];

export class RayInput extends FieldControl {
  /** Enter submits the form (core/form.js). */
  static implicitSubmission = true;
  static properties = {
    ...FieldControl.fieldProperties,
    type: { type: String, reflect: true, default: "text" },
    value: { type: String, default: "" },
    placeholder: { type: String },
    autocomplete: { type: String },
    readonly: { type: Boolean, reflect: true },
    autofocus: { type: Boolean },
    highlight: { attribute: false },
    complete: { attribute: false },
    suggestionsLabel: { type: String, string: "input.suggestions" },
  };
  static styles = [sizeStyles, radiusStyles, fieldStyles, boxStyles, textLayerStyles, completeStyles, styles];
  static template = fieldTemplate(`<input id="control" class="control" part="input">`);

  static get observedAttributes() {
    return [...super.observedAttributes, ...PASSTHROUGH];
  }

  attributeChangedCallback(attr, old, value) {
    if (PROPERTIES.includes(attr)) {
      // At once, as a native field; the property follows (super).
      this._templateAttrs();
      if (value === null) this.control?.removeAttribute(attr);
      else this.control?.setAttribute(attr, value);
    } else if (PASSTHROUGH.includes(attr)) {
      if (value === null) this.control?.removeAttribute(attr);
      else this.control?.setAttribute(attr, value);
      this.requestUpdate();
      return;
    }
    super.attributeChangedCallback(attr, old, value);
  }

  wire() {
    for (const attr of PASSTHROUGH) {
      if (PROPERTIES.includes(attr)) continue;
      const v = this.getAttribute(attr);
      if (v !== null) this.control.setAttribute(attr, v);
    }
    this._default = this.getAttribute("value") ?? "";
    this.control.addEventListener("input", () => {
      this.commitProperty("value", this.control.value);
      this._commit();
    });
    this.control.addEventListener("change", (e) => this.forward(e));
    this.submitOnEnter(this.control);
    if (this.autofocus) queueMicrotask(() => this.control.focus());
  }

  update() {
    const c = this.control;
    if (c.type !== (this.type || "text")) c.type = this.type || "text";
    const v = this.value ?? "";
    if (c.value !== v) c.value = v;
    const initial = this._templateAttrs();
    for (const name of PROPERTIES) {
      const p = this[name] ?? initial[name];
      if (p === undefined || p === null) c.removeAttribute(name);
      else if (c.getAttribute(name) !== String(p)) c.setAttribute(name, p);
    }
    c.readOnly = Boolean(this.readonly);
    this.syncField();
    this._commit();
    syncHighlight(this);
    syncComplete(this);
  }

  // Unset, a property leaves what the template gives the control
  // (ray-password-input's autocomplete="current-password"): read before the
  // first write.
  _templateAttrs() {
    return (this._initialAttrs ??= Object.fromEntries(PROPERTIES.map((n) => [n, this.control?.getAttribute(n) ?? null])));
  }

  // value reaches the control when it is set, not at the next update: a
  // setSelectionRange right after it, or reading control.value, works.
  commitProperty(name, value) {
    const changed = super.commitProperty(name, value);
    if (changed && name === "value" && this.control) {
      const v = String(value ?? "");
      if (this.control.value !== v) this.control.value = v;
    }
    return changed;
  }

  /** The highlight range under a point of the viewport, or null. */
  highlightAt(x, y) {
    return this._textLayer?.rangeAt(x, y) ?? null;
  }

  /** Runs `highlight` again (what it marks changed, not the text). */
  refreshHighlight() {
    syncHighlight(this);
  }

  _commit() {
    this.internals.setFormValue(this.value ?? "");
    this.syncValidity();
  }

  formResetCallback() {
    this.value = this._default;
  }

  formStateRestoreCallback(state) {
    this.value = String(state ?? "");
  }

  /** Selects the text, like HTMLInputElement.select(). */
  select() {
    this.control.select();
  }
}

define("ray-input", RayInput);
