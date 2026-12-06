// The QR code decoder (ISO/IEC 18004), for ray-qr-scanner and for any image:
// pixels in, the text out. No dependencies, the counterpart of the encoder in
// components/qr/qr.js (they share core/qrcode.js).
//
//   import { decodeQr } from "@raylang/elements/qr-scanner";
//   const ctx = canvas.getContext("2d");
//   const found = decodeQr(ctx.getImageData(0, 0, canvas.width, canvas.height));
//   if (found) console.log(found.text);
//
// The steps: luminance, an adaptive threshold (light and shade across a
// photo), the three finder patterns (their 1:1:3:1:1 runs, checked across),
// the bottom-right alignment pattern, a perspective transform from the code's
// grid to the image, the format and version information (the nearest valid
// codes), unmasking, Reed-Solomon correction per block, and the segments:
// numeric, alphanumeric, byte (UTF-8, or what an ECI names), kanji.

import { FORMAT, BLOCKS, ECC_PER_BLOCK, ALNUM, rawModules, MASKS, Grid } from "./qrcode.js";

/**
 * The QR code in an image, or null when none reads.
 * @param {{ data: Uint8ClampedArray | number[], width: number, height: number }} image RGBA pixels (an ImageData)
 * @returns {{ text: string, bytes: Uint8Array, version: number, ecc: "L" | "M" | "Q" | "H", corners: { x: number, y: number }[] } | null}
 */
export function decodeQr(image) {
  const { width, height } = image;
  if (!width || !height || !image.data || image.data.length < width * height * 4) return null;
  const bits = binarize(luminance(image), width, height);
  // Then without the specks of a grainy picture, which break the runs.
  for (const b of [bits, () => despeckle(bits, width, height)]) {
    const grid = typeof b === "function" ? b() : b;
    for (const [tl, tr, bl] of triples(findFinders(grid, width, height))) {
      const found = readAt(grid, width, height, tl, tr, bl);
      if (found) return found;
    }
  }
  return null;
}

// Each pixel as most of its 3×3 neighborhood: a lone speck goes, a module
// of 3px stays.
function despeckle(bits, w, h) {
  const out = new Uint8Array(bits.length);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const n = bits[i - w - 1] + bits[i - w] + bits[i - w + 1] + bits[i - 1] + bits[i] + bits[i + 1] + bits[i + w - 1] + bits[i + w] + bits[i + w + 1];
      out[i] = n >= 5 ? 1 : 0;
    }
  }
  return out;
}

// --- pixels -----------------------------------------------------------------

function luminance({ data, width, height }) {
  const n = width * height;
  const lum = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    // Transparent counts as light (a code drawn on nothing).
    const a = data[j + 3] / 255;
    lum[i] = Math.round(((data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8) * a + 255 * (1 - a));
  }
  return lum;
}

// Dark (1) where a pixel is darker than its neighborhood: the mean of a
// window about an eighth of the image, so a shadow across the code or a
// bright corner does not swallow modules. A flat area (little contrast in
// the window) goes by a global middle instead.
function binarize(lum, w, h) {
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += lum[y * w + x];
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row;
    }
  }
  let min = 255;
  let max = 0;
  for (let i = 0; i < lum.length; i++) {
    if (lum[i] < min) min = lum[i];
    if (lum[i] > max) max = lum[i];
  }
  const middle = (min + max) / 2;
  const r = Math.max(7, Math.floor(Math.min(w, h) / 16));
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(w, x + r + 1);
      const area = (y1 - y0) * (x1 - x0);
      const s = sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0];
      const mean = s / area;
      const v = lum[y * w + x];
      out[y * w + x] = max - min < 24 ? 0 : Math.abs(mean - middle) > (max - min) * 0.3 && Math.abs(v - mean) < 12 ? (v < middle ? 1 : 0) : v < mean - 2 ? 1 : 0;
    }
  }
  return out;
}

// --- finder patterns --------------------------------------------------------

// Runs dark-light-DARK-light-dark in about 1:1:3:1:1.
function isFinder(c) {
  const total = c[0] + c[1] + c[2] + c[3] + c[4];
  if (total < 7) return false;
  const m = total / 7;
  const v = m / 1.5;
  return Math.abs(m - c[0]) < v && Math.abs(m - c[1]) < v && Math.abs(3 * m - c[2]) < 3 * v && Math.abs(m - c[3]) < v && Math.abs(m - c[4]) < v;
}

