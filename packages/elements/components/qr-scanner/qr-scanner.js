// <ray-qr-scanner active>: the camera, a guide, and the text of the first QR
// code it sees (ray-scan). The counterpart of ray-qr: redeem a gift card,
// check a ticket, pair a device.
//
// The camera is the page's (getUserMedia): a browser on https or localhost,
// and the webview of a raylang app on iOS (NSCameraUsageDescription in
// [app.plist]). Frames are read with the system's BarcodeDetector where
// there is one (Chrome on Android) and with our own decoder elsewhere
// (core/qr-decode.js: Safari and iOS have none).
//
//   <ray-qr-scanner id="scan" active label="Scan the gift card"></ray-qr-scanner>
//   scan.addEventListener("ray-scan", (e) => redeem(e.detail.text));

import { RayElement, css, define, defineStrings } from "../../core/core.js";
import { decodeQr } from "../../core/qr-decode.js";

export { decodeQr };

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "qr-scanner.label": "QR code scanner",
  "qr-scanner.starting": "Starting the camera…",
  "qr-scanner.denied": "The camera is not allowed. Allow it in the settings to scan.",
  "qr-scanner.unavailable": "There is no camera to scan with.",
  "qr-scanner.read": "Code read",
  "qr-scanner.rejected": "Code not accepted",
  "qr-scanner.torch": "Flashlight",
};
defineStrings(STRINGS);

// The longest side a frame is read at: enough for a code across a third of
// the picture, cheap enough for several reads a second.
const READ_PX = 720;
// Between two reads, ms.
const EVERY_MS = 120;
// In continuous mode, the same text again only after this long, ms.
const REPEAT_MS = 2500;
// How long the guide stays green after a read, or red after reject(), ms.
const MARK_MS = { read: 600, rejected: 1200 };

const styles = css`
  :host {
    display: block;
    position: relative;
    overflow: hidden;
    aspect-ratio: var(--ray-qr-scanner-aspect, 1);
    color: #fff;
    background: #000;
    border-radius: var(--ray-qr-scanner-radius, var(--ray-radius-lg));
    isolation: isolate;
  }
  :host([hidden]) { display: none; }
  video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  :host([data-mirror]) video { transform: scaleX(-1); }
  /* The guide: a square with its corners drawn, the rest dimmed around it. */
  .guide {
    position: absolute;
    inset: 0;
    margin: auto;
    width: var(--ray-qr-scanner-guide, 65%);
    aspect-ratio: 1;
    max-height: 80%;
    border-radius: var(--ray-radius-md);
    box-shadow: 0 0 0 100vmax rgb(0 0 0 / 0.35);
    pointer-events: none;
    --_c: 1.5rem;
    --_w: 0.25rem;
    background:
      linear-gradient(currentColor, currentColor) top left / var(--_c) var(--_w) no-repeat,
      linear-gradient(currentColor, currentColor) top left / var(--_w) var(--_c) no-repeat,
      linear-gradient(currentColor, currentColor) top right / var(--_c) var(--_w) no-repeat,
      linear-gradient(currentColor, currentColor) top right / var(--_w) var(--_c) no-repeat,
      linear-gradient(currentColor, currentColor) bottom left / var(--_c) var(--_w) no-repeat,
      linear-gradient(currentColor, currentColor) bottom left / var(--_w) var(--_c) no-repeat,
      linear-gradient(currentColor, currentColor) bottom right / var(--_c) var(--_w) no-repeat,
      linear-gradient(currentColor, currentColor) bottom right / var(--_w) var(--_c) no-repeat;
    transition: color var(--ray-duration-fast);
  }
  :host([data-state="read"]) .guide { color: var(--ray-green-filled, #2f9e44); }
  :host([data-state="rejected"]) .guide { color: var(--ray-red-filled, #e03131); }
  :host(:not([data-state="scanning"]):not([data-state="read"]):not([data-state="rejected"])) .guide { visibility: hidden; }
  .status {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: var(--ray-space-lg);
    text-align: center;
    font-size: var(--ray-font-size-sm);
    line-height: var(--ray-line-height-sm, 1.45);
  }
  .status:empty, :host([data-state="scanning"]) .status, :host([data-state="read"]) .status, :host([data-state="rejected"]) .status { display: none; }
  .torch {
    position: absolute;
    inset-block-end: var(--ray-space-3);
    inset-inline-end: var(--ray-space-3);
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    color: #fff;
    background: rgb(0 0 0 / 0.45);
    border: 0;
    border-radius: var(--ray-radius-full);
    cursor: pointer;
    --ray-icon-size: 1.25rem;
  }
  /* Its own SVG (the registry has no flashlight): sized like a ray-icon. */
  .torch svg { width: var(--ray-icon-size); height: var(--ray-icon-size); }
  .torch[hidden] { display: none; }
  .torch[aria-pressed="true"] { color: #000; background: #fff; }
  .torch:focus-visible { outline: var(--ray-focus-ring-width) solid var(--ray-ring); outline-offset: 2px; }
  ::slotted(*) { position: absolute; }
`;

