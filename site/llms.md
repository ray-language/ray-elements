ray-elements is a design system of standard web components (custom elements
with Shadow DOM, no dependencies): `<ray-button>`, `<ray-input>`,
`<ray-dialog>`… They work in plain HTML, React, Vue, a browser or any webview,
and get extras in a raylang app (a native bridge to the program). The rules
below are what this library does differently from what you may assume; the
reference of every component follows them.

## Load it

```html
<link rel="stylesheet" href="node_modules/@raylang/elements/tokens.css">  <!-- required: the components read the tokens -->
<link rel="stylesheet" href="node_modules/@raylang/elements/base.css">    <!-- optional: font, colors and margins of the document -->
<script type="module">
  import "@raylang/elements";          // registers EVERY <ray-*> element and exports the whole API
</script>
```

- The bare name (`"@raylang/elements"`) resolves with a bundler (Vite,
  esbuild…) and in a raylang app (raylang serves the package with an import
  map). A plain page without either imports the files:
  `import { notify } from "./node_modules/@raylang/elements/index.js";`
  (everything), `./node_modules/@raylang/elements/components/<name>/<name>.js`
  (one component), `./node_modules/@raylang/elements/core.js` (the API), or
  declares an import map:
  `<script type="importmap">{ "imports": { "@raylang/elements": "./node_modules/@raylang/elements/index.js" } }</script>`.

- `npm install @raylang/elements` (React: also `@raylang/react`; Vue: also
  `@raylang/vue`). With a bundler: `import "@raylang/elements/tokens.css";`.
- Only some components: `import "@raylang/elements/button";` — one entry per
  component directory (the "Import" line of each component below). Each brings
  what it uses. `import { notify } from "@raylang/elements/notification";` gets
  a component's exports with it.
- The API without registering any element: `import { setTheme } from
  "@raylang/elements/core";`. Note that `import { RayButton } from
  "@raylang/elements"` loads everything (that entry registers every element).
- Avoid a flash of unstyled tags: `<style>:not(:defined) { visibility: hidden; }</style>`.

## Rules

- **Attributes are kebab-case, properties camelCase**: `full-width` /
  `fullWidth`. Boolean attributes are present or absent (`disabled`, never
  `disabled="false"`). Properties marked "property only" have no attribute:
  set them from JS (arrays, objects, functions). The exception is `checked`
  and `value` on form controls: their attribute is the initial state (see
  Forms).
- **Shared vocabulary**: `size` = `xs` | `sm` | `md` | `lg` | `xl` (default
  `sm`); `radius` = `xs`…`xl` | `full`; `color` = a palette color (`blue`,
  `red`, `teal`, `gray`…) or any CSS color, default the primary; `variant` per
  component (button: `filled`, `light`, `outline`, `subtle`, `default`,
  `transparent`, `gradient`, `raised`). Use only the values the reference lists.
- **Slots have exact names**: an icon in a button goes in `slot="left"` or
  `slot="right"` (not `start`/`end`, not `prefix`): `<ray-button><ray-icon
  slot="left" name="plus"></ray-icon>Add</ray-button>`. Content without a
  `slot` goes to the default slot. Check the slot list of the component.
- **Never hard-code colors, spacing, radii or shadows** in your own CSS: use
  the tokens (`var(--ray-background)`, `var(--ray-foreground)`,
  `var(--ray-border)`, `var(--ray-space-md)`, `var(--ray-radius-default)`,
  `var(--ray-shadow-sm)`). They follow light and dark themes; literal colors do
  not. Prefer the semantic tokens over the palette (`--ray-blue-6`).
- **Style components from outside** with `color`/`variant`/`size`/`radius`,
  the tokens (custom properties pierce the shadow root) and `::part()` (the
  parts each lists). Do not reach into their
  `shadowRoot` or depend on its markup.
- **Layout components exist**: `ray-stack` (vertical), `ray-group`
  (horizontal), `ray-grid`, `ray-container`, `ray-center`, `ray-card`
  (a heading of your own in its `header` slot), `ray-app-shell`. Their
  `gap`/`padding` take `xs`…`xl`.