// The runs through (x, y) along (dx, dy): the center's dark run and two
// on each side, or null when they are not a finder's.
function crossRuns(bits, w, h, x, y, dx, dy, limit) {
  const at = (i) => {
    const px = Math.round(x + dx * i);
    const py = Math.round(y + dy * i);
    return px >= 0 && py >= 0 && px < w && py < h ? bits[py * w + px] : -1;
  };
  if (at(0) !== 1) return null;
  const c = [0, 0, 0, 0, 0];
  let i = 0;
  while (at(i) === 1) { c[2]++; i--; }
  const back = i;
  while (at(i) === 0 && c[1] <= limit) { c[1]++; i--; }
  while (at(i) === 1 && c[0] <= limit) { c[0]++; i--; }
  i = 1;
  while (at(i) === 1) { c[2]++; i++; }
  const fore = i;
  while (at(i) === 0 && c[3] <= limit) { c[3]++; i++; }
  while (at(i) === 1 && c[4] <= limit) { c[4]++; i++; }
  if (!isFinder(c)) return null;
  // The middle of the center run, as an offset along the line.
  return { runs: c, center: (back + fore) / 2, size: c.reduce((a, b) => a + b, 0) };
}

function findFinders(bits, w, h) {
  const found = [];
  const add = (x, y, size) => {
    for (const f of found) {
      if (Math.hypot(f.x - x, f.y - y) < f.size / 7 * 2 && Math.abs(f.size - size) < f.size / 2) {
        f.x = (f.x * f.count + x) / (f.count + 1);
        f.y = (f.y * f.count + y) / (f.count + 1);
        f.size = (f.size * f.count + size) / (f.count + 1);
        f.count++;
        return;
      }
    }
    found.push({ x, y, size, count: 1 });
  };
  const check = (c, end, y) => {
    if (!isFinder(c)) return;
    const total = c[0] + c[1] + c[2] + c[3] + c[4];
    const cx = end - c[4] - c[3] - c[2] / 2;
    const limit = c[2] * 2;
    const v = crossRuns(bits, w, h, cx, y, 0, 1, limit);
    if (!v || Math.abs(v.size - total) * 5 >= total * 2.5) return;
    const cy = y + v.center;
    const hz = crossRuns(bits, w, h, cx, cy, 1, 0, limit);
    if (!hz) return;
    const fx = cx + hz.center;
    // And along a diagonal: a finder is square, a pattern in the data rarely.
    if (crossRuns(bits, w, h, fx, cy, 1, 1, limit)) add(fx, cy, (hz.size + v.size) / 2);
  };
  const step = Math.max(1, Math.floor(Math.min(w, h) / 400));
  for (let y = 0; y < h; y += step) {
    // Runs dark (0, 2, 4) and light (1, 3); state is the run being counted.
    const c = [0, 0, 0, 0, 0];
    let state = 0;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (bits[row + x] === 1) {
        if (state & 1) state++;
        c[state]++;
      } else if (state & 1) {
        c[state]++;
      } else if (state === 4) {
        // Five runs: test them, then keep the last two as a new start.
        check(c, x, y);
        c[0] = c[2];
        c[1] = c[3];
        c[2] = c[4];
        c[3] = 1;
        c[4] = 0;
        state = 3;
      } else {
        state++;
        c[state]++;
      }
    }
    if (state === 4) check(c, w, y);
  }
  return found.filter((f) => f.count >= 2 || found.length <= 3).sort((a, b) => b.count - a.count).slice(0, 8);
}

// The likeliest sets of three, as top-left, top-right, bottom-left: two
// equal sides at a right angle, modules of one size.
function triples(found) {
  const out = [];
  for (let i = 0; i < found.length; i++) {
    for (let j = i + 1; j < found.length; j++) {
      for (let k = j + 1; k < found.length; k++) {
        const p = [found[i], found[j], found[k]];
        const sizes = p.map((f) => f.size);
        if (Math.max(...sizes) > Math.min(...sizes) * 1.6) continue;
        const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const sides = [[d(p[1], p[2]), 0], [d(p[0], p[2]), 1], [d(p[0], p[1]), 2]].sort((a, b) => a[0] - b[0]);
        const [[a], [b], [c, corner]] = sides;
        // The corner is opposite the longest side.
        const tl = p[corner];
        let [tr, bl] = p.filter((_, n) => n !== corner);
        if ((tr.x - tl.x) * (bl.y - tl.y) - (tr.y - tl.y) * (bl.x - tl.x) < 0) [tr, bl] = [bl, tr];
        const error = Math.abs(a - b) / b + Math.abs(c * c - (a * a + b * b)) / (c * c);
        if (error > 0.5 || a < tl.size) continue;
        out.push({ error, set: [tl, tr, bl] });
      }
    }
  }
  return out.sort((x, y) => x.error - y.error).slice(0, 4).map((t) => t.set);
}

