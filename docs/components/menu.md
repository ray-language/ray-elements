# Menu

A dropdown menu (menu button pattern: arrows, Home/End, typeahead, Enter, Escape) or, with context, a context menu at the pointer. Opened from the keyboard it marks the first item (ArrowUp: the last); opened by a tap or a click it marks none, as a system menu, and the arrows or typeahead then reach the items. The pointer moves the focus over the items, so one row is lit. From code, openAt() opens it at a point or beside an element, with no trigger, and the focus comes back to where it was. In a raylang app, native opens it as the system's menu (desktop and phone).

Import: `import "@raylang/elements/menu";` · Category: Overlays

## `<ray-menu>` (RayMenu, extends Floating)

Properties:

- `open`: boolean, reflects. Shown.
- `placement`: `bottom-start` | `bottom` | `bottom-end` | `top-start` | `top` | `top-end` | `right-start` | `left-start`, default `bottom-start`, reflects. Preferred side and alignment: top/bottom/left/right are sides of the screen; on top and bottom, -start/-end follow the writing direction (right to left, "bottom-start" lines up the right edges).
- `context`: boolean, reflects. Opens on right click (contextmenu) over the trigger area, at the pointer.
- `keepOpen` (attribute `keep-open`): boolean, reflects. Choosing an item does not close the menu (a single item: keep-open on the ray-menu-item).
- `native`: boolean, reflects. With a native host (ray-elements/core/raylang.js in a std/ui window), opens as the system's menu: at the pointer on a desktop; on a phone (raylang 1.27.120+) at the point pressed (context) or under the trigger. Items and dividers (not labels, icons nor nested menus), checkable items with their mark; the same ray-select. Without a host, or when the call fails, the page's menu opens.
- `anchor` (property only): `Element | DOMRect | (() => DOMRect) | null`. What the panel is placed against instead of the trigger: an element, a DOMRect or a function returning one (a text range, the pointer; read again on every reposition). The trigger still opens it.

Also the properties of Floating: `offset`.

Events:

- `ray-select` (detail `{ value: string; item: RayMenuItem }`): An item was chosen; detail: { value, item }.
- `ray-request-open` (detail `{ event: Event }`): Its trigger is about to open it (click, Arrow keys, right click), before the items are read, native menu included: fill items that depend on what was clicked here. Cancelable (preventDefault keeps it closed). Not fired by show() or open = true. detail: { event }.
- `ray-open`: After it opened.
- `ray-close`: After it closed.

Slots:

- `trigger`: The button that opens it, or the area for a context menu (a press on the area outside the open menu closes it; a right click reopens it at the new point).
- (default): ray-menu-item, ray-menu-label and ray-menu-divider elements.

Parts (`::part()`):

- `dropdown`: The panel.

Methods and properties:

- `popupNative(): Promise<RayMenuItem | null>`: Opens the items as the system's menu (needs a native host): at the pointer on a desktop, at the point pressed or under the trigger on a phone; resolves to the chosen item, or null.
- `openAt(where: { x: number; y: number } | Element | DOMRect, options?: { focus?: "panel" | "first" | "last" | "checked" }): void`: Opens it from code at a point (the pointer: { x, y } in client coordinates), beside an element or a rect, for this opening only; no trigger needed. focus: panel (none lit; the default from a pointer), first (the default from the keyboard), last, or checked (the first checked item, else the first). Already open, it moves there. On close the focus goes back to the trigger, or to what had it before it opened.
- `show(): void`: Opens it.
- `hide(): void`: Closes it.
- `toggle(): void`: Opens or closes it.
- `readonly trigger: Element | null`: The trigger element.
- `readonly items: RayMenuItem[]`: The items of this menu.

Vue `v-model`: `open` (updated on ray-open, ray-close).

## `<ray-menu-item>` (RayMenuItem, extends RayElement)

Properties:

