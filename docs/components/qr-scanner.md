# QR scanner (also QR reader, Barcode scanner, Code scanner, Camera)

Reads a QR code with the camera (redeem a gift card, check a ticket, pair a device): the camera's picture with a guide, and the code's text in ray-scan. The counterpart of ray-qr. Its own decoder, no dependencies (about 8 KB gzip with the element, only where imported), or the system's BarcodeDetector where there is one; decodeQr() reads any image.

Import: `import "@raylang/elements/qr-scanner";` · Category: Inputs

## `<ray-qr-scanner>` (RayQrScanner, extends RayElement)

Uses the page's camera (getUserMedia): https or localhost in a browser; in a raylang app on iOS the webview's, with NSCameraUsageDescription in [app.plist] (the system asks once; raylang 1.27.125+ plays the picture inside the page). Android's raylang shell does not grant the camera yet: ray-error with reason "unavailable". The camera turns off when inactive, when the page is hidden and after a read (unless continuous). Show what the code holds as text too, and offer typing it: not everyone can scan.

Properties:

- `active`: boolean, reflects. The camera on and reading. The first time, the system asks for permission. Without continuous, it turns itself off after a read.
- `facing`: `environment` | `user`, default `environment`, reflects. The camera: environment (the back one, for codes) or user (the front one, shown mirrored).
- `continuous`: boolean, reflects. Keeps reading after a code (a ticket queue): the same text again only after 2.5 s away from it.
- `torch`: boolean, reflects. The flashlight, where the camera has one (its button shows then).
- `label`: string. Its accessible name (default "QR code scanner", translated): say what to scan.

Events:

- `ray-scan` (detail `{ text: string; bytes: Uint8Array; version: number; ecc: string; corners: { x: number; y: number }[] }`): A code was read: its text (and the bytes of its byte segments). The guide turns green, unless reject() says the app does not take it. preventDefault() keeps the camera on for another read.
- `ray-error` (detail `{ error: Error; reason: "denied" | "unavailable" }`): The camera could not start: denied (the person or the system said no) or unavailable (no camera, an insecure page, a shell that does not grant it). The scanner says so in its box; offer typing the code.

Slots:

- (default): Anything over the picture (a hint, a close button), positioned by you.

Parts (`::part()`):

- `video`: The <video> with the camera.
- `guide`: The square to aim at, its corners drawn; it turns green on a read, red on reject().
- `status`: The message while starting, or when the camera is not available (a live region).
- `torch`: The flashlight button.

Methods and properties:

- `readonly video: HTMLVideoElement`: The video showing the camera.
- `readonly scanning: boolean`: Whether the camera is on.
- `reject(): void`: The code just read is not one the app takes (an unknown card, a used ticket): the guide turns red instead of green, and the camera stays on, or comes back on after a single read, to scan another; that code is not reported again while it stays in sight (2.5 s out of sight resets it). Call it in the ray-scan listener or later, once the code is checked.
- `readFrame(source?: CanvasImageSource | ImageData): Promise<{ text: string; bytes: Uint8Array; version: number; ecc: string; corners: { x: number; y: number }[] } | null>`: Reads the code in the camera's current frame, or in an image, a canvas, a video or ImageData (a photo the person picked): its text, or null.

Exports (from `@raylang/elements/qr-scanner` and `@raylang/elements`):

- `function decodeQr(image: { data: Uint8ClampedArray | number[]; width: number; height: number }): { text: string; bytes: Uint8Array; version: number; ecc: "L" | "M" | "Q" | "H"; corners: { x: number; y: number }[] } | null`: The decoder alone: the QR code in an ImageData (a canvas's getImageData), or null. Turned, tilted, mirrored, in shade or grainy; numeric, alphanumeric, byte (UTF-8, or the ECI's character set) and kanji segments; the error correction repairs what it can.

Texts (`setStrings`; English):

- `qr-scanner.label`: QR code scanner
- `qr-scanner.starting`: Starting the camera…
- `qr-scanner.denied`: The camera is not allowed. Allow it in the settings to scan.
- `qr-scanner.unavailable`: There is no camera to scan with.
- `qr-scanner.read`: Code read
- `qr-scanner.rejected`: Code not accepted
- `qr-scanner.torch`: Flashlight

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.44.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<style>
  .demo-qrs { display: grid; grid-template-columns: minmax(0, 18rem) minmax(0, 1fr); gap: var(--ray-space-5); align-items: start; }
  .demo-qrs p { margin: 0; font-size: var(--ray-font-size-sm); color: var(--ray-muted-foreground); }
  .demo-qrs-out { font-family: var(--ray-font-mono); font-size: var(--ray-font-size-sm); overflow-wrap: anywhere; }
  @media (max-width: 40em) { .demo-qrs { grid-template-columns: 1fr; } }
</style>

<div class="demo-caption">Redeem a card: point the camera at a code</div>
<div class="demo-qrs">
  <ray-qr-scanner id="demo-qrs" label="Scan the gift card's code"></ray-qr-scanner>
  <div class="demo-stack">
    <div class="demo-actions">
      <ray-button id="demo-qrs-start" size="sm">Start the camera</ray-button>
      <ray-switch id="demo-qrs-cont" label="Keep reading"></ray-switch>
    </div>
    <p>Read: <span class="demo-qrs-out" id="demo-qrs-out">nothing yet</span></p>
    <p>The camera turns off after a read, unless it keeps reading. No camera here? Read the code below from its picture.</p>
  </div>
</div>

<div class="demo-caption">The decoder alone: a picture in, the text out</div>
<div class="demo-qrs">
  <ray-qr id="demo-qrs-code" size="lg" value="GIFT-8F3K-22QX"></ray-qr>
  <div class="demo-stack">
    <div class="demo-actions"><ray-button id="demo-qrs-read" size="sm" variant="default">Read this code</ray-button></div>
    <p>Read: <span class="demo-qrs-out" id="demo-qrs-out2">—</span></p>
  </div>
</div>

<script type="module">
  const scanner = document.getElementById("demo-qrs");
  const out = document.getElementById("demo-qrs-out");
  const start = document.getElementById("demo-qrs-start");
  const sync = () => (start.textContent = scanner.active ? "Stop the camera" : "Start the camera");
  start.addEventListener("click", () => {
    scanner.active = !scanner.active;
    sync();
  });
  document.getElementById("demo-qrs-cont").addEventListener("change", (e) => (scanner.continuous = e.target.checked));
  scanner.addEventListener("ray-scan", (e) => {
    out.textContent = e.detail.text;
    queueMicrotask(sync);
  });
  scanner.addEventListener("ray-error", (e) => {
    out.textContent = `no camera (${e.detail.reason})`;
    scanner.active = false;
    sync();
  });
  document.getElementById("demo-qrs-read").addEventListener("click", async () => {
    const png = await document.getElementById("demo-qrs-code").toPNG();
    const img = await createImageBitmap(png);
    const found = await scanner.readFrame(img);
    document.getElementById("demo-qrs-out2").textContent = found ? found.text : "no code found";
  });
</script>
```