// --- the grid ---------------------------------------------------------------

function readAt(bits, w, h, tl, tr, bl) {
  // The module, measured across each finder along the code's own axes (a
  // row through a turned finder is longer than the finder).
  const axes = [[tr.x - tl.x, tr.y - tl.y], [bl.x - tl.x, bl.y - tl.y]].map(([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)]);
  const sizes = [];
  for (const f of [tl, tr, bl]) {
    for (const [dx, dy] of axes) {
      const r = crossRuns(bits, w, h, f.x, f.y, dx, dy, f.size);
      if (r) sizes.push(r.size);
    }
  }
  const module = (sizes.length ? sizes.reduce((a, b) => a + b, 0) / sizes.length : (tl.size + tr.size + bl.size) / 3) / 7;
  const across = (Math.hypot(tr.x - tl.x, tr.y - tl.y) + Math.hypot(bl.x - tl.x, bl.y - tl.y)) / 2 / module;
  let dim = Math.round(across) + 7;
  dim += [1, 0, -1, 2][dim & 3];
  // The estimate can be a version off: try it, then its neighbors.
  for (const size of [dim, dim + 4, dim - 4]) {
    if (size < 21 || size > 177) continue;
    const found = readGrid(bits, w, h, tl, tr, bl, size, module);
    if (found) return found;
  }
  return null;
}

function readGrid(bits, w, h, tl, tr, bl, dim, module, again = true) {
  const ver = (dim - 17) / 4;
  // Module centers: the finders' at 3.5 from their corners.
  const src = [[3.5, 3.5], [dim - 3.5, 3.5], [3.5, dim - 3.5]];
  const dst = [[tl.x, tl.y], [tr.x, tr.y], [bl.x, bl.y]];
  let fourth = null;
  if (ver >= 2) fourth = alignment(bits, w, h, tl, tr, bl, dim, module);
  if (fourth) {
    src.push([dim - 6.5, dim - 6.5]);
    dst.push([fourth.x, fourth.y]);
  } else {
    src.push([dim - 3.5, dim - 3.5]);
    dst.push([tr.x - tl.x + bl.x, tr.y - tl.y + bl.y]);
  }
  const map = homography(src, dst);
  if (!map) return null;
  const dot = (gx, gy) => {
    const [x, y] = map(gx, gy);
    const px = Math.round(x);
    const py = Math.round(y);
    return px >= 0 && py >= 0 && px < w && py < h ? bits[py * w + px] : 0;
  };
  // A module by the majority of its center and four points around it.
  const sample = (mx, my) => {
    const cx = mx + 0.5;
    const cy = my + 0.5;
    return dot(cx, cy) + dot(cx - 0.25, cy) + dot(cx + 0.25, cy) + dot(cx, cy - 0.25) + dot(cx, cy + 0.25) >= 3;
  };
  const grid = Array.from({ length: dim }, (_, y) => Array.from({ length: dim }, (_, x) => sample(x, y)));
  const corners = [map(0, 0), map(dim, 0), map(dim, dim), map(0, dim)].map(([x, y]) => ({ x, y }));
  // As seen, then mirrored (a code read from behind glass, or printed mirrored).
  for (const m of [grid, grid.map((_, y) => grid.map((row) => row[y]))]) {
    const found = readModules(m, dim);
    if (found?.redo) return again ? readGrid(bits, w, h, tl, tr, bl, found.redo, module, false) : null;
    if (found) return { ...found, corners };
  }
  return null;
}

