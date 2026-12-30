// <ray-textarea>: a multi-line text field, optionally growing with its content.

import { css, define, defineStrings } from "../../core/core.js";
import { sizeStyles, radiusStyles } from "../../core/styles.js";
import { FieldControl, fieldStyles, boxStyles, fieldTemplate } from "../../core/form.js";
import { syncHighlight, textLayerStyles } from "../../core/textlayer.js";
import { syncComplete, completeStyles } from "../../core/complete.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "textarea.suggestions": "Suggestions",
};
defineStrings(STRINGS);

const styles = css`
  .box { align-items: stretch; }
  .control {
    padding-block: calc(var(--_px) * 0.4);
    line-height: var(--ray-line-height-md);
    resize: vertical;
  }
  :host([autosize]) .control { resize: none; overflow: hidden; }
  :host([resize="none"]) .control { resize: none; }
  :host([resize="both"]) .control { resize: both; }
`;

const PASSTHROUGH = ["placeholder", "autocomplete", "minlength", "maxlength", "spellcheck", "autocapitalize", "autocorrect", "wrap"];
// Of those, the ones that are also properties: the attribute sets the
// property, and update() writes the property to the inner <textarea>.
const PROPERTIES = ["placeholder", "autocomplete"];

export class RayTextarea extends FieldControl {
  static properties = {
    ...FieldControl.fieldProperties,
    value: { type: String, default: "" },
    rows: { type: Number, default: 3 },
    autosize: { type: Boolean, reflect: true },
    maxRows: { type: Number },
    readonly: { type: Boolean, reflect: true },
    placeholder: { type: String },
    autocomplete: { type: String },
    highlight: { attribute: false },
    complete: { attribute: false },
    suggestionsLabel: { type: String, string: "textarea.suggestions" },
  };
  static styles = [sizeStyles, radiusStyles, fieldStyles, boxStyles, textLayerStyles, completeStyles, styles];
  static template = fieldTemplate(`<textarea id="control" class="control" part="textarea"></textarea>`, { sections: false });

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
    // Initial value: the attribute, else the element's text (like <textarea>).
    this._default = this.getAttribute("value") ?? this.textContent ?? "";
    if (!this.hasValue("value")) this.commitProperty("value", this._default);
    this.control.addEventListener("input", () => {
      this.commitProperty("value", this.control.value);
      this._commit();
      this._fit();
    });
    this.control.addEventListener("change", (e) => this.forward(e));
    // Hidden (display: none) it cannot be measured: fit again once it shows,
    // and when a new width rewraps the text. In the next frame: a new height
    // inside the observer's callback is a "ResizeObserver loop" error.
    let width = -1;
    new ResizeObserver(() => {
      const w = this.control.clientWidth;
      if (w === width) return;
      width = w;
      requestAnimationFrame(() => this._fit());
    }).observe(this);
  }

  update() {
    const c = this.control;
    const v = this.value ?? "";
    if (c.value !== v) c.value = v;
    const initial = this._templateAttrs();
    for (const name of PROPERTIES) {
      const p = this[name] ?? initial[name];
      if (p === undefined || p === null) c.removeAttribute(name);
      else if (c.getAttribute(name) !== String(p)) c.setAttribute(name, p);
    }
    c.rows = this.rows || 3;
    c.readOnly = Boolean(this.readonly);
    this.syncField();
    this._commit();
    this._fit();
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

  // Autosize: grow to the content, up to maxRows.
  _fit() {
    const c = this.control;
    if (!this.autosize) {
      c.style.removeProperty("height");
      return;
    }
    c.style.height = "auto";
    // Not rendered (hidden, or not laid out yet): the rows set the height
    // until the observer fits it.
    if (!c.getClientRects().length) {
      c.style.removeProperty("height");
      return;
    }
    // At least the rows: height auto gives their height, and the text's when taller.
    let h = c.scrollHeight;
    if (this.maxRows) {
      const line = parseFloat(getComputedStyle(c).lineHeight) || 20;
      const pad = c.offsetHeight - c.clientHeight + parseFloat(getComputedStyle(c).paddingTop) * 2;
      h = Math.min(h, line * this.maxRows + pad);
      c.style.overflowY = c.scrollHeight > h ? "auto" : "hidden";
    }
    c.style.height = `${h}px`;
  }

  formResetCallback() {
    this.value = this._default;
  }

  formStateRestoreCallback(state) {
    this.value = String(state ?? "");
  }
}

define("ray-textarea", RayTextarea);
