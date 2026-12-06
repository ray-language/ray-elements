// <ray-qr value="https://…">: a QR code, drawn as one SVG path (sharp at any
// size, in print too). The encoder is ours (below, with core/qrcode.js), so
// only an app that imports ray-qr carries it.
//
// Dark on light, whatever the theme: scanners need it. A logo in the slot
// sits at the middle, and the error correction goes up to H so the code still
// reads with those modules covered.
//
//   <ray-qr value="otpauth://totp/app:ana?secret=…" label="Scan it with your authenticator app"></ray-qr>
//   const blob = await document.querySelector("ray-qr").toPNG();   // to save or share

import { RayElement, css, define, defineStrings } from "../../core/core.js";
import { COLORS } from "../../core/styles.js";
import { LEVELS, ALNUM, MODES, BLOCKS, ECC_PER_BLOCK, rawModules, dataCodewords, mul, Grid } from "../../core/qrcode.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "qr.label": "QR code",
};
defineStrings(STRINGS);

const SIZES = { xs: "4rem", sm: "6rem", md: "8rem", lg: "12rem", xl: "16rem" };
const LOGO = 0.22; // the logo's side, a fraction of the code (with H, well within what it recovers)

const styles = css`
  :host {
    display: inline-block;
    position: relative;
    width: var(--_size, 8rem);
    aspect-ratio: 1;
    vertical-align: middle;
    --_fg: var(--ray-qr-color, #000);
    --_bg: var(--ray-qr-background, #fff);
  }
  :host([hidden]) { display: none; }
  :host([data-empty]) svg { visibility: hidden; }
  svg { display: block; width: 100%; height: 100%; border-radius: var(--ray-qr-radius, var(--ray-radius-sm)); }
  .bg { fill: var(--_bg); }
  .modules { fill: var(--_fg); }
  .logo {
    position: absolute;
    inset: 50% auto auto 50%; /* physical */
    display: grid;
    place-items: center;
    width: calc(var(--_code) * ${LOGO});
    aspect-ratio: 1;
    box-sizing: border-box;
    padding: calc(var(--_code) * 0.02);
    transform: translate(-50%, -50%);
    background: var(--_bg);
    border-radius: var(--ray-radius-sm);
  }
  .logo[hidden] { display: none; }
  ::slotted(*) { display: block; max-width: 100%; max-height: 100%; }
`;

export class RayQr extends RayElement {
  static properties = {
    value: { type: String },
    ecc: { type: String, reflect: true, default: "M" },
    size: { type: String, reflect: true, default: "md" },
    quietZone: { type: Number, attribute: "quiet-zone", default: 4 },
    color: { type: String },
    background: { type: String },
    label: { type: String, string: "qr.label" },
  };
  static styles = [styles];
  static template = `<svg part="code" role="img" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect class="bg" part="background" width="100%" height="100%"></rect><path class="modules" part="modules"></path></svg><div class="logo" part="logo" hidden><slot></slot></div>`;

  #matrix = null;
  #key = "";

  constructor() {
    super();
    this.$("slot").addEventListener("slotchange", () => this.requestUpdate());
  }

  /** The code drawn: version, ecc (the level used), mask, size and modules[y][x]; null when there is none. */
  get matrix() {
    return this.#matrix;
  }