// A flashlight (the registry has none).
const TORCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 2h10v4l-2 4v11a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V10L7 6z"/><path d="M7 6h10"/><path d="M12 13v2"/></svg>`;

export class RayQrScanner extends RayElement {
  static properties = {
    active: { type: Boolean, reflect: true },
    facing: { type: String, reflect: true, default: "environment" },
    continuous: { type: Boolean, reflect: true },
    torch: { type: Boolean, reflect: true },
    label: { type: String, string: "qr-scanner.label" },
  };
  static styles = [styles];
  // No <video> here: one cloned from a template is born in the template's
  // inert document, and WebKit on iOS plays it but never paints it (a black
  // box that still reads codes). The constructor makes it in the page's.
  static template = `
    <div class="guide" part="guide"></div>
    <div class="status" part="status" role="status" aria-live="polite"></div>
    <button class="torch" part="torch" type="button" aria-pressed="false" hidden>${TORCH}</button>
    <slot></slot>`;

  #stream = null;
  #starting = 0;
  #timer = 0;
  #canvas = null;
  #detector = undefined;
  #last = { text: "", at: 0, rejected: false };
  #rejected = false;
  #rejectUntil = 0;
  #marked = 0;
  #onVisibility = () => this.#sync();

  constructor() {
    super();
    const video = document.createElement("video");
    video.setAttribute("part", "video");
    // The attributes for the markup; the properties, since only the parser
    // turns the muted attribute into a muted video.
    for (const attr of ["playsinline", "muted", "autoplay", "disablepictureinpicture"]) video.setAttribute(attr, "");
    video.playsInline = true;
    video.muted = true;
    video.autoplay = true;
    this.shadowRoot.prepend(video);
    this.$(".torch").addEventListener("click", () => {
      this.torch = !this.torch;
    });
  }

  /** The video element showing the camera. */
  get video() {
    return this.$("video");
  }