// Where the bottom-right alignment pattern is: the 5×5 of dark ring, light
// ring, dark center that best matches near where the finders put it.
function alignment(bits, w, h, tl, tr, bl, dim, module) {
  const span = dim - 7;
  const ux = (tr.x - tl.x) / span;
  const uy = (tr.y - tl.y) / span;
  const vx = (bl.x - tl.x) / span;
  const vy = (bl.y - tl.y) / span;
  // From the top-left finder's center (module 3.5) to the alignment's (dim - 6.5).
  const k = dim - 10;
  const ex = tl.x + (ux + vx) * k;
  const ey = tl.y + (uy + vy) * k;
  // Perspective moves it from where the three finders put it: more on a bigger code.
  const radius = Math.ceil(module * Math.max(4, dim / 8));
  let best = null;
  let bestScore = 0;
  for (let y = Math.round(ey - radius); y <= ey + radius; y++) {
    for (let x = Math.round(ex - radius); x <= ex + radius; x++) {
      let score = 0;
      for (let j = -2; j <= 2; j++) {
        for (let i = -2; i <= 2; i++) {
          const px = Math.round(x + ux * i + vx * j);
          const py = Math.round(y + uy * i + vy * j);
          const dark = px >= 0 && py >= 0 && px < w && py < h && bits[py * w + px] === 1;
          if (dark === (Math.max(Math.abs(i), Math.abs(j)) !== 1)) score++;
        }
      }
      if (score > bestScore || (score === bestScore && best && Math.hypot(x - ex, y - ey) < Math.hypot(best.x - ex, best.y - ey))) {
        bestScore = score;
        best = { x, y };
      }
    }
  }
  return bestScore >= 23 ? best : null;
}

// The projective map through four point pairs (three and a parallelogram's
// fourth make it affine), as a function (x, y) -> [x, y].
function homography(src, dst) {
  const a = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const p = solve(a, b);
  if (!p) return null;
  return (x, y) => {
    const z = p[6] * x + p[7] * y + 1;
    return [(p[0] * x + p[1] * y + p[2]) / z, (p[3] * x + p[4] * y + p[5]) / z];
  };
}

// Gaussian elimination with partial pivoting; null when singular.
function solve(a, b) {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) < 1e-12) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

// --- format, version, codewords -------------------------------------------

const FORMATS = [];
for (let ecl = 0; ecl < 4; ecl++) {
  for (let mask = 0; mask < 8; mask++) {
    const data = (FORMAT[ecl] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    FORMATS.push({ bits: ((data << 10) | rem) ^ 0x5412, ecl, mask });
  }
}
const VERSIONS = [];
for (let ver = 7; ver <= 40; ver++) {
  let rem = ver;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  VERSIONS.push({ bits: (ver << 12) | rem, ver });
}

const ones = (x) => {
  let n = 0;
  for (; x; x &= x - 1) n++;
  return n;
};

/** The nearest valid code to `bits` (both copies), up to `max` wrong bits. */
function nearest(table, copies, max) {
  let best = null;
  let dist = max + 1;
  for (const entry of table) {
    for (const bits of copies) {
      const d = ones(entry.bits ^ bits);
      if (d < dist) {
        dist = d;
        best = entry;
      }
    }
  }
  return best;
}

function readModules(m, dim) {
  const s = dim;
  const at = (x, y) => (m[y][x] ? 1 : 0);
  // Format: the copy around the top-left finder, and the one split between the others.
  let a = 0;
  let b = 0;
  const fa = [];
  for (let i = 0; i <= 5; i++) fa.push([8, i]);
  fa.push([8, 7], [8, 8], [7, 8]);
  for (let i = 9; i < 15; i++) fa.push([14 - i, 8]);
  const fb = [];
  for (let i = 0; i < 8; i++) fb.push([s - 1 - i, 8]);
  for (let i = 8; i < 15; i++) fb.push([8, s - 15 + i]);
  fa.forEach(([x, y], i) => (a |= at(x, y) << i));
  fb.forEach(([x, y], i) => (b |= at(x, y) << i));
  const format = nearest(FORMATS, [a, b], 3);
  if (!format) return null;
  let ver = (dim - 17) / 4;
  if (ver >= 7) {
    let va = 0;
    let vb = 0;
    for (let i = 0; i < 18; i++) {
      const p = s - 11 + (i % 3);
      const q = Math.floor(i / 3);
      va |= at(p, q) << i;
      vb |= at(q, p) << i;
    }
    const version = nearest(VERSIONS, [va, vb], 3);
    if (!version) return null;
    // The finders' estimate was off: the version information knows.
    if (version.ver !== ver) return { redo: version.ver * 4 + 17 };
  }
  const { ecl, mask } = format;
  const grid = new Grid(ver);
  grid.functionPatterns(ver, ecl);
  // The codewords, in the zigzag the encoder writes them, unmasked.
  const total = Math.floor(rawModules(ver) / 8);
  const raw = new Uint8Array(total);
  const unmask = MASKS[mask];
  let i = 0;
  for (let right = s - 1; right >= 1 && i < total * 8; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < s; v++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? s - 1 - v : v;
        if (grid.fixed[y][x] || i >= total * 8) continue;
        if (at(x, y) ^ (unmask(x, y) ? 1 : 0)) raw[i >>> 3] |= 0x80 >>> (i & 7);
        i++;
      }
    }
  }
  const data = correct(raw, ver, ecl);
  if (!data) return null;
  const bytes = [];
  const text = segments(data, ver, bytes);
  if (text === null) return null;
  return { text, bytes: new Uint8Array(bytes), version: ver, ecc: "LMQH"[ecl] };
}

