// Form-associated base classes.
//
// FormControl: a custom element that takes part in <form> like a native
// control (value submitted under `name`, constraint validation, reset,
// disabled by <fieldset>), through ElementInternals.
//
// FieldControl: a FormControl around one native control in its shadow root,
// with Mantine's input wrapper — label, description, error and the required
// asterisk — wired with ids and ARIA *inside* the shadow root, so the
// accessible name works (a <label for> outside cannot reach into it).

import { RayElement, css } from "./core.js";

export class FormControl extends RayElement {
  static formAssociated = true;
  static delegatesFocus = true;

  #fieldsetDisabled = false;

  constructor() {
    super();
    this.internals = this.attachInternals();
  }

  /** The <form> this control belongs to. */
  get form() { return this.internals.form; }
  get validity() { return this.internals.validity; }
  get validationMessage() { return this.internals.validationMessage; }
  get willValidate() { return this.internals.willValidate; }
  checkValidity() { return this.internals.checkValidity(); }
  reportValidity() { return this.internals.reportValidity(); }

  /** Disabled by its own attribute or by a disabled <fieldset>. */
  get effectivelyDisabled() {
    return Boolean(this.disabled) || this.#fieldsetDisabled === true;
  }

  formDisabledCallback(disabled) {
    this.#fieldsetDisabled = disabled;
    this.requestUpdate();
  }

  /** Re-dispatches a non-composed event (e.g. `change`) from the host. */
  forward(event) {
    this.dispatchEvent(new Event(event.type, { bubbles: true, cancelable: event.cancelable }));
  }

  /**
   * Enter in `control` submits the form, as in a native text field. The
   * native control in a shadow root has no form owner, so the browser's own
   * implicit submission never reaches the <form>: this does it the way HTML
   * does (see implicitSubmit).
   */
  submitOnEnter(control) {
    control.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || e.defaultPrevented) return;
      const form = this.form;
      if (!form) return;
      e.preventDefault();
      implicitSubmit(form);
    });
  }
}

// Native controls whose Enter submits (HTML's "fields that block implicit
// submission").
const TEXT_TYPES = ["text", "search", "url", "tel", "email", "password", "date", "month", "week", "time", "datetime-local", "number"];

// A native submit button, or a form-associated custom element with
// type="submit" (ray-button, or an app's own).
const isSubmitButton = (el) =>
  (el.localName === "button" && (el.getAttribute("type") ?? "submit") === "submit") ||
  (el.localName === "input" && ["submit", "image"].includes(el.type)) ||
  (el.constructor.formAssociated === true && el.type === "submit");

const blocksImplicitSubmission = (el) =>
  el.constructor.implicitSubmission === true || (el.localName === "input" && TEXT_TYPES.includes(el.type));

/**
 * HTML's implicit submission of `form`: a click on its first submit button
 * (nothing when that button is disabled), or, without one, a submit when the
 * form has a single text field.
 * @param {HTMLFormElement} form
 */
export function implicitSubmit(form) {
  const elements = [...form.elements];
  const button = elements.find(isSubmitButton);
  if (button) {
    if (!button.matches(":disabled")) button.click();
    return;
  }
  if (elements.filter(blocksImplicitSubmission).length <= 1) form.requestSubmit();
}

/** The field wrapper around a control: label, description, box, error. */
export const fieldStyles = css`
  :host {
    display: flex;
    flex-direction: column;
    font-size: var(--_fs);
  }
  /* description-position="below": after the control, with the error (the DOM
     order and aria-describedby stay the same). */
  :host([description-position="below"]) .description { order: 1; margin: var(--ray-space-1) 0 0; }
  :host([description-position="below"]) .error { order: 2; }
  .label {
    display: inline-block;
    align-self: flex-start;
    margin-bottom: var(--ray-space-1);
    font-size: var(--_fs);
    font-weight: var(--ray-font-weight-medium);
    color: var(--ray-foreground);
    cursor: default;
  }
  .required { color: var(--ray-destructive); }
  .description {
    margin: calc(var(--ray-space-1) * -0.5) 0 var(--ray-space-1);
    font-size: calc(var(--_fs) - 0.125rem);
    line-height: var(--ray-line-height-sm);
    color: var(--ray-muted-foreground);
  }
  .error {
    margin-top: var(--ray-space-1);
    font-size: calc(var(--_fs) - 0.125rem);
    line-height: var(--ray-line-height-sm);
    color: var(--ray-destructive);
  }
  [hidden] { display: none !important; }
`;