- **Icons**: `<ray-icon name="settings"></ray-icon>`, from the registry (a
  small set, listed in the reference: there is no `save` or `trash`); decorative unless it has `label`. An icon-only button is
  `<ray-icon-button label="Settings"><ray-icon name="settings"></ray-icon></ray-icon-button>`
  (`label` is required: it is the accessible name). Add or replace icons with
  `setIcons({ inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">…</svg>' })`
  (the style of the built-in set: 24×24, a 2px `currentColor` stroke) from
  your own code, never from user input. `filled` draws an icon's filled
  version for a state (`<ray-icon name="star" filled>` when it is a favorite);
  `"name:filled"` in `setIcons` adds one. An icon the set lacks (`trash`,
  `save`): register it from Lucide, the same grid and stroke —
  `import { Trash2 } from "lucide-static"; setIcons({ trash: Trash2 })` (or
  its SVG pasted in, without a bundler); never draw your own paths. To change
  one control's icon (only the chips' ×), register its role
  (`setIcons({ "ui.remove": … })`, roles listed in the reference). Under
  `dir="rtl"` the roles that point along the text (`ui.next`…) mirror by
  themselves; an icon of yours that points (back, send) takes `mirror`
  (`<ray-icon name="arrow-left" mirror>`).
- **Overlays are in the top layer**: `ray-dialog` is a native modal
  `<dialog>`; popovers, menus, tooltips and notifications are `[popover]`
  elements. Never fight them with `z-index` or `overflow`.

## An app's frame

```html
<ray-app-shell>
  <ray-app-bar slot="header" label="Files" description="No folder chosen">
    <ray-button slot="end" variant="default" size="xs">Commands</ray-button>
    <ray-theme-toggle slot="end"></ray-theme-toggle>
  </ray-app-bar>
  <ray-sidebar slot="navbar" label="Workspace">
    <ray-nav-link label="Files" href="#files" active><ray-icon slot="left" name="folder"></ray-icon></ray-nav-link>
    <ray-nav-link label="Settings" href="#settings"><ray-icon slot="left" name="settings"></ray-icon></ray-nav-link>
  </ray-sidebar>
  <main>…</main>
</ray-app-shell>
```

`ray-app-bar` is the header on the desktop too (its `label` is the title;
several elements may share the `end` slot). On narrow screens the sidebar
becomes a drawer and the shell switches to a phone layout by itself.

## Phones (mobile first)

- Write the phone layout first and widen it with `min-width` media queries
  (breakpoints as values: `36em`, `48em`, `62em`, `75em`, `88em`), or
  `ray-grid cols="1 sm:2 lg:4"`.
- The viewport meta is
  `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
  **Never** add `maximum-scale=1` or `user-scalable=no` to stop iOS zooming
  into a field: on a touch screen the fields' text is already 16px or more,
  and those settings take pinch zoom away from the reader.
- Small controls already take taps in 44px (`--ray-touch-target`) on a touch
  screen. The main action of a screen is `size="md"` and `full-width` on a
  phone; keep `xs` controls in a row at least `--ray-space-2` apart.
- Spacing: `--ray-space-md` from the screen's edge and between fields,
  `--ray-space-xl` between sections. Full height is `100dvh`, not `100vh`.
- Set `type`, `inputmode`, `enterkeyhint` and `autocomplete` on fields: they
  pick the phone's keyboard and autofill.
- The iOS keyboard covers the page without resizing it. `ray-drawer` rises
  with it by itself; your own bottom-fixed bar with a field uses
  `bottom: var(--ray-keyboard-inset, 0px)` (set on `<html>` while the
  keyboard covers the page; unset otherwise and on Android).
- A quantity on a phone: `<ray-number-input controls="sides">` ([−] value
  [+], a tap steps without the keyboard), not the stacked arrows.
- Reading a QR code: `<ray-qr-scanner active>` and its `ray-scan` event
  (`e.detail.text`); the camera turns off after a read. In a raylang app on
  iOS add `NSCameraUsageDescription` to `[app.plist]`; Android's shell does
  not grant the camera yet (`ray-error`, reason `unavailable`). Offer typing
  the code too. `decodeQr(imageData)` reads any picture.
- Nothing only on hover. See the Mobile guide.

## Forms

- Inputs are **form-associated**: inside a `<form>` they submit under `name`,
  validate (`required`, `pattern`, `min`…), reset with it and follow a
  disabled `<fieldset>`. Read values with `new FormData(form)` or the
  element's `.value` / `.checked`.
- The `value` / `checked` **attributes are the initial value**; the
  properties hold the current one. Set `el.value = …` to change it.
- Fields take `label`, `description` and `error` (the error text also marks it
  invalid): do not wrap them in your own `<label>`.
- Enter in a `ray-input` submits its form, as in a native field; a submit
  button is `<ray-button type="submit">`.
- As with native controls: an invalid field (`required` and empty, a wrong
  `type="email"`…) blocks the submit and the browser shows its message; an
  unchecked `ray-checkbox`/`ray-switch` and a `ray-select` with nothing chosen
  are left out of `FormData` (a select's `placeholder` shows meanwhile).

## Events

- A value change is a plain `input` (while typing) and `change` event: read
  `event.target.value`.
- Everything else is a `ray-*` custom event (bubbles, composed) with its data
  in `event.detail`: `ray-select` on a menu (`detail.value`), `ray-close` on a
  dialog (`detail.returnValue`), `ray-request-close` (cancelable). The
  reference lists each component's events and their `detail`.

## Dialogs and notifications

```html
<ray-dialog id="d" label="Rename">
  <ray-input label="Name" name="name"></ray-input>
  <ray-button slot="footer" variant="default" data-dialog-close>Cancel</ray-button>
  <ray-button slot="footer" data-dialog-close="ok">Save</ray-button>
