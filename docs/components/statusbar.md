# Status bar

The bar at the bottom of an app window: items on the left and on the right; items with action are buttons. When they do not fit, the items with a short text show it, then the lowest priority go to a … menu (ray-overflow reports them).

Import: `import "@raylang/elements/statusbar";` · Category: Layout

## `<ray-statusbar>` (RayStatusbar, extends RayElement)

Properties:

- `variant`: `default` | `accent`, default `default`, reflects. accent: the primary color (e.g. while debugging).
- `size`: `xs` | `sm` | `md` | `lg`, default `sm`, reflects. The bar's height, in small steps: xs 22px (a dense editor), sm 24px, md 28px, lg 32px (a touch-friendly app; a larger text). The items' padding and icons follow.
- `overflow`: `menu` | `hide` | `none`, default `menu`, reflects. When the items do not fit: menu, the items with a short text show it, then the items go, the lowest priority first (on a tie, the nearest the middle, the sides in turn), to a … menu at the end of the left side, where choosing an action item clicks it; hide, the same with no menu (the app shows them its way, from ray-overflow); none, they shrink as before (no measuring).

Events:

- `ray-overflow` (detail `{ items: RayStatusbarItem[] }`): The items set aside changed (menu and hide); detail: { items }, in the order they went, empty when all fit again.

Slots:

- (default): Items on the left.
- `right`: Items on the right.

Parts (`::part()`):

- `more`: The … button of the overflow menu.

Methods and properties:

- `readonly overflowItems: RayStatusbarItem[]`: The items set aside now.
- `fit(): void`: Fits the items to the width on the next frame. It already runs on a resize and when an item's text, short, priority, hidden or label changes.

## `<ray-statusbar-item>` (RayStatusbarItem, extends RayElement)

Properties:

- `action`: boolean, reflects. A button (listen to click).
- `color`: string, reflects. Text color (red for errors…).
- `label`: string. Accessible name and tooltip (for icon-only or terse items).
- `short`: string, reflects. A shorter text shown instead of the content when the bar has no room ("1:1" for "Line 1, Column 1"), before any item goes to the menu.
- `priority`: number, default `0`, reflects. The higher, the longer it stays in the bar when there is no room.

Slots:

- (default): Text.
- `icon`: Icon.

Parts (`::part()`):

- `short`: The short text.

Texts (`setStrings`; English):

- `statusbar.label`: Status bar
- `statusbar.more`: More

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.47.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<div style="display: grid; gap: 1rem">
  <ray-statusbar>
    <ray-statusbar-item action label="Branch main">⎇ main</ray-statusbar-item>
    <ray-statusbar-item action color="red" label="2 errors">✕ 2</ray-statusbar-item>
    <ray-statusbar-item action color="yellow" label="1 warning">⚠ 1</ray-statusbar-item>
    <ray-statusbar-item slot="right">Ln 12, Col 5</ray-statusbar-item>
    <ray-statusbar-item slot="right" action>Spaces: 4</ray-statusbar-item>
    <ray-statusbar-item slot="right" action>raylang</ray-statusbar-item>
  </ray-statusbar>
  <ray-statusbar variant="accent">
    <ray-statusbar-item action>Debugging: server.ray</ray-statusbar-item>
    <ray-statusbar-item slot="right">VM · fibers on</ray-statusbar-item>
  </ray-statusbar>
</div>

<div class="demo-caption">Sizes: xs, sm (the default), md, lg</div>
<div style="display: grid; gap: 0.75rem">
  <ray-statusbar size="xs">
    <ray-statusbar-item action label="Branch main">⎇ main</ray-statusbar-item><ray-statusbar-item action label="Notifications"><ray-icon slot="icon" name="bell"></ray-icon>2</ray-statusbar-item>
    <ray-statusbar-item slot="right">xs · 22px</ray-statusbar-item>
  </ray-statusbar>
  <ray-statusbar>
    <ray-statusbar-item action label="Branch main">⎇ main</ray-statusbar-item><ray-statusbar-item action label="Notifications"><ray-icon slot="icon" name="bell"></ray-icon>2</ray-statusbar-item>
    <ray-statusbar-item slot="right">sm · 24px</ray-statusbar-item>
  </ray-statusbar>
  <ray-statusbar size="md">
    <ray-statusbar-item action label="Branch main">⎇ main</ray-statusbar-item><ray-statusbar-item action label="Notifications"><ray-icon slot="icon" name="bell"></ray-icon>2</ray-statusbar-item>
    <ray-statusbar-item slot="right">md · 28px</ray-statusbar-item>
  </ray-statusbar>
  <ray-statusbar size="lg">
    <ray-statusbar-item action label="Branch main">⎇ main</ray-statusbar-item><ray-statusbar-item action label="Notifications"><ray-icon slot="icon" name="bell"></ray-icon>2</ray-statusbar-item>
    <ray-statusbar-item slot="right">lg · 32px</ray-statusbar-item>
  </ray-statusbar>
</div>

<div class="demo-caption">Not enough room: short texts first, then a … menu (drag the corner to narrow it)</div>
<div style="resize: horizontal; overflow: hidden; width: 520px; max-width: 100%; min-width: 120px; border: 1px dashed var(--ray-border)">
  <ray-statusbar>
    <ray-statusbar-item action label="Branch main" priority="5">⎇ main</ray-statusbar-item>
    <ray-statusbar-item action color="red" label="2 errors" priority="10">✕ 2</ray-statusbar-item>
    <ray-statusbar-item>Indexing 1,204 files…</ray-statusbar-item>
    <ray-statusbar-item slot="right" priority="10" short="12:5">Ln 12, Col 5</ray-statusbar-item>
    <ray-statusbar-item slot="right" action short="⇥ 4">Spaces: 4</ray-statusbar-item>
    <ray-statusbar-item slot="right" action>UTF-8</ray-statusbar-item>
    <ray-statusbar-item slot="right" action>raylang</ray-statusbar-item>
  </ray-statusbar>
</div>
```
