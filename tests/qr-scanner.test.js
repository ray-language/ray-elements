// page: docs/components/all.html
//
// ray-qr-scanner in the real webview: the decoder against our own encoder
// (turned, scaled, mirrored, damaged, in shade), readFrame on a picture, and
// the element with a stand-in camera (a canvas's stream): it reads, fires
// ray-scan and turns the camera off; denied and missing cameras.

const T = window.__rayTest;
await customElements.whenDefined("ray-qr-scanner");
const { qrMatrix } = await import("../../src/components/qr/qr.js");
const { decodeQr } = await import("../../src/core/qr-decode.js");

async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}

// A code drawn on a canvas: `px` a module, turned `angle` degrees, mirrored,
// with a light-to-dark wash across it.
function draw(text, { ecc = "M", px = 5, angle = 0, mirror = false, wash = false, size = 360, damage = 0 } = {}) {
  const m = qrMatrix(text, { ecc });
  for (let i = 0; i < damage; i++) {
    const x = 9 + (i % 6);
    const y = 9 + Math.floor(i / 6);
    if (x < m.size - 8 && y < m.size - 8) m.modules[y][x] = !m.modules[y][x];
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.rotate((angle * Math.PI) / 180);
  if (mirror) g.scale(-1, 1);
  g.translate((-m.size * px) / 2, (-m.size * px) / 2);
  g.fillStyle = "#111";
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.modules[y][x]) g.fillRect(x * px, y * px, px, px);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (wash) {
    const grad = g.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, "rgb(255 255 255 / 0.35)");
    grad.addColorStop(1, "rgb(0 0 0 / 0.45)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return { canvas, data: g.getImageData(0, 0, size, size), matrix: m };
}

T.test("qr decoder: reads what the encoder writes, every mode and level", async (T) => {
  const texts = [
    ["HELLO WORLD", "Q"],
    ["01234567890123456789", "L"],
    ["https://elements.raylang.dev/components/qr-scanner", "M"],
    ["Tarjeta de regalo: 50 % en corte ✂ — ñandú", "H"],
    ["GC-".repeat(60), "M"],
  ];
  for (const [text, ecc] of texts) {
    const { data, matrix } = draw(text, { ecc, px: 3, size: 520 });
    const found = decodeQr(data);
    T.eq(found?.text, text, `v${matrix.version} ${matrix.ecc}: ${text.slice(0, 24)}`);
    T.eq(found?.version, matrix.version, "its version");
    T.eq(found?.ecc, matrix.ecc, "and level");
  }
  const utf = decodeQr(draw("ñ✂").data);
  T.eq([...utf.bytes].join(), [...new TextEncoder().encode("ñ✂")].join(), "the bytes of a byte segment");
});

T.test("qr decoder: turned, mirrored, in shade, damaged; nothing where there is no code", async (T) => {
  const text = "https://giftcard.example/redeem/8F3K-22QX";
  for (const angle of [0, 17, 45, 90, 180, 263]) T.eq(decodeQr(draw(text, { angle }).data)?.text, text, `turned ${angle}°`);
  T.eq(decodeQr(draw(text, { mirror: true }).data)?.text, text, "mirrored");
  T.eq(decodeQr(draw(text, { wash: true }).data)?.text, text, "a wash of light and shade across it");
  T.eq(decodeQr(draw(text, { ecc: "H", damage: 30 }).data)?.text, text, "30 modules wrong: the error correction repairs them");
  const found = decodeQr(draw(text).data);
  T.eq(found.corners.length, 4, "its corners in the image");
  const blank = document.createElement("canvas").getContext("2d").createImageData(200, 200);
  T.eq(decodeQr(blank), null, "a blank picture");
  T.eq(decodeQr({ data: [], width: 0, height: 0 }), null, "no picture");
});

T.test("qr-scanner: readFrame reads a picture; ray-qr's PNG round trip", async (T) => {
  const box = await mount(`<ray-qr-scanner></ray-qr-scanner><ray-qr size="lg" value="GIFT-8F3K-22QX"></ray-qr>`);
  const [scanner, qr] = box.children;
  T.eq(scanner.getAttribute("role"), "region");
  T.eq(scanner.getAttribute("aria-label"), "QR code scanner");
  T.eq(scanner.scanning, false, "off until active");
  // finding #571: a <video> cloned from a template plays but is never painted on iOS.
  T.ok(!customElements.get("ray-qr-scanner").template.includes("<video"), "the video is not in the template");
  const video = scanner.video;
  T.eq(scanner.shadowRoot.firstElementChild, video, "it is made in the constructor, under the guide");
  T.eq(video.getAttribute("part"), "video");
  T.ok(video.muted && video.playsInline && video.autoplay, "muted, inline and autoplay as properties (what iOS checks)");
  // finding #572: the flashlight's SVG filled its 44px button.
  const torch = scanner.shadowRoot.querySelector(".torch");
  torch.hidden = false;
  const icon = torch.querySelector("svg").getBoundingClientRect();
  const button = torch.getBoundingClientRect();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  T.eq(Math.round(icon.width), Math.round(1.25 * rem), `the flashlight icon is 1.25rem (${icon.width}px in a ${button.width}px button)`);
  T.ok(Math.abs(icon.left + icon.width / 2 - (button.left + button.width / 2)) <= 1, "centered");
  torch.hidden = true;
  const img = await createImageBitmap(await qr.toPNG());
  T.eq((await scanner.readFrame(img))?.text, "GIFT-8F3K-22QX", "a picture of the code");
  T.eq((await scanner.readFrame(draw("ImageData too").data))?.text, "ImageData too", "ImageData");
  box.remove();
});

// The camera: a canvas's stream instead of getUserMedia. On the prototype:
// an expando on navigator.mediaDevices can be lost, since WebKit may drop
// that wrapper and make a new one when nothing holds it.
async function withCamera(impl, fn) {
  const proto = globalThis.MediaDevices?.prototype;
  const had = Boolean(navigator.mediaDevices && proto);
  const original = proto?.getUserMedia;
  if (had) proto.getUserMedia = impl;
  else Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: impl }, configurable: true });
  try {
    await fn();
  } finally {
    if (had) proto.getUserMedia = original;
    else delete navigator.mediaDevices;
  }
}

