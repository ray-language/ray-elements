// <ray-drawer>: a panel that slides in from an edge (Mantine's Drawer).
//
// It is a RayDialog with another look: the same native <dialog>, focus
// handling, Escape, persistent, data-dialog-close, returnValue, scroll lock
// and toasts slot. `modeless` makes it a side panel that leaves the page
// interactive (no backdrop, no scroll lock; Escape still closes it).

import { css, define, defineStrings } from "../../core/core.js";
import { RayDialog } from "../dialog/dialog.js";
import { overlayStyles } from "../../core/styles.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "drawer.close": "Close",
};
defineStrings(STRINGS);

const SIZES = { xs: "20rem", sm: "23.75rem", md: "27.5rem", lg: "38.75rem", xl: "48.75rem", full: "100%" };

const styles = css`
  /* The safe areas (notch, status bar, home indicator; 0 outside a phone with
     viewport-fit=cover). A drawer pads the edges of the screen it touches by
     them, so its background runs under the bars and its content stays clear;
     a bottom drawer stops under the status bar. A floating drawer moves away
     from them instead. --_it/--_ir/--_ib/--_il: the panel's insets;
     --_pt/--_pr/--_pb/--_pl: its padding. The on-screen keyboard
     (--ray-keyboard-inset, core/keyboard.js) raises the bottom edge: a
     bottom drawer rises with it, a side drawer ends above it. */
  :host {
    display: contents; --_size: 27.5rem; --_r: 0px; --ray-surface: var(--ray-card);
    --_st: env(safe-area-inset-top, 0px); --_sr: env(safe-area-inset-right, 0px);
    --_sb: env(safe-area-inset-bottom, 0px); --_sl: env(safe-area-inset-left, 0px);
    --_kb: var(--ray-keyboard-inset, 0px);
    --_it: 0px; --_ir: 0px; --_ib: var(--_kb); --_il: 0px;
  }
  :host([floating]) {
    --_r: var(--ray-radius-lg);
    --_it: calc(var(--ray-space-3) + var(--_st)); --_ir: calc(var(--ray-space-3) + var(--_sr));
    --_ib: calc(var(--ray-space-3) + max(var(--_sb), var(--_kb))); --_il: calc(var(--ray-space-3) + var(--_sl));
  }
  dialog:focus { outline: none; }
  dialog {
    position: fixed;
    box-sizing: border-box;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: var(--_pt) var(--_pr) var(--_pb) var(--_pl); /* physical */
    overflow: hidden;
    color: var(--ray-card-foreground);
    background: var(--ray-card);
    border: 0 solid var(--ray-overlay-border);
    background-clip: padding-box;
    border-radius: var(--_r);
    box-shadow: var(--ray-shadow-xl);
  }
  dialog[open] { display: flex; flex-direction: column; }
  dialog::backdrop { animation: ray-fade-in var(--ray-duration-base) var(--ray-easing-out); }

  /* position: start/end follow the writing direction, left/right are sides
     of the screen. A side drawer: full height, padded at the top, the bottom
     and its outer side. */
  dialog {
    --_pt: var(--_st); --_pb: max(0px, var(--_sb) - var(--_kb)); --_pl: 0px; --_pr: var(--_sr);
    inset: var(--_it) var(--_ir) var(--_ib) auto; /* physical */
    width: min(calc(var(--_size) + var(--_pl) + var(--_pr)), calc(100vw - var(--_il) - var(--_ir)));
    height: calc(100dvh - var(--_it) - var(--_ib));
    border-inline-start-width: 1px;
    --_from: translateX(100%);
  }
  dialog:dir(rtl) { --_pl: var(--_sl); --_pr: 0px; inset: var(--_it) auto var(--_ib) var(--_il); --_from: translateX(-100%); /* physical */ }
  :host([position="start"]) dialog {
    --_pl: var(--_sl); --_pr: 0px;
    inset: var(--_it) auto var(--_ib) var(--_il); /* physical */
    border-inline-start-width: 0;
    border-inline-end-width: 1px;
    --_from: translateX(-100%);
  }
  :host([position="start"]) dialog:dir(rtl) { --_pl: 0px; --_pr: var(--_sr); inset: var(--_it) var(--_ir) var(--_ib) auto; --_from: translateX(100%); /* physical */ }
  :host([position="right"]) dialog, :host([position="right"]) dialog:dir(rtl) {
    --_pl: 0px; --_pr: var(--_sr);
    inset: var(--_it) var(--_ir) var(--_ib) auto; /* physical */
    border-width: 0;
    border-left-width: 1px; /* physical */
    --_from: translateX(100%);
  }
  :host([position="left"]) dialog, :host([position="left"]) dialog:dir(rtl) {
    --_pl: var(--_sl); --_pr: 0px;
    inset: var(--_it) auto var(--_ib) var(--_il); /* physical */
    border-width: 0;
    border-right-width: 1px; /* physical */
    --_from: translateX(-100%);
  }
  /* Top and bottom: full width, padded at their edge and at the sides; the
     size is the content's, the padding comes on top of it. */
  :host([position="top"]) dialog, :host([position="top"]) dialog:dir(rtl) {
    --_pt: var(--_st); --_pb: 0px; --_pl: var(--_sl); --_pr: var(--_sr);
    inset: var(--_it) var(--_ir) auto var(--_il); /* physical */
    width: calc(100vw - var(--_il) - var(--_ir));
    height: min(calc(var(--_size) + var(--_pt)), calc(100dvh - var(--_it) - max(var(--_ib), var(--_sb))));
    border-width: 0;
    border-bottom-width: 1px;
    --_from: translateY(-100%);
  }
  :host([position="bottom"]) dialog, :host([position="bottom"]) dialog:dir(rtl) {
    --_pt: 0px; --_pb: max(0px, var(--_sb) - var(--_kb)); --_pl: var(--_sl); --_pr: var(--_sr);
    inset: auto var(--_ir) var(--_ib) var(--_il); /* physical */
    width: calc(100vw - var(--_il) - var(--_ir));
    height: min(calc(var(--_size) + var(--_pb)), calc(100dvh - max(var(--_it), var(--_st)) - var(--_ib)));
    border-width: 0;
    border-top-width: 1px;
    --_from: translateY(100%);
  }
  /* size="content": as big as what it holds, up to the screen (clear of the
     status bar for a bottom drawer); the body scrolls past that. */
  :host([size="content"]) dialog { width: max-content; max-width: calc(100vw - var(--_il) - var(--_ir)); }
  :host([size="content"][position="top"]) dialog, :host([size="content"][position="bottom"]) dialog {
    width: calc(100vw - var(--_il) - var(--_ir));
    height: auto;
  }
  :host([size="content"][position="top"]) dialog { max-height: calc(100dvh - var(--_it) - max(var(--_ib), var(--_sb))); }
  :host([size="content"][position="bottom"]) dialog { max-height: calc(100dvh - max(var(--_it), var(--_st)) - var(--_ib)); }
  :host([floating]) dialog, :host([floating]) dialog:dir(rtl) { border-width: 1px; --_pt: 0px; --_pr: 0px; --_pb: 0px; --_pl: 0px; }
  /* A modeless dialog is not in the top layer: stack it above sticky headers
     and dropdowns (an ancestor with transform/filter would still clip it). */
  dialog:not(:modal) { z-index: var(--ray-z-overlay); }
  dialog[open] { animation: ray-drawer-in var(--ray-duration-slow) var(--ray-easing-out); }
  @keyframes ray-drawer-in { from { transform: var(--_from); } }
  @keyframes ray-fade-in { from { opacity: 0; } }

  .header { display: flex; align-items: center; gap: var(--ray-space-3); padding: var(--ray-space-md); border-bottom: 1px solid var(--ray-border); }
  .header[data-empty] { display: none; }
  .header:has(.description:not([hidden])) { align-items: flex-start; }
  /* The header slot and the close button, centered on the title's line
     whether or not a description follows it. */
  .actions { display: flex; flex: none; align-items: center; gap: var(--ray-space-3); height: calc(var(--ray-font-size-lg) * var(--ray-line-height-heading)); }
  .heading { display: grid; flex: 1; gap: var(--ray-space-1); min-width: 0; }
  .title { margin: 0; font-size: var(--ray-font-size-lg); font-weight: var(--ray-font-weight-semibold); line-height: var(--ray-line-height-heading); }
  .description { margin: 0; font-size: var(--ray-font-size-sm); color: var(--ray-muted-foreground); }
  .close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--ray-control-height-xs);
    height: var(--ray-control-height-xs);
    margin-inline-start: auto;
    padding: 0;
    color: var(--ray-muted-foreground);
    background: transparent;
    border: 0;
    border-radius: var(--ray-radius-sm);
    cursor: pointer;
  }
  .close:hover { background: var(--ray-accent); color: var(--ray-foreground); }
  .close svg { width: 1rem; height: 1rem; }
  .body { flex: 1; overflow: auto; padding: var(--ray-space-md); }
  .footer { display: flex; justify-content: flex-end; gap: var(--ray-space-2); padding: var(--ray-space-md); border-top: 1px solid var(--ray-border); }
  .footer:not([data-filled]) { display: none; }
`;