  #hasLogo() {
    return this.$("slot").assignedElements().length > 0;
  }

  update() {
    const size = this.size ?? "md";
    this.style.setProperty("--_size", SIZES[size] ?? size);
    if (this.color) this.style.setProperty("--ray-qr-color", COLORS.includes(this.color) ? `var(--ray-${this.color}-filled)` : this.color);
    else this.style.removeProperty("--ray-qr-color");
    if (this.background) this.style.setProperty("--ray-qr-background", this.background);
    else this.style.removeProperty("--ray-qr-background");

    const logo = this.#hasLogo();
    const ecc = logo ? "H" : (this.ecc ?? "M");
    const quiet = Math.max(0, Math.round(this.quietZone ?? 4));
    const text = this.value ?? "";
    const key = `${ecc}\u0000${quiet}\u0000${text}`;
    if (key !== this.#key) {
      this.#key = key;
      this.#matrix = null;
      if (text) {
        try {
          this.#matrix = qrMatrix(text, { ecc });
        } catch (error) {
          this.emit("ray-error", { error });
        }
      }
      this.#draw(quiet);
    }
    const svg = this.$("svg");
    svg.setAttribute("aria-label", this.getAttribute("aria-label") ?? this.label);
    const box = this.$(".logo");
    box.hidden = !logo || !this.#matrix;
    if (this.#matrix) {
      // The code's own width (without the quiet zone), so the logo scales with it.
      const n = this.#matrix.size;
      this.style.setProperty("--_code", `calc(100% * ${n / (n + 2 * quiet)})`);
    }
  }

  #draw(quiet) {
    const svg = this.$("svg");
    const m = this.#matrix;
    const n = m ? m.size + 2 * quiet : 1;
    svg.setAttribute("viewBox", `0 0 ${n} ${n}`);
    this.$(".modules").setAttribute("d", m ? path(m.modules, quiet) : "");
    this.toggleAttribute("data-empty", !m);
  }

  /**
   * The code as a standalone SVG document, its colors resolved (a logo
   * slotted as an <img> included).
   * @param {{ size?: number }} [options] the side in px (default: as drawn)
   */
  toSVG({ size } = {}) {
    const m = this.#matrix;
    if (!m) return "";
    const quiet = Math.max(0, Math.round(this.quietZone ?? 4));
    const n = m.size + 2 * quiet;
    const side = size ?? Math.round(this.getBoundingClientRect().width || n * 4);
    const { fg, bg } = this.#colors();
    let logo = "";
    const img = this.#logoImage();
    if (img) {
      const w = m.size * LOGO;
      const at = (n - w) / 2;
      const pad = m.size * 0.02;
      logo = `<rect x="${at}" y="${at}" width="${w}" height="${w}" fill="${bg}"/><image href="${escape(img.currentSrc || img.src)}" x="${at + pad}" y="${at + pad}" width="${w - 2 * pad}" height="${w - 2 * pad}" preserveAspectRatio="xMidYMid meet"/>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${side}" height="${side}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${bg}"/><path d="${path(m.modules, quiet)}" fill="${fg}"/>${logo}</svg>`;
  }

  /**
   * The code as a PNG (a slotted <img> logo included; one from another
   * origin without CORS cannot be drawn, and the promise rejects).
   * @param {{ size?: number }} [options] the side in px (default: 8 px a module)
   * @returns {Promise<Blob>}
   */
  async toPNG({ size } = {}) {
    const m = this.#matrix;
    if (!m) throw new Error("ray-qr: nothing to draw");
    const quiet = Math.max(0, Math.round(this.quietZone ?? 4));
    const n = m.size + 2 * quiet;
    const scale = Math.max(1, Math.floor((size ?? n * 8) / n));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = n * scale;
    const ctx = canvas.getContext("2d");
    const { fg, bg } = this.#colors();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg;
    m.modules.forEach((row, y) => row.forEach((dark, x) => dark && ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale)));
    const img = this.#logoImage();
    if (img) {
      if (!img.complete) await img.decode().catch(() => {});
      const w = m.size * LOGO * scale;
      const at = (canvas.width - w) / 2;
      const pad = m.size * 0.02 * scale;
      ctx.fillStyle = bg;
      ctx.fillRect(at, at, w, w);
      const inner = w - 2 * pad;
      const ratio = Math.min(inner / (img.naturalWidth || inner), inner / (img.naturalHeight || inner));
      const iw = (img.naturalWidth || inner) * ratio;
      const ih = (img.naturalHeight || inner) * ratio;
      ctx.drawImage(img, at + pad + (inner - iw) / 2, at + pad + (inner - ih) / 2, iw, ih);
    }
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("ray-qr: the PNG could not be made"))), "image/png");
      } catch (error) {
        reject(error);
      }
    });
  }

  #logoImage() {
    const el = this.$("slot").assignedElements()[0];
    if (!el) return null;
    return el instanceof HTMLImageElement ? el : el.querySelector?.("img") ?? null;
  }

  #colors() {
    return { fg: getComputedStyle(this.$(".modules")).fill || "#000", bg: getComputedStyle(this.$(".bg")).fill || "#fff" };
  }
}

/** One subpath per run of dark modules in a row. */
function path(modules, quiet) {
  let d = "";
  modules.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      let end = x;
      while (end + 1 < row.length && row[end + 1]) end++;
      d += `M${x + quiet} ${y + quiet}h${end - x + 1}v1h${x - end - 1}z`;
      x = end;
    }
  });
  return d;
}