- `value`: string, reflects. Reported in ray-select (default: the text).
- `disabled`: boolean, reflects. Skipped by the keyboard, cannot be chosen.
- `color`: string, reflects. Text and hover color (e.g. red for destructive actions).
- `type`: `item` | `checkbox` | `radio`, default `item`, reflects. checkbox: choosing it toggles checked (menuitemcheckbox); radio: choosing it checks it and unchecks the radio items of the menu with the same name (menuitemradio). Both show a check mark when checked, in the native menu too.
- `checked`: boolean, reflects. Checked (checkbox and radio items). Already updated when ray-select fires.
- `name`: string, reflects. The group of a radio item: one checked per name in the menu.
- `keepOpen` (attribute `keep-open`): boolean, reflects. Choosing this item does not close the menu (a checkbox among actions, say).

Slots:

- (default): Label.
- `left`: Icon.
- `right`: Shortcut or badge.

Parts (`::part()`):

- `mark`: The check mark of a checkbox or radio item.

Methods and properties:

- `readonly checkable: boolean`: Whether type is checkbox or radio.

## `<ray-menu-label>` (RayMenuLabel, extends RayElement)

A section caption inside the menu.

## `<ray-menu-divider>` (RayMenuDivider, extends RayElement)

A separator between groups of items.

## In a raylang app