T.test("qr-scanner: active reads the camera, fires ray-scan and turns it off", async (T) => {
  const { canvas } = draw("TICKET-0042", { px: 6, size: 400 });
  const tracks = [];
  let asked = null;
  await withCamera(async (constraints) => {
    asked = constraints;
    const stream = canvas.captureStream(10);
    tracks.push(...stream.getTracks());
    // A canvas stream paints only on change: keep it moving.
    const g = canvas.getContext("2d");
    const tick = setInterval(() => { g.fillStyle = "rgb(255 255 255 / 0.01)"; g.fillRect(0, 0, 1, 1); }, 50);
    stream.getTracks()[0].addEventListener("ended", () => clearInterval(tick));
    setTimeout(() => clearInterval(tick), 8000);
    return stream;
  }, async () => {
    const box = await mount(`<ray-qr-scanner label="Scan the ticket"></ray-qr-scanner>`);
    const scanner = box.firstElementChild;
    T.eq(scanner.getAttribute("aria-label"), "Scan the ticket");
    const read = new Promise((resolve, reject) => {
      scanner.addEventListener("ray-scan", (e) => resolve(e.detail), { once: true });
      setTimeout(() => reject(new Error("no ray-scan in 6 s")), 6000);
    });
    scanner.active = true;
    await T.settle();
    T.eq(asked?.video?.facingMode?.ideal, "environment", "the back camera");
    const detail = await read;
    T.eq(detail.text, "TICKET-0042", "the code's text");
    await T.settle();
    T.eq(scanner.active, false, "one read: inactive");
    T.eq(scanner.scanning, false, "the camera off");
    T.ok(tracks.length && tracks.every((t) => t.readyState === "ended"), "its tracks stopped");
    T.eq(scanner.video.srcObject, null);
    box.remove();
  });
});

T.test("qr-scanner: a denied or missing camera says so and fires ray-error", async (T) => {
  await withCamera(() => Promise.reject(new DOMException("no", "NotAllowedError")), async () => {
    const box = await mount(`<ray-qr-scanner></ray-qr-scanner>`);
    const scanner = box.firstElementChild;
    const err = new Promise((r) => scanner.addEventListener("ray-error", (e) => r(e.detail), { once: true }));
    scanner.active = true;
    const detail = await err;
    T.eq(detail.reason, "denied");
    T.eq(scanner.getAttribute("data-state"), "denied");
    T.ok(scanner.shadowRoot.querySelector(".status").textContent.includes("not allowed"), "the box says it");
    T.eq(scanner.scanning, false);
    box.remove();
  });
  await withCamera(() => Promise.reject(new DOMException("none", "NotFoundError")), async () => {
    const box = await mount(`<ray-qr-scanner active></ray-qr-scanner>`);
    const scanner = box.firstElementChild;
    for (let i = 0; i < 20 && !scanner.hasAttribute("data-state"); i++) await new Promise((r) => setTimeout(r, 10));
    await new Promise((r) => setTimeout(r, 30));
    T.eq(scanner.getAttribute("data-state"), "unavailable", "no camera");
    box.remove();
  });
});