</ray-dialog>
```

`d.show()` or the `open` attribute opens it; any slotted element with
`data-dialog-close` closes it (its value becomes `returnValue`); the close
button, Escape and the backdrop close it with `returnValue` `""` (after a
cancelable `ray-request-close`).
`await confirmDialog({ label, message, confirmLabel, cancelLabel, color: "red" })`
asks a yes/no question (every option is optional: "Are you sure?",
"Confirm", "Cancel"); `notify({ title, message, color })` shows a
notification (`message` is plain text; a `color` adds a status icon:
green a check, red an error, yellow a warning, others info).

## Theme

- The theme follows the system. Force it on the page or any subtree with
  `data-theme="light"` | `"dark"`; change the primary color with
  `data-primary="violet"` (a palette color).
- From JS: `setTheme("light" | "dark" | "system")`, `setPrimary("violet")`,
  `definePrimary("#7c3aed")` (any brand color, in any CSS format:
  `oklch(55% 0.2 290)`, `color(display-p3 …)`…; builds the ten shades in
  sRGB and checks contrast), `onThemeChange(cb)`. `<ray-theme-toggle>` is the switch.
- App-wide defaults for a component: `configure({ defaults: { "ray-button":
  { variant: "light" } } })`. They fill what the markup and code leave unset,
  also on the elements already on the page (the HTML's, connected when the
  components are defined): calling it from the app's module is enough.
- Surfaces: `--ray-background` (the page), `--ray-card` (cards, dialogs,
  drawers), `--ray-sidebar` (the app's frame: `ray-sidebar`, and your own
  header or status bar), `--ray-subtle` (the same quiet step for any
  surface: a card's head, a band, a panel's footer, a doc tab bar),
  `--ray-inset` (a panel set into a card or dialog: darker than the card
  in dark, so it reads as nested), `--ray-field` (a filled field: a search box, a filled input, a segmented
  control's track; a veil, one step above whatever it sits on),
  `--ray-muted` (small fills that must stand out: tracks, chips, kbd,
  disabled marks). `ray-dialog`,
  `ray-drawer` and `ray-card` set `--ray-surface` to their color for what
  must paint over it (a `ray-table`'s sticky header); set it on your own
  panels too.

## Languages

- What a component writes itself (a close button's name, "No matches",
  "Page 3", validation messages) is English until the app sets a catalog:
  `import es from "@raylang/elements/strings/es"; setStrings(es);` (every
  element) or `setStrings("es", es)` (only under `lang="es"`/`"es-AR"`).
  An element reads its nearest `lang`; set `<html lang>` to the page's
  language. Other languages: `setStrings("fr", { "dialog.close": "Fermer", … })`,
  the keys in each component's reference ("Texts").
- An attribute still wins for one element (`close-label`, `pick-label`…).
  Do not repeat the same `*-label` on every instance to translate: that is
  what `setStrings` is for.
- Labels, placeholders and descriptions you write (`label="Name"`) are your
  text: translate them with your app's i18n. Dates and numbers follow
  `lang` (`ray-date-picker`, `ray-number-input`, `ray-step-dots`).

## Right to left

- `dir="rtl"` on `<html>` (with its `lang`) or a subtree mirrors the
  components: layout, the icons that point along the text, arrow keys
  (ArrowLeft is forward), sliders, carousels, splits and floating panels
  (`bottom-start` lines up with the right edge). Nothing to configure.
- For a side, write `start`/`end` (they follow the direction):
  `label-position="start"`, `<ray-drawer position="start">`,
  `<ray-sidebar side="end">`, `<ray-toaster position="top-start">`.
  `left`/`right` are sides of the screen whatever the direction; use them
  only when the side is meant (a map's legend).
- Your own CSS: logical properties (`margin-inline-start`, `inset-inline-end`,
  `text-align: start`), never `left`/`right`; an icon of yours that points
  (back, send) takes `mirror`.

## React and Vue

```tsx
import "@raylang/elements/tokens.css";
import { RayInput, RayMenu, RayMenuItem, RayButton } from "@raylang/react";