export class RayDrawer extends RayDialog {
  static properties = {
    ...RayDialog.properties,
    closeLabel: { type: String, attribute: "close-label", string: "drawer.close" },
    position: { type: String, reflect: true, default: "end" },
    size: { type: String, reflect: true, default: "md" },
    modeless: { type: Boolean, reflect: true },
    floating: { type: Boolean, reflect: true },
  };
  static styles = [overlayStyles, styles];
  static template = `
    <dialog part="drawer" aria-labelledby="title" tabindex="-1">
      <header class="header" part="header">
        <div class="heading"><h2 class="title" id="title" part="title"></h2><p class="description" id="description" part="description" hidden></p></div>
        <div class="actions"><slot name="header"></slot><button class="close focus-ring" part="close" type="button"><span data-ray-icon="ui.close" aria-hidden="true"></span></button></div>
      </header>
      <div class="body" part="body"><slot></slot></div>
      <footer class="footer" part="footer"><slot name="footer"></slot></footer>
      <slot name="overlay"></slot>
    </dialog>`;

  isModal() {
    return !this.modeless;
  }

  /** Leaves through the edge it came from (the --_from of its entry). */
  exitKeyframes() {
    const to = getComputedStyle(this.dialog).getPropertyValue("--_from").trim() || "translateX(100%)";
    return [{ transform: "none" }, { transform: to }];
  }

  update(changed) {
    // xs…xl, full, content (CSS above), or any CSS length.
    const size = this.size === "content" ? "" : SIZES[this.size] ?? this.size;
    if (size) this.style.setProperty("--_size", size);
    else this.style.removeProperty("--_size");
    super.update(changed);
  }
}

define("ray-drawer", RayDrawer);
