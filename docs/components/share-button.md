# Share button

Shares a link or a text: the system share sheet in a raylang app on a phone, the browser's where there is one, else the clipboard.

Import: `import "@raylang/elements/share-button";` · Category: Buttons

## `<ray-share-button>` (RayShareButton, extends RayButton)

Same properties as ray-button; variant defaults to default. Empty, a square button with the share icon.

Properties:

- `url`: string, reflects. The link to share. Without url, text or files, the page's address.
- `text`: string, reflects. A message to share, before the link.
- `shareTitle` (attribute `share-title`): string. A title for the browser's share sheet (the system sheet of a raylang app ignores it).
- `files` (property only): `string[]`. File paths for the system share sheet of a raylang app (iOS; Android shares text and links only).
- `label`: string, reflects. Accessible name and tooltip; "Share" (share-button.label) when the button is empty.
- `variant`: `filled` | `light` | `outline` | `subtle` | `default` | `transparent` | `gradient` | `raised`, default `default`, reflects. Visual style.
- `size`: `"xs" | "sm" | "md" | "lg" | "xl" | (string & {})`, default `sm`, reflects. Control height: xs…xl or any CSS length.
- `disabled`: boolean. Not interactive.

Also the properties of RayButton (`<ray-button>`): `gradient`, `color`, `radius`, `type`, `loading`, `fullWidth`, `wrap`, `href`, `target`, `name`, `value`.

Events:

- `ray-share` (detail `{ result: "shared" | "copied" | null }`): After a share: "shared" (the sheet was shown, or the browser's finished), "copied" (to the clipboard; the button says so for two seconds) or null (cancelled, or nothing could take it).

Slots:

- (default): The button's text; empty, the share icon.
- `left`: Before the text: an icon (<ray-icon name="share">).

Parts (`::part()`):

- `button`: The inner button.

Methods and properties:

- `share(): Promise<"shared" | "copied" | null>`: Shares now, as a click does.

Texts (`setStrings`; English):

- `share-button.label`: Share
- `share-button.copied`: Copied

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.43.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<div class="demo-caption">The page's address, a link, a message</div>
<div class="demo-row">
  <ray-share-button></ray-share-button>
  <ray-share-button url="https://elements.raylang.dev">Share</ray-share-button>
  <ray-share-button variant="filled" text="Look at ray-elements:" url="https://elements.raylang.dev" share-title="ray-elements">
    <ray-icon slot="left" name="share"></ray-icon>Share link
  </ray-share-button>
</div>
<p class="demo-muted" style="margin: 0">In a raylang app on a phone it opens the system share sheet; in a browser with one, the browser's; elsewhere it copies the text and the link and says "Copied". Empty, it shares the page's address.</p>

<div class="demo-caption">Sizes and variants</div>
<div class="demo-row">
  <ray-share-button size="xs"></ray-share-button>
  <ray-share-button size="sm"></ray-share-button>
  <ray-share-button size="md"></ray-share-button>
  <ray-share-button size="lg"></ray-share-button>
  <ray-share-button variant="subtle" label="Share this note"></ray-share-button>
  <ray-share-button variant="light" radius="full" label="Share this note"></ray-share-button>
</div>

<div class="demo-caption">What happened: ray-share</div>
<div class="demo-row">
  <ray-share-button id="share-result" url="https://elements.raylang.dev/components/share-button.html">Share this page</ray-share-button>
  <span class="demo-muted" id="share-said">—</span>
</div>
<script type="module">
  const b = document.getElementById("share-result");
  b.addEventListener("ray-share", (e) => {
    document.getElementById("share-said").textContent = e.detail.result ?? "cancelled";
  });
</script>
```