<RayInput label="Name" value={name} onInput={(e) => setName(e.currentTarget.value)} />
<RayMenu onRaySelect={(e) => run(e.detail.value)}>
  <RayButton slot="trigger">Actions</RayButton>
  <RayMenuItem value="rename">Rename</RayMenuItem>
</RayMenu>
```

```vue
<!-- main.ts: import RayElements from "@raylang/vue"; app.use(RayElements) -->
<RayInput v-model="name" label="Name" required />
<RayDialog v-model="open" label="Confirm" @ray-close="onClose">…</RayDialog>
```

- The wrapper of `<ray-tag-name>` is `RayTagName`. React events are `on` +
  PascalCase of the event (`onRaySelect`, `onChange`); props are set as DOM
  properties. Vue has `v-model` where the reference lists a model (`value`,
  `checked` or `open`).
- A wrapper registers only its own element: a plain `<ray-*>` tag in JSX
  needs its import (`import "@raylang/elements/badge"`).

## In a raylang app

`ray add elements` brings the raylang package `elements`: it serves
`@raylang/elements` to the app's pages by its npm name, with no npm and no
build step. The page:

```html
<link rel="stylesheet" href="/node_modules/@raylang/elements/tokens.css">
<script type="module">
  import { enableRaylang } from "@raylang/elements";
  const host = await enableRaylang();   // the native host, or null in a browser
</script>
```

The program serves the page and answers the bridge before its own events:

```ray
import std/ui;
import elements/bridge;

fn main() -> int {
    match (run()) {
        Result.Ok(code) => code,
        Result.Err(e) => {
            eprint(e);
            1
        },
    }
}

fn run() -> Result<int, string> {
    ui.mount_embed_at("", "assets")?;   // the page: assets/index.html, ray.toml [native] embed = ["assets"]
    ui.open_with("App", "ray://app/index.html", ui.options(800, 600))?;
    while (true) {
        let e = ui.next_event()?;
        if (bridge.handle(e)) {
            continue;   // a ray-elements request, already answered
        }
        if (e.kind == "closed") {
            return Result.Ok(0);
        }
        // the app's own events: e.kind == "message" (window.ray.send), e.tag…
    }
}
```

With the bridge: `<ray-file-upload native>` and `<ray-path-input>` use the
system file dialogs and give real paths, `confirmDialog()` asks with the
system dialog, `<ray-menu native>` opens the system's menu, on a desktop
and on a phone (fill items that depend on the click in its
`ray-request-open`, not in your own `contextmenu` listener),
`<ray-command-palette native-menus>` runs the app's menu bar
(`bridge.menu`, `bridge.route`), `ray-app-shell` becomes the title bar of a
`full_content` window, and `trackEdits(form)` shows the unsaved mark. The
components that use it have an "In a raylang app" section. Without the
bridge every component keeps its web behavior.

`native` follows one rule: automatic (`ray-select`, `ray-date-picker`:
`native="auto"`, the system's picker on a touch screen) when the system's
version is equivalent; an option (`ray-menu`, `ray-mode-input`,
`ray-file-upload`, `ray-bottom-nav`: `native`) when it changes what you get
or drops features. On a phone, turn the options on where their limits do
not matter (a menu of plain items, a bottom nav without custom variants).

## Check your markup

The package checks markup against this version:
`npx ray-elements check src/` (with npm), or
`node node_modules/@raylang/elements/check/cli.js check assets/` (a raylang
app). It reports unknown elements, attributes, slots and `ray-*` events,
invalid values, unregistered icons and literal colors, with the line and a
suggestion, and exits with 1 on an error. Run it after writing a page and fix
what it reports; `--format json` gives the diagnostics as JSON.

## Your own components

Extend `RayElement`, `FormControl`, `FieldControl` or `Floating` (or any
component class) from `@raylang/elements/core`; see the Extending guide.
Members whose name starts with `_` are internal.

## Upgrading

`CHANGELOG.md` in the package (`node_modules/@raylang/elements/CHANGELOG.md`,
or the raylang package's `CHANGELOG.md`) lists each version's additions,
changes and fixes; an entry that changes how an untouched page looks starts
with **Looks different:**. Read the versions between yours and the new one
before upgrading.