function escape(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// ---------------------------------------------------------------------------
// The encoder (ISO/IEC 18004): text in, a square of modules out. Versions
// 1-40, error correction L/M/Q/H, the numeric, alphanumeric and byte modes
// (UTF-8, as phones read it), the mask with the lowest penalty. The smallest
// version that fits is chosen, and the error correction raised while the text
// still fits in it. Checked module for module against python-qrcode.
//
//   import { qrMatrix } from "@raylang/elements/qr";
//   const { size, modules } = qrMatrix("https://elements.raylang.dev", { ecc: "M" });

/** The text as one segment, in the most compact mode it allows. */
function segment(text) {
  if (/^[0-9]*$/.test(text)) {
    const bits = [];
    for (let i = 0; i < text.length; i += 3) {
      const chunk = text.slice(i, i + 3);
      bits.push([Number(chunk), chunk.length * 3 + 1]);
    }
    return { mode: MODES.numeric, count: text.length, bits };
  }
  if ([...text].every((c) => ALNUM.includes(c))) {
    const bits = [];
    for (let i = 0; i < text.length; i += 2) {
      bits.push(i + 1 < text.length ? [ALNUM.indexOf(text[i]) * 45 + ALNUM.indexOf(text[i + 1]), 11] : [ALNUM.indexOf(text[i]), 6]);
    }
    return { mode: MODES.alphanumeric, count: text.length, bits };
  }
  const bytes = new TextEncoder().encode(text);
  return { mode: MODES.byte, count: bytes.length, bits: [...bytes].map((b) => [b, 8]) };
}

function segmentBits(seg, ver) {
  const countBits = seg.mode.count[ver < 10 ? 0 : ver < 27 ? 1 : 2];
  if (seg.count >= 1 << countBits) return Infinity;
  return 4 + countBits + seg.bits.reduce((n, [, len]) => n + len, 0);
}

function divisor(degree) {
  const r = new Uint8Array(degree);
  r[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      r[j] = mul(r[j], root);
      if (j + 1 < degree) r[j] ^= r[j + 1];
    }
    root = mul(root, 0x02);
  }
  return r;
}

function remainder(data, div) {
  const r = new Uint8Array(div.length);
  for (const b of data) {
    const factor = b ^ r[0];
    r.copyWithin(0, 1);
    r[r.length - 1] = 0;
    for (let i = 0; i < r.length; i++) r[i] ^= mul(div[i], factor);
  }
  return r;
}

/** The data codewords split in blocks, each with its error correction, interleaved. */
function withErrorCorrection(data, ver, ecl) {
  const blocks = BLOCKS[ecl][ver];
  const eccLen = ECC_PER_BLOCK[ecl][ver];
  const raw = Math.floor(rawModules(ver) / 8);
  const short = blocks - (raw % blocks);
  const shortLen = Math.floor(raw / blocks);
  const div = divisor(eccLen);
  const all = [];
  for (let i = 0, k = 0; i < blocks; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < short ? 0 : 1));
    k += dat.length;
    const block = [...dat, ...remainder(dat, div)];
    // A short block gets a placeholder, so all have one length to interleave.
    if (i < short) block.splice(shortLen - eccLen, 0, -1);
    all.push(block);
  }
  const out = [];
  for (let i = 0; i < all[0].length; i++) {
    for (let j = 0; j < all.length; j++) if (all[j][i] !== -1) out.push(all[j][i]);
  }
  return out;
}

/**
 * The QR code of `text`: its version, error correction level, mask and
 * modules (modules[y][x], true is dark). Throws a RangeError when the text
 * does not fit in version 40 at that level.
 * @param {string} text
 * @param {{ ecc?: "L" | "M" | "Q" | "H", mask?: number }} [options]
 */
export function qrMatrix(text, { ecc = "M", mask } = {}) {
  let ecl = LEVELS[String(ecc).toUpperCase()] ?? LEVELS.M;
  const seg = segment(String(text ?? ""));
  let ver = 1;
  let used = Infinity;
  for (; ver <= 40; ver++) {
    used = segmentBits(seg, ver);
    if (used <= dataCodewords(ver, ecl) * 8) break;
  }
  if (ver > 40) throw new RangeError(`qrMatrix: the text does not fit in a QR code at level ${ecc}`);
  // A stronger level while the text still fits in this version.
  while (ecl < 3 && used <= dataCodewords(ver, ecl + 1) * 8) ecl++;

  const bits = [];
  const put = (value, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(seg.mode.bits, 4);
  put(seg.count, seg.mode.count[ver < 10 ? 0 : ver < 27 ? 1 : 2]);
  for (const [value, len] of seg.bits) put(value, len);
  const capacity = dataCodewords(ver, ecl) * 8;
  put(0, Math.min(4, capacity - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((b, bit) => (b << 1) | bit, 0));

  const grid = new Grid(ver);
  grid.functionPatterns(ver, ecl);
  grid.codewords(withErrorCorrection(data, ver, ecl));
  let chosen = Number.isInteger(mask) && mask >= 0 && mask < 8 ? mask : -1;
  if (chosen < 0) {
    let best = Infinity;
    for (let m = 0; m < 8; m++) {
      grid.mask(m);
      grid.format(ecl, m);
      const p = grid.penalty();
      if (p < best) {
        best = p;
        chosen = m;
      }
      grid.mask(m); // undone: a mask is its own inverse
    }
  }
  grid.mask(chosen);
  grid.format(ecl, chosen);
  return { version: ver, ecc: "LMQH"[ecl], mask: chosen, size: grid.size, modules: grid.modules };
}

define("ray-qr", RayQr);