  /** Whether the camera is on (it may still be asking for permission). */
  get scanning() {
    return Boolean(this.#stream);
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this.#onVisibility);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this.#onVisibility);
    this.#stop();
  }

  update(changed) {
    this.setAttribute("role", "region");
    this.setAttribute("aria-label", this.label || this.t("qr-scanner.label"));
    this.$(".torch").setAttribute("aria-label", this.t("qr-scanner.torch"));
    this.$(".torch").setAttribute("aria-pressed", String(Boolean(this.torch)));
    this.toggleAttribute("data-mirror", this.facing === "user");
    // A new camera: start again.
    if (changed.has("facing") && this.#stream) this.#stop();
    if (changed.has("torch")) this.#applyTorch();
    this.#sync();
  }

  // The camera on while active and the page shows; off otherwise (a phone's
  // camera in the background would drain it, and the system shows its light).
  #sync() {
    const want = this.active && this.isConnected && document.visibilityState !== "hidden";
    if (want && !this.#stream && !this.#starting) this.#start();
    else if (!want && (this.#stream || this.#starting)) this.#stop();
  }

  async #start() {
    const run = ++this.#starting;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.#starting = 0;
      this.#fail("unavailable", new DOMException("No camera API here (an insecure page?)", "NotSupportedError"));
      return;
    }
    this.#state("starting", this.t("qr-scanner.starting"));
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: this.facing || "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
    } catch (error) {
      if (run !== this.#starting) return;
      this.#starting = 0;
      const denied = error?.name === "NotAllowedError" || error?.name === "SecurityError";
      this.#fail(denied ? "denied" : "unavailable", error);
      return;
    }
    // Turned off (or restarted) while the system asked.
    if (run !== this.#starting) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    this.#starting = 0;
    this.#stream = stream;
    // A new session forgets the last code, unless reject() brought it back.
    if (Date.now() >= this.#rejectUntil) this.#last = { text: "", at: 0, rejected: false };
    const video = this.video;
    video.srcObject = stream;
    // Not awaited: on a video that showed an earlier stream, play() can stay
    // pending; the reads skip frames with no picture until it plays.
    video.play()?.catch(() => {});
    const track = stream.getVideoTracks()[0];
    const caps = track?.getCapabilities?.() ?? {};
    this.$(".torch").hidden = !caps.torch;
    this.#applyTorch();
    // Back on after reject(): the guide says no first.
    if (Date.now() < this.#rejectUntil) this.#mark("rejected");
    else this.#state("scanning", "");
    this.#schedule();
  }

  #stop() {
    this.#starting = 0;
    clearTimeout(this.#marked);
    clearTimeout(this.#timer);
    this.#timer = 0;
    this.#stream?.getTracks().forEach((t) => t.stop());
    this.#stream = null;
    const video = this.$("video");
    if (video.srcObject) video.srcObject = null;
    this.$(".torch").hidden = true;
    if (this.getAttribute("data-state") !== "denied" && this.getAttribute("data-state") !== "unavailable") this.#state("", "");
  }

  #applyTorch() {
    const track = this.#stream?.getVideoTracks()[0];
    if (!track?.getCapabilities?.().torch) return;
    track.applyConstraints({ advanced: [{ torch: Boolean(this.torch) }] }).catch(() => {});
  }

  #state(state, message) {
    if (state) this.setAttribute("data-state", state);
    else this.removeAttribute("data-state");
    this.$(".status").textContent = message;
  }

  #fail(state, error) {
    this.#state(state, this.t(`qr-scanner.${state}`));
    this.emit("ray-error", { error, reason: state });
  }

  #schedule() {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#read(), EVERY_MS);
  }

  async #read() {
    this.#timer = 0;
    if (!this.#stream) return;
    const found = await this.readFrame().catch(() => null);
    if (!this.#stream) return;
    if (found && this.#fresh(found.text)) {
      this.#rejected = false;
      const go = this.emit("ray-scan", found, { cancelable: true });
      // reject() in a listener: red, and the camera stays on for another.
      if (!this.#rejected) this.#mark("read");
      if (!this.continuous && go && !this.#rejected) {
        // One read: the camera goes off (the light too).
        this.active = false;
        return;
      }
    }
    this.#schedule();
  }

  /**
   * The code just read is not one the app takes (an unknown card, a used
   * ticket): the guide turns red instead of green, and the camera stays on,
   * or comes back on after a single read, to scan another. Call it in the
   * ray-scan listener, or later once the code is checked.
   */
  reject() {
    this.#rejected = true;
    this.#last.rejected = true;
    this.#last.at = Date.now();
    // A single read turned it off (or is turning it off): back on.
    if (!this.active && this.isConnected) {
      this.#rejectUntil = Date.now() + MARK_MS.rejected;
      this.active = true;
    }
    if (this.#stream) this.#mark("rejected");
  }

  // Green after a read, red after reject(), for a moment; then scanning.
  #mark(state) {
    clearTimeout(this.#marked);
    this.#state(state, this.t(`qr-scanner.${state}`));
    this.#marked = setTimeout(() => {
      this.#rejectUntil = 0;
      if (this.#stream) this.#state("scanning", "");
    }, MARK_MS[state]);
  }

  // Whether to report `text`: in continuous mode, and after reject(), the
  // same code is reported again only once it was out of sight for a while
  // (a rejected card still in front of the camera is not rejected again and
  // again).
  #fresh(text) {
    const now = Date.now();
    if ((this.continuous || this.#last.rejected) && text === this.#last.text && now - this.#last.at < REPEAT_MS) {
      this.#last.at = now;
      return false;
    }
    this.#last = { text, at: now, rejected: false };
    return true;
  }

  /**
   * Reads the code in the camera's current frame, or in `source` (an image,
   * a canvas, a video, an ImageBitmap or ImageData): { text, … } or null.
   * @param {CanvasImageSource | ImageData} [source]
   */
  async readFrame(source = this.video) {
    if (source instanceof ImageData) return decodeQr(source);
    const w = source.videoWidth ?? source.naturalWidth ?? source.width;
    const h = source.videoHeight ?? source.naturalHeight ?? source.height;
    if (!w || !h) return null;
    const detector = await this.#barcodeDetector();
    if (detector) {
      try {
        const [code] = await detector.detect(source);
        if (code) {
          const text = code.rawValue;
          return { text, bytes: new TextEncoder().encode(text), version: 0, ecc: "", corners: code.cornerPoints ?? [] };
        }
        return null;
      } catch {
        // Fall through to our decoder.
      }
    }
    const scale = Math.min(1, READ_PX / Math.max(w, h));
    const cw = Math.round(w * scale);
    const ch = Math.round(h * scale);
    this.#canvas ??= document.createElement("canvas");
    const canvas = this.#canvas;
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(source, 0, 0, cw, ch);
    const found = decodeQr(ctx.getImageData(0, 0, cw, ch));
    if (found && scale !== 1) found.corners = found.corners.map(({ x, y }) => ({ x: x / scale, y: y / scale }));
    return found;
  }

  // The system's detector, where it reads QR codes (once).
  async #barcodeDetector() {
    if (this.#detector !== undefined) return this.#detector;
    this.#detector = null;
    const BD = globalThis.BarcodeDetector;
    if (BD?.getSupportedFormats) {
      try {
        if ((await BD.getSupportedFormats()).includes("qr_code")) this.#detector = new BD({ formats: ["qr_code"] });
      } catch {
        // none
      }
    }
    return this.#detector;
  }
}

define("ray-qr-scanner", RayQrScanner);