With `native` and [the native bridge](https://elements.raylang.dev/raylang.html#using-the-bridge), the menu opens as the system's menu: at the pointer on a desktop; on a phone (raylang 1.27.120 or later) at the point pressed (`context`) or under the trigger. Its items and dividers, disabled ones greyed out. The choice fires the same `ray-select`, so the same code handles both.

```html
<ray-menu native context>
  <div slot="trigger" class="file-row">report.csv</div>
  <ray-menu-item value="open">Open</ray-menu-item>
  <ray-menu-item value="reveal">Show in Finder</ray-menu-item>
  <ray-menu-divider></ray-menu-divider>
  <ray-menu-item value="delete" color="red">Delete</ray-menu-item>
</ray-menu>
```

Checkbox and radio items show their check mark there too. Labels, nested menus, icons and colors are the page menu's only. A dismissed native menu fires nothing.

The native menu reads its items the moment it opens, so items that depend on what was clicked go in `ray-request-open`, which comes first (a `contextmenu` listener of your own on the trigger may run after the menu's):

```js
menu.addEventListener("ray-request-open", (e) => {
  const row = e.detail.event.target.closest(".file-row");
  menu.replaceChildren(menu.querySelector("[slot=trigger]"), ...itemsFor(row));
});
```

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.49.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<div class="demo-caption">Row actions</div>
<ul class="demo-files" id="demo-files">
  <li><span class="ic" style="--c: var(--ray-blue-light-color); --b: var(--ray-blue-light)"><ray-icon name="file"></ray-icon></span><span class="name">release-notes.md</span><small>12 KB · 2 h ago</small></li>
  <li><span class="ic" style="--c: var(--ray-violet-light-color); --b: var(--ray-violet-light)"><ray-icon name="image"></ray-icon></span><span class="name">screenshot-dark.png</span><small>1.8 MB · yesterday</small></li>
  <li><span class="ic" style="--c: var(--ray-teal-light-color); --b: var(--ray-teal-light)"><ray-icon name="folder"></ray-icon></span><span class="name">bundles</span><small>6 files · Oct 2</small></li>
</ul>
<template id="demo-file-menu">
  <ray-menu placement="bottom-end">
    <ray-icon-button slot="trigger" variant="subtle" size="sm" label="Actions"><ray-icon name="more-horizontal"></ray-icon></ray-icon-button>
    <ray-menu-item value="rename"><ray-icon slot="left" name="file"></ray-icon>Rename<ray-kbd slot="right" size="xs">F2</ray-kbd></ray-menu-item>
    <ray-menu-item value="duplicate"><ray-icon slot="left" name="copy"></ray-icon>Duplicate<ray-kbd slot="right" size="xs">⌘D</ray-kbd></ray-menu-item>
    <ray-menu-item value="download"><ray-icon slot="left" name="download"></ray-icon>Download</ray-menu-item>
    <ray-menu-divider></ray-menu-divider>
    <ray-menu-item value="delete" color="red"><ray-icon slot="left" name="circle-x"></ray-icon>Delete</ray-menu-item>
  </ray-menu>
</template>
<span class="demo-muted" id="demo-files-out">Use the ⋯ of a row.</span>

<div class="demo-caption">Account and view options</div>
<div class="demo-row demo-menu-row">
  <ray-menu placement="bottom-start">
    <button slot="trigger" class="demo-account" type="button"><ray-avatar name="Ada Lovelace" color="pink" size="sm"></ray-avatar><span><b>Ada Lovelace</b><small>Pro plan</small></span><ray-icon name="chevron-down"></ray-icon></button>
    <ray-menu-label>ada@ray.dev</ray-menu-label>
    <ray-menu-item value="profile"><ray-icon slot="left" name="user"></ray-icon>Profile</ray-menu-item>
    <ray-menu-item value="settings"><ray-icon slot="left" name="settings"></ray-icon>Settings<ray-kbd slot="right" size="xs">⌘,</ray-kbd></ray-menu-item>
    <ray-menu-item value="notifications"><ray-icon slot="left" name="bell"></ray-icon>Notifications<ray-badge slot="right" size="xs" color="red" variant="filled">3</ray-badge></ray-menu-item>
    <ray-menu-divider></ray-menu-divider>
    <ray-menu-label>Workspace</ray-menu-label>
    <ray-menu-item value="switch"><ray-icon slot="left" name="chevrons-right"></ray-icon>Switch workspace</ray-menu-item>
    <ray-menu-item value="invite"><ray-icon slot="left" name="plus"></ray-icon>Invite people</ray-menu-item>
    <ray-menu-divider></ray-menu-divider>
    <ray-menu-item value="signout" color="red">Sign out</ray-menu-item>
  </ray-menu>

  <ray-menu id="demo-view-menu" keep-open placement="bottom-start">
    <ray-button slot="trigger" variant="default"><ray-icon slot="left" name="eye"></ray-icon>View<ray-icon slot="right" name="chevron-down"></ray-icon></ray-button>
    <ray-menu-label>Show (keep-open)</ray-menu-label>
    <ray-menu-item type="checkbox" value="lines" checked>Line numbers</ray-menu-item>
    <ray-menu-item type="checkbox" value="minimap">Minimap</ray-menu-item>
    <ray-menu-item type="checkbox" value="wrap" checked>Word wrap</ray-menu-item>
    <ray-menu-item type="checkbox" value="whitespace">Whitespace</ray-menu-item>
    <ray-menu-divider></ray-menu-divider>
    <ray-menu-label>Density</ray-menu-label>
    <ray-menu-item type="radio" name="density" value="compact">Compact</ray-menu-item>
    <ray-menu-item type="radio" name="density" value="comfortable" checked>Comfortable</ray-menu-item>
  </ray-menu>
  <span class="demo-muted" id="demo-view-out">Showing: lines, wrap · comfortable</span>
</div>

<div class="demo-caption">Placements</div>
<div class="demo-row">
  <ray-menu placement="bottom-start"><ray-button slot="trigger" size="xs" variant="light">bottom-start</ray-button><ray-menu-item>One</ray-menu-item><ray-menu-item>Two</ray-menu-item></ray-menu>
  <ray-menu placement="bottom"><ray-button slot="trigger" size="xs" variant="light">bottom</ray-button><ray-menu-item>One</ray-menu-item><ray-menu-item>Two</ray-menu-item></ray-menu>
  <ray-menu placement="bottom-end"><ray-button slot="trigger" size="xs" variant="light">bottom-end</ray-button><ray-menu-item>One</ray-menu-item><ray-menu-item>Two</ray-menu-item></ray-menu>
  <ray-menu placement="top-start"><ray-button slot="trigger" size="xs" variant="light">top-start</ray-button><ray-menu-item>One</ray-menu-item><ray-menu-item>Two</ray-menu-item></ray-menu>
  <ray-menu placement="right-start"><ray-button slot="trigger" size="xs" variant="light">right-start</ray-button><ray-menu-item>One</ray-menu-item><ray-menu-item>Two</ray-menu-item></ray-menu>
  <ray-menu placement="left-start"><ray-button slot="trigger" size="xs" variant="light">left-start</ray-button><ray-menu-item>One</ray-menu-item><ray-menu-item>Two</ray-menu-item></ray-menu>
</div>

<div class="demo-caption">Context menu</div>
<ray-menu context id="demo-context">
  <div slot="trigger" class="demo-canvas">
    <span class="shape" style="--c: var(--ray-violet-light); left: 12%; top: 22%"></span>
    <span class="shape round" style="--c: var(--ray-teal-light); left: 46%; top: 38%"></span>
    <span class="shape" style="--c: var(--ray-orange-light); left: 72%; top: 18%"></span>
    <span class="hint">Right-click (or long-press) anywhere on the canvas</span>
  </div>
  <ray-menu-item value="cut">Cut<ray-kbd slot="right" size="xs">⌘X</ray-kbd></ray-menu-item>
  <ray-menu-item value="copy">Copy<ray-kbd slot="right" size="xs">⌘C</ray-kbd></ray-menu-item>
  <ray-menu-item value="paste" disabled>Paste<ray-kbd slot="right" size="xs">⌘V</ray-kbd></ray-menu-item>
  <ray-menu-divider></ray-menu-divider>
  <ray-menu-item value="front">Bring to front</ray-menu-item>
  <ray-menu-item value="back">Send to back</ray-menu-item>
</ray-menu>
<span class="demo-muted" id="demo-context-out"></span>

<script type="module">
  // Row actions: one menu per row, from a template; the choice acts on the row.
  const list = document.getElementById("demo-files");
  const say = (t) => { document.getElementById("demo-files-out").textContent = t; };
  const addMenu = (li) => {
    const menu = document.getElementById("demo-file-menu").content.firstElementChild.cloneNode(true);
    li.append(menu);
    menu.addEventListener("ray-select", (e) => {
      const name = li.querySelector(".name");
      if (e.detail.value === "rename") { name.textContent = name.textContent.replace(/(\.[^.]+)?$/, "-renamed$1"); say(`Renamed to ${name.textContent}`); }
      if (e.detail.value === "duplicate") { const copy = li.cloneNode(true); copy.querySelector("ray-menu").remove(); copy.querySelector(".name").textContent += " (copy)"; li.after(copy); addMenu(copy); say(`Duplicated ${name.textContent}`); }
      if (e.detail.value === "download") say(`Downloading ${name.textContent}…`);
      if (e.detail.value === "delete") { say(`Deleted ${name.textContent}`); li.remove(); }
    });
  };
  for (const li of list.children) addMenu(li);

  // View options: keep-open, each item toggles a check.
  const view = document.getElementById("demo-view-menu");
  // Checkbox and radio items update `checked` themselves, before ray-select.
  view.addEventListener("ray-select", () => {
    const shown = [...view.querySelectorAll('ray-menu-item[type="checkbox"][checked]')].map((i) => i.value);
    const density = view.querySelector('ray-menu-item[name="density"][checked]').value;
    document.getElementById("demo-view-out").textContent = `Showing: ${shown.join(", ") || "nothing"} · ${density}`;
  });

  document.getElementById("demo-context").addEventListener("ray-select", (e) => {
    document.getElementById("demo-context-out").textContent = `ray-select: ${e.detail.value}`;
  });
</script>
```
