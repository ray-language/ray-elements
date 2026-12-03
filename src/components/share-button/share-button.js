// <ray-share-button>: shares a link or a text the best way there is: the
// system share sheet in a raylang app on a phone (through the host,
// core/host.js), the browser's share sheet where there is one, else the
// clipboard (and it says "Copied"). Empty, it is a square button with the
// share icon; with text, a button like ray-button. Without text or url it
// shares the page's address.

import { css, define, defineStrings } from "../../core/core.js";
import { RayButton } from "../button/button.js";
import { srOnlyStyles } from "../../core/styles.js";
import { share } from "../../core/host.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "share-button.label": "Share",
  "share-button.copied": "Copied",
};
defineStrings(STRINGS);

// How long "Copied" shows.
const COPIED_MS = 2000;

const styles = css`
  /* Empty: a square with the share icon, as ray-icon-button. */
  :host([data-icon-only]) { width: var(--_h); }
  :host([data-icon-only]) .button { width: var(--_h); padding: 0; }
  .fallback { display: flex; }
  .fallback svg { display: block; width: 1.15em; height: 1.15em; }
  :host([data-icon-only]) .label { font-size: calc(var(--_fs) * 1.15); }
`;

export class RayShareButton extends RayButton {
  static properties = {
    ...RayButton.properties,
    variant: { type: String, reflect: true, default: "default" },
    url: { type: String, reflect: true },
    text: { type: String, reflect: true },
    shareTitle: { type: String },
    files: { attribute: false },
    label: { type: String, reflect: true },
  };
  static styles = [...RayButton.styles, srOnlyStyles, styles];

  _render(tag) {
    super._render(tag);
    const slot = this._el.querySelector(".label slot:not([name])");
    slot.innerHTML = `<span class="fallback" data-ray-icon="ui.share" aria-hidden="true"></span>`;
    this.paintIcons(slot);
    const live = document.createElement("span");
    live.className = "sr-only";
    live.setAttribute("aria-live", "polite");
    this._el.append(live);
    this._live = live;
    const sync = () => {
      const filled = slot.assignedNodes().some((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent.trim());
      this.toggleAttribute("data-icon-only", !filled);
      this.requestUpdate();
    };
    slot.addEventListener("slotchange", sync);
    sync();
  }

  update() {
    super.update();
    const name = this.label || (this.hasAttribute("data-icon-only") ? this.t("share-button.label") : "");
    if (name) {
      this._el.setAttribute("aria-label", name);
      this._el.title = name;
    } else {
      this._el.removeAttribute("aria-label");
      this._el.removeAttribute("title");
    }
  }

  _click(e) {
    super._click(e);
    if (e.defaultPrevented || this.loading || this.disabled) return;
    this.share();
  }

  /**
   * Shares now (what a click does); resolves to "shared", "copied" or null,
   * and fires ray-share with it.
   */
  async share() {
    const empty = !this.text && !this.url && !this.files?.length;
    const result = await share({
      text: this.text ?? "",
      url: empty ? location.href : this.url ?? "",
      title: this.shareTitle ?? "",
      files: this.files ?? [],
    });
    if (result === "copied") this._copied();
    this.emit("ray-share", { result });
    return result;
  }

  _copied() {
    clearTimeout(this._copiedTimer);
    this.setAttribute("data-copied", "");
    const icon = this.$(".fallback");
    icon?.setAttribute("data-ray-icon", "ui.copied");
    if (icon) this.paintIcons(icon.parentElement);
    this._live.textContent = this.t("share-button.copied");
    this._copiedTimer = setTimeout(() => {
      this.removeAttribute("data-copied");
      icon?.setAttribute("data-ray-icon", "ui.share");
      if (icon) this.paintIcons(icon.parentElement);
      this._live.textContent = "";
    }, COPIED_MS);
  }
}

define("ray-share-button", RayShareButton);