// --- Reed-Solomon -----------------------------------------------------------

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const gmul = (x, y) => (x && y ? EXP[LOG[x] + LOG[y]] : 0);
const gdiv = (x, y) => (x ? EXP[(LOG[x] + 255 - LOG[y]) % 255] : 0);

// The data codewords, de-interleaved from the blocks and corrected; null when
// a block has more errors than its error correction recovers.
function correct(raw, ver, ecl) {
  const blocks = BLOCKS[ecl][ver];
  const eccLen = ECC_PER_BLOCK[ecl][ver];
  const total = raw.length;
  const short = blocks - (total % blocks);
  const shortLen = Math.floor(total / blocks);
  const all = Array.from({ length: blocks }, (_, j) => new Uint8Array(shortLen + (j < short ? 0 : 1)));
  const fill = new Array(blocks).fill(0);
  let k = 0;
  for (let i = 0; i <= shortLen; i++) {
    for (let j = 0; j < blocks; j++) {
      if (j < short && i === shortLen - eccLen) continue; // a short block has no codeword here
      if (fill[j] >= all[j].length || k >= total) continue;
      all[j][fill[j]++] = raw[k++];
    }
  }
  const out = [];
  for (const block of all) {
    if (!fixBlock(block, eccLen)) return null;
    out.push(...block.subarray(0, block.length - eccLen));
  }
  return out;
}

// Corrects `block` (data then its error correction, the first codeword the
// highest power) in place. The generator's roots are α^0…α^(n-1).
function fixBlock(block, n) {
  const len = block.length;
  const syn = new Uint8Array(n);
  let clean = true;
  for (let i = 0; i < n; i++) {
    let v = 0;
    const x = EXP[i];
    for (let j = 0; j < len; j++) v = gmul(v, x) ^ block[j];
    syn[i] = v;
    if (v) clean = false;
  }
  if (clean) return true;
  // Berlekamp-Massey: the error locator Λ (lowest power first).
  let C = [1];
  let B = [1];
  let L = 0;
  let m = 1;
  let b = 1;
  for (let r = 0; r < n; r++) {
    let d = syn[r];
    for (let i = 1; i <= L; i++) d ^= gmul(C[i] ?? 0, syn[r - i]);
    if (d === 0) {
      m++;
      continue;
    }
    const coef = gdiv(d, b);
    const T = C.slice();
    const next = C.slice();
    for (let i = 0; i < B.length; i++) {
      while (next.length <= i + m) next.push(0);
      next[i + m] ^= gmul(coef, B[i]);
    }
    if (2 * L <= r) {
      L = r + 1 - L;
      B = T;
      b = d;
      m = 1;
    } else m++;
    C = next;
  }
  if (L * 2 > n) return false;
  const evalAt = (poly, x) => {
    let v = 0;
    for (let i = poly.length - 1; i >= 0; i--) v = gmul(v, x) ^ poly[i];
    return v;
  };
  // Ω = S·Λ mod x^n.
  const omega = new Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i && j < C.length; j++) omega[i] ^= gmul(C[j], syn[i - j]);
  // Λ' keeps the odd powers, each one down.
  const deriv = [];
  for (let i = 1; i < C.length; i++) deriv.push(i % 2 ? C[i] : 0);
  let found = 0;
  for (let pos = 0; pos < len; pos++) {
    const power = len - 1 - pos;
    const xInv = EXP[(255 - power) % 255];
    if (evalAt(C, xInv) !== 0) continue;
    const denom = evalAt(deriv, xInv);
    if (!denom) return false;
    // Forney, with the first root α^0: e = X·Ω(X⁻¹)/Λ'(X⁻¹).
    block[pos] ^= gmul(EXP[power], gdiv(evalAt(omega, xInv), denom));
    found++;
  }
  if (found !== L) return false;
  for (let i = 0; i < n; i++) {
    let v = 0;
    const x = EXP[i];
    for (let j = 0; j < len; j++) v = gmul(v, x) ^ block[j];
    if (v) return false;
  }
  return true;
}