/** A text-like control box: input, textarea, select. */
export const boxStyles = css`
  .box {
    position: relative;
    display: flex;
    align-items: center;
    min-height: var(--_h);
    color: var(--ray-foreground);
    background: var(--ray-background);
    border: 1px solid var(--ray-input);
    border-radius: var(--_r);
    border-start-start-radius: var(--ray-group-radius-ss, var(--_r));
    border-start-end-radius: var(--ray-group-radius-se, var(--_r));
    border-end-start-radius: var(--ray-group-radius-es, var(--_r));
    border-end-end-radius: var(--ray-group-radius-ee, var(--_r));
    transition: border-color var(--ray-duration-fast) var(--ray-easing-standard);
  }
  :host([variant="filled"]) .box { background: var(--ray-field); border-color: transparent; }
  :host([variant="unstyled"]) .box { background: transparent; border-color: transparent; }
  .box:focus-within {
    border-color: var(--ray-primary);
    outline: var(--ray-focus-ring-width) solid var(--ray-ring);
    outline-offset: -1px;
  }
  :host([variant="unstyled"]) .box:focus-within { outline: none; }
  .box[data-invalid] { border-color: var(--ray-destructive); }
  .box[data-invalid]:focus-within { outline-color: color-mix(in srgb, var(--ray-destructive) 45%, transparent); }
  .box[data-disabled] { background: var(--ray-muted); color: var(--ray-muted-foreground); cursor: not-allowed; opacity: 0.75; }
  .control {
    flex: 1;
    min-width: 0;
    height: 100%;
    min-height: calc(var(--_h) - 2px);
    margin: 0;
    padding: 0 calc(var(--_px) * 0.66);
    font: inherit;
    font-size: var(--_ifs, var(--_fs));
    color: inherit;
    background: transparent;
    border: 0;
    outline: none;
  }
  .control::placeholder { color: var(--ray-muted-foreground); opacity: 0.8; }
  .control:disabled { cursor: not-allowed; }
  .section {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    min-width: var(--_h);
    height: calc(var(--_h) - 2px);
    color: var(--ray-muted-foreground);
  }
  .section:not([data-filled]) { display: none; }
  /* A filled section takes the field's padding on its side only. */
  .section[data-filled] + .control { padding-inline-start: 0; }
  .control:has(+ .section[data-filled]) { padding-inline-end: 0; }
`;

/** The left and right sections, for a template that places them itself (sections: false). */
export const SECTION_LEFT = `<span class="section" part="left-section"><slot name="left"></slot></span>`;
export const SECTION_RIGHT = `<span class="section" part="right-section"><slot name="right"></slot></span>`;

/**
 * Markup of a field around `control`, whose element must carry
 * id="control" and class="control". Sections are slots "left" and "right".
 */
export function fieldTemplate(control, { sections = true } = {}) {
  const left = sections ? SECTION_LEFT : "";
  const right = sections ? SECTION_RIGHT : "";
  return `
    <label class="label" part="label" for="control" hidden><span class="label-text"></span><span class="required" aria-hidden="true" hidden> *</span></label>
    <div class="description" part="description" id="description" hidden></div>
    <div class="box" part="wrapper">${left}${control}${right}</div>
    <div class="error" part="error" id="error" hidden></div>`;
}

/**
 * A FormControl around one native control (#control in the shadow root).
 * Subclasses declare the field properties with FieldControl.fieldProperties.
 */
export class FieldControl extends FormControl {
  #wired = false;

  static fieldProperties = {
    name: { type: String, reflect: true },
    label: { type: String },
    description: { type: String },
    error: { type: String },
    required: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    size: { type: String, reflect: true, default: "sm" },
    radius: { type: String, reflect: true },
    variant: { type: String, reflect: true, default: "default" },
    descriptionPosition: { type: String, reflect: true, default: "above" },
  };

  constructor() {
    super();
    /** The native control in the shadow root. */
    this.control = this.$("#control");
  }

  connectedCallback() {
    super.connectedCallback();
    if (!this.#wired) {
      this.#wired = true;
      for (const side of ["left", "right"]) {
        const slot = this.$(`slot[name="${side}"]`);
        slot?.addEventListener("slotchange", () => {
          slot.parentElement.toggleAttribute("data-filled", slot.assignedNodes().length > 0);
        });
      }
      this.wire?.();
    }
  }

  /** Label, description, error, ARIA and validity. Call from update(). */
  syncField() {
    const label = this.$(".label");
    label.hidden = !this.label;
    this.$(".label-text").textContent = this.label ?? "";
    this.$(".required").hidden = !this.required;

    const desc = this.$("#description");
    desc.hidden = !this.description;
    desc.textContent = this.description ?? "";
    const err = this.$("#error");
    err.hidden = !this.error;
    err.textContent = this.error ?? "";

    const c = this.control;
    const described = [this.description ? "description" : "", this.error ? "error" : ""].filter(Boolean).join(" ");
    if (described) c.setAttribute("aria-describedby", described);
    else c.removeAttribute("aria-describedby");
    if (this.error) c.setAttribute("aria-invalid", "true");
    else c.removeAttribute("aria-invalid");
    // Without a visible label, the host's aria-label names the control.
    const aria = this.getAttribute("aria-label");
    if (!this.label && aria) c.setAttribute("aria-label", aria);
    else c.removeAttribute("aria-label");

    c.required = Boolean(this.required);
    c.disabled = this.effectivelyDisabled;
    const box = this.$(".box");
    box?.toggleAttribute("data-invalid", Boolean(this.error));
    box?.toggleAttribute("data-disabled", this.effectivelyDisabled);
    this.syncValidity();
  }

  /** Mirrors the native control's validity into the form. */
  syncValidity() {
    const c = this.control;
    if (c.validity.valid) this.internals.setValidity({});
    else this.internals.setValidity(c.validity, c.validationMessage, c);
  }
}