// A canvas's stream showing `text`'s code, as the camera.
function fakeCamera(text, tracks) {
  return async () => {
    const { canvas } = draw(text, { px: 6, size: 400 });
    const stream = canvas.captureStream(10);
    tracks?.push(...stream.getTracks());
    const g = canvas.getContext("2d");
    const tick = setInterval(() => { g.fillStyle = "rgb(255 255 255 / 0.01)"; g.fillRect(0, 0, 1, 1); }, 50);
    stream.getTracks()[0].addEventListener("ended", () => clearInterval(tick));
    setTimeout(() => clearInterval(tick), 10000);
    return stream;
  };
}
const scanned = (el, phase = "") => new Promise((resolve, reject) => {
  el.addEventListener("ray-scan", (e) => resolve(e), { once: true });
  setTimeout(() => reject(new Error(`no ray-scan in 6 s ${phase} (state ${el.getAttribute("data-state")}, active ${el.active}, scanning ${el.scanning})`)), 6000);
});
const until = async (cond, ms = 3000) => {
  for (const end = Date.now() + ms; !cond() && Date.now() < end; ) await new Promise((r) => setTimeout(r, 20));
  return cond();
};

T.test("qr-scanner: reject() turns the guide red and keeps scanning (finding #572)", async (T) => {
  await withCamera(fakeCamera("CARD-UNKNOWN"), async () => {
    const box = await mount(`<ray-qr-scanner continuous></ray-qr-scanner>`);
    const scanner = box.firstElementChild;
    const color = () => getComputedStyle(scanner.shadowRoot.querySelector(".guide")).color;
    // Continuous: rejected in the listener.
    scanner.addEventListener("ray-scan", (e) => e.target.reject(), { once: true });
    let read = scanned(scanner);
    scanner.active = true;
    await read;
    T.eq(scanner.getAttribute("data-state"), "rejected", "red, not green");
    T.ok(color() !== getComputedStyle(scanner.shadowRoot.querySelector(".torch")).color, `the guide's red (${color()})`);
    T.ok(scanner.scanning, "the camera stays on");
    T.ok(await until(() => scanner.getAttribute("data-state") === "scanning"), "then back to scanning");
    scanner.active = false;
    await T.settle();
    // A single read, rejected in the listener: the camera stays on for another.
    scanner.continuous = false;
    scanner.addEventListener("ray-scan", (e) => e.target.reject(), { once: true });
    read = scanned(scanner, "single, rejected");
    scanner.active = true;
    await read;
    await T.settle();
    T.eq(scanner.active, true, "a single read rejected in the listener: still active");
    T.ok(scanner.scanning, "and scanning");
    scanner.active = false;
    await T.settle();
    // A single read accepted: green and off; rejected later: back on, red.
    read = scanned(scanner, "single, accepted");
    scanner.active = true;
    await read;
    await T.settle();
    T.eq(scanner.getAttribute("data-state") ?? "", "", "accepted: the camera went off");
    T.eq(scanner.active, false);
    scanner.reject();
    T.eq(scanner.active, true, "rejected after the check: the camera comes back");
    T.ok(await until(() => scanner.getAttribute("data-state") === "rejected"), "red once it shows");
    T.ok(await until(() => scanner.getAttribute("data-state") === "scanning"), "then scanning for another");
    let again = 0;
    const count = () => again++;
    scanner.addEventListener("ray-scan", count);
    await new Promise((r) => setTimeout(r, 900));
    scanner.removeEventListener("ray-scan", count);
    T.eq(again, 0, "the rejected card, still in sight, is not reported again");
    T.ok(scanner.active && scanner.scanning, "and the camera waits for another");
    // Rejected right after the read (a step later than the listener): still back on.
    scanner.active = false;
    await T.settle();
    read = scanned(scanner, "single, rejected a step later");
    scanner.active = true;
    (await read).target.reject();
    await T.settle();
    T.eq(scanner.active, true, "rejected a step after the read: active again");
    T.ok(await until(() => scanner.scanning), "and scanning");
    scanner.active = false;
    box.remove();
  });
});

T.test("qr-scanner: an accepted read marks the guide green", async (T) => {
  await withCamera(fakeCamera("CARD-OK"), async () => {
    const box = await mount(`<ray-qr-scanner continuous></ray-qr-scanner>`);
    const scanner = box.firstElementChild;
    const read = scanned(scanner);
    scanner.active = true;
    await read;
    T.eq(scanner.getAttribute("data-state"), "read", "green");
    scanner.active = false;
    box.remove();
  });
});
