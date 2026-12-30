// <ray-switch>: an on/off toggle. Same API as <ray-checkbox> (checked,
// value, name, label…); announced as a switch.

import { css, define } from "../../core/core.js";
import { RayCheckbox, checkTemplate } from "../checkbox/checkbox.js";
import { haptic } from "../../core/host.js";

const styles = css`
  :host {
    --_r: var(--ray-radius-full);
    --_iw: calc(var(--_s) * 1.9);
  }
  .indicator {
    position: relative;
    justify-content: flex-start;
    /* Off: tokens of its own, for a theme where muted and input are close to the page. */
    background: var(--ray-switch-track, var(--ray-muted));
    border-color: var(--ray-switch-track-border, var(--ray-input));
  }
  .thumb {
    position: absolute;
    top: 50%;
    inset-inline-start: 2px;
    width: calc(var(--_s) - 6px);
    height: calc(var(--_s) - 6px);
    background: var(--ray-switch-thumb, var(--ray-white));
    border: 1px solid var(--ray-border);
    border-radius: var(--_r);
    box-shadow: var(--ray-shadow-xs);
    transform: translateY(-50%);
    transition: inset-inline-start var(--ray-duration-base) var(--ray-easing-standard);
  }
  .control:checked + .indicator { background: var(--_filled); border-color: var(--_filled); }
  /* The thumb takes the text color of the filled shade: white on dark fills,
     black on light ones (yellow, or "dark" in the dark scheme). */
  .control:checked + .indicator .thumb { inset-inline-start: calc(100% - var(--_s) + 4px); border-color: transparent; background: var(--_contrast); }
  /* Disabled: a muted track (gray when on, like a disabled checkbox) and a
     plain thumb that stays visible on it, on its side. */
  .control:disabled + .indicator .thumb { background: var(--ray-background); border-color: var(--ray-border); box-shadow: none; }
`;

export class RaySwitch extends RayCheckbox {
  static styles = [...RayCheckbox.styles, styles];
  static template = checkTemplate(`<span class="indicator" part="track" aria-hidden="true"><span class="thumb" part="thumb"></span></span>`, `role="switch"`);

  wire() {
    super.wire();
    // A light tap as it flips (with haptics on: core/host.js).
    this.control.addEventListener("change", () => haptic("light"));
  }
}

define("ray-switch", RaySwitch);
