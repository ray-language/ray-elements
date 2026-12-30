// <ray-checkbox>: a checkbox with label (attribute or content), description
// and error. Submits `value` (default "on") under `name` when checked.

import { css, define } from "../../core/core.js";
import { applyColor, sizeStyles, radiusStyles } from "../../core/styles.js";
import { FieldControl, fieldStyles } from "../../core/form.js";

export const checkStyles = css`
  :host {
    display: block;
    --_s: 1.25rem;
  }
  :host([size="xs"]) { --_s: 1rem; }
  :host([size="md"]) { --_s: 1.5rem; }
  :host([size="lg"]) { --_s: 1.875rem; }
  :host([size="xl"]) { --_s: 2.25rem; }
  .root {
    display: flex;
    align-items: flex-start;
    gap: calc(var(--_s) * 0.6);
  }
  /* The label before the box: start, or left/right as sides of the screen. */
  :host([label-position="start"]) .root,
  :host([label-position="left"]) .root:dir(ltr),
  :host([label-position="right"]) .root:dir(rtl) { flex-direction: row-reverse; justify-content: flex-end; }
  .inner {
    position: relative;
    flex: none;
    display: inline-flex;
    width: var(--_iw, var(--_s));
    height: var(--_s);
  }
  .control {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  .control:disabled { cursor: not-allowed; }
  /* On a touch screen the input takes taps in --ray-touch-target around the
     box, when smaller, without growing it. A checkbox keeps its own size
     with only insets: width and height are set. */
  @media (pointer: coarse) {
    .control {
      --_t: var(--ray-touch-target, 44px);
      inset-block: min(0px, calc(50% - var(--_t) / 2)) auto;
      inset-inline: min(0px, calc(50% - var(--_t) / 2)) auto;
      width: max(100%, var(--_t));
      height: max(100%, var(--_t));
    }
  }
  .indicator {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    color: var(--_contrast);
    background: var(--ray-background);
    border: 1px solid var(--ray-input);
    border-radius: var(--_r);
    transition: background-color var(--ray-duration-fast) var(--ray-easing-standard), border-color var(--ray-duration-fast) var(--ray-easing-standard);
  }
  .control:focus-visible + .indicator {
    outline: var(--ray-focus-ring-width) solid var(--ray-ring);
    outline-offset: var(--ray-focus-ring-offset);
  }
  .control:disabled + .indicator { background: var(--ray-muted); border-color: var(--ray-border); }
  .root[data-invalid] .indicator { border-color: var(--ray-destructive); }
  .body { display: flex; flex-direction: column; justify-content: center; min-height: var(--_s); }
  /* Nothing to show (no label, description or error, an aria-label instead):
     no body, so no gap after the box and it reaches the row's edge. */
  .body[data-empty] { display: none; }
  .label { margin: 0; cursor: pointer; font-weight: var(--ray-font-weight-regular); line-height: var(--ray-line-height-sm); }
  .description, .error { margin: var(--ray-space-1) 0 0; }
  :host([disabled]) .label { color: var(--ray-muted-foreground); cursor: not-allowed; }
`;

const styles = css`
  :host { --_r: var(--ray-radius-sm); }
  .indicator { --ray-icon-stroke: 3; }
  .check, .dash { display: none; }
  .check svg, .dash svg { width: calc(var(--_s) * 0.65); height: calc(var(--_s) * 0.65); }
  .control:checked + .indicator,
  .control:indeterminate + .indicator { background: var(--_filled); border-color: var(--_filled); }
  .control:checked:not(:indeterminate) + .indicator .check { display: inline-flex; }
  .control:indeterminate + .indicator .dash { display: inline-flex; }
  :host([variant="outline"]) .control:checked + .indicator,
  :host([variant="outline"]) .control:indeterminate + .indicator { background: var(--ray-background); color: var(--_filled); }
  .control:disabled:checked + .indicator,
  .control:disabled:indeterminate + .indicator { background: var(--ray-border); border-color: var(--ray-border); color: var(--ray-muted-foreground); }
`;

export function checkTemplate(indicator, inputAttrs = "") {
  return `
    <div class="root" part="root">
      <span class="inner">
        <input type="checkbox" id="control" class="control" part="input" ${inputAttrs}>
        ${indicator}
      </span>
      <span class="body">
        <label class="label" part="label" for="control" hidden><span class="label-text"></span><slot></slot><span class="required" aria-hidden="true" hidden> *</span></label>
        <div class="description" part="description" id="description" hidden></div>
        <div class="error" part="error" id="error" hidden></div>
      </span>
    </div>`;
}

export class RayCheckbox extends FieldControl {
  static properties = {
    ...FieldControl.fieldProperties,
    checked: { type: Boolean, attribute: false },
    indeterminate: { type: Boolean, reflect: true },
    value: { type: String, reflect: true, default: "on" },
    color: { type: String, reflect: true },
    variant: { type: String, reflect: true, default: "filled" },
    labelPosition: { type: String, reflect: true, default: "end" },
  };
  static styles = [sizeStyles, radiusStyles, fieldStyles, checkStyles, styles];
  static template = checkTemplate(`<span class="indicator" part="indicator" aria-hidden="true"><span class="check" data-ray-icon="ui.checked"></span><span class="dash" data-ray-icon="ui.indeterminate"></span></span>`);

  wire() {
    // The `checked` attribute is the default state, like on <input>.
    this._default = this.hasAttribute("checked");
    if (!this.hasValue("checked")) this.commitProperty("checked", this._default);
    this.control.addEventListener("change", (e) => {
      this.commitProperty("checked", this.control.checked);
      if (this.indeterminate) this.indeterminate = false;
      this._commit();
      this.forward(e);
    });
    const slot = this.$(".label slot");
    slot.addEventListener("slotchange", () => this.requestUpdate());
  }

  update() {
    const c = this.control;
    c.checked = Boolean(this.checked);
    c.indeterminate = Boolean(this.indeterminate);
    if (this.indeterminate) c.setAttribute("aria-checked", "mixed");
    else c.removeAttribute("aria-checked");
    applyColor(this.$(".root"), this.color);
    this.syncField();
    // The label shows for the attribute or for slotted content.
    const slotted = this.$(".label slot").assignedNodes().some((n) => n.nodeType === 1 || n.textContent.trim());
    this.$(".label").hidden = !(this.label || slotted);
    this.$(".root").toggleAttribute("data-invalid", Boolean(this.error));
    const body = this.$(".body");
    body.toggleAttribute("data-empty", [...body.children].every((el) => el.hidden));
    // :state(checked), to style on and off from outside (::part does not see it).
    try {
      if (this.checked) this.internals.states?.add("checked");
      else this.internals.states?.delete("checked");
    } catch {}
    this._commit();
  }

  _commit() {
    this.internals.setFormValue(this.checked ? (this.value ?? "on") : null);
    this.syncValidity();
  }

  formResetCallback() {
    this.checked = this._default;
    this.indeterminate = false;
  }

  formStateRestoreCallback(state) {
    this.checked = state !== null && state !== undefined;
  }
}

define("ray-checkbox", RayCheckbox);