// --- segments ---------------------------------------------------------------

// The text of the data codewords; the bytes of the byte segments go to
// `bytes`. null when the stream is malformed.
function segments(data, ver, bytes) {
  let pos = 0;
  const left = () => data.length * 8 - pos;
  const read = (n) => {
    let v = 0;
    for (let i = 0; i < n; i++, pos++) v = (v << 1) | ((data[pos >>> 3] >>> (7 - (pos & 7))) & 1);
    return v;
  };
  const tier = ver < 10 ? 0 : ver < 27 ? 1 : 2;
  let text = "";
  let charset = "";
  while (left() >= 4) {
    const mode = read(4);
    if (mode === 0) break;
    if (mode === 1) {
      let count = read([10, 12, 14][tier]);
      if (left() < Math.floor(count / 3) * 10 + [0, 4, 7][count % 3]) return null;
      for (; count >= 3; count -= 3) text += String(read(10)).padStart(3, "0");
      if (count === 2) text += String(read(7)).padStart(2, "0");
      else if (count === 1) text += String(read(4));
    } else if (mode === 2) {
      let count = read([9, 11, 13][tier]);
      if (left() < Math.floor(count / 2) * 11 + (count % 2) * 6) return null;
      for (; count >= 2; count -= 2) {
        const v = read(11);
        text += ALNUM[Math.floor(v / 45)] + ALNUM[v % 45];
      }
      if (count === 1) text += ALNUM[read(6)];
    } else if (mode === 4) {
      const count = read([8, 16, 16][tier]);
      if (left() < count * 8) return null;
      const chunk = new Uint8Array(count);
      for (let i = 0; i < count; i++) chunk[i] = read(8);
      bytes.push(...chunk);
      text += decodeBytes(chunk, charset);
    } else if (mode === 8) {
      let count = read([8, 10, 12][tier]);
      if (left() < count * 13) return null;
      const sjis = [];
      for (; count > 0; count--) {
        const v = read(13);
        let c = Math.floor(v / 0xc0) * 0x100 + (v % 0xc0);
        c += c < 0x1f00 ? 0x8140 : 0xc140;
        sjis.push(c >> 8, c & 0xff);
      }
      text += decodeBytes(new Uint8Array(sjis), "shift_jis");
    } else if (mode === 7) {
      // ECI: the character set of the byte segments after it.
      let id = read(8);
      if ((id & 0xc0) === 0x80) id = ((id & 0x3f) << 8) | read(8);
      else if ((id & 0xe0) === 0xc0) id = ((id & 0x1f) << 16) | read(16);
      charset = { 3: "iso-8859-1", 4: "iso-8859-2", 20: "shift_jis", 26: "utf-8", 29: "gb18030", 30: "euc-kr" }[id] ?? "";
    } else if (mode === 3) {
      read(16); // structured append: this code's place in a sequence
    } else if (mode === 5) {
      // FNC1 in first position: nothing to read
    } else if (mode === 9) {
      read(8); // FNC1 in second position: the application indicator
    } else return null;
  }
  return text;
}

// UTF-8, as phones write it; ISO-8859-1 (the standard's default) when the
// bytes are not UTF-8 and no ECI says otherwise.
function decodeBytes(chunk, charset) {
  if (charset) {
    try {
      return new TextDecoder(charset).decode(chunk);
    } catch {
      // an unknown label: fall through
    }
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(chunk);
  } catch {
    return new TextDecoder("iso-8859-1").decode(chunk);
  }
}
