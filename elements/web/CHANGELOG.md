# Changelog

All notable changes to ray-elements. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/): before 1.0, a minor version may
change the API.

## [Unreleased]

## [0.49.0] - 2026-12-31

### Added

- `ray-command-palette` as a picker (themes, files, symbols): `filter`
  takes a function like `score()` or `false` (the actions as given);
  `checked` marks the action in use and the palette opens on it;
  `trailing` is text on the right that is not a shortcut; `ray-active`
  ({ action, index }) follows the active row, for a preview; `ray-close`
  says why ({ reason: "select", "cancel" or "code" }); `header` and
  `footer` slots. `limit="0"` lists everything, and when `limit` cuts,
  the end of the list says so ("50 of 312").
- `ray-tree`: hierarchical data (files, symbols, results by file) as the
  WAI-ARIA tree view, from `items`. The rows are plain elements in one
  shadow root, and with a height of its own the tree renders only the
  rows in view (5000 rows in a few ms). Children can be asked for on
  opening (`children: null`, `ray-load`, `setChildren`); what is open,
  selected and the cursor are kept by key across new `items`. One tab
  stop with `aria-activedescendant`; arrows, Home/End, Page Up/Down,
  typeahead, `*`, Enter, Space; single or multiple selection; `render()`
  for a row's content, `actions()` for its buttons, `ray-row-menu` for
  `menu.openAt()`, and `reveal(key)`. With `renamable`, F2 edits a label
  in its row (`ray-rename`); with `reorderable`, rows drag onto, before
  or after others (`ray-move`); the app applies both to its data.
- `ray-data-grid`: a data sheet (SQL results, a CSV, SQLite tables) as
  the WAI-ARIA grid, from `columns` and `rows`: a cell cursor (arrows,
  Home/End, ⌘/Ctrl+Home/End, Page Up/Down) with `ray-cursor`,
  `ray-cell-activate` (Enter, F2, double click) and `ray-cell-menu` (with
  a point for `menu.openAt()`), ⌘/Ctrl+C copies the cell; a page of a
  total (`row-offset`, `total`: `aria-rowcount`, `aria-rowindex`),
  `row-numbers` and `frozen` columns on the left, `null-label` for null
  apart from the empty string, sorting as `ray-table`. Only the rows in
  view are rendered when it has a height, under a sticky header.
### Fixed

- `ray-command-palette`: right after it opened, before anything was
  typed, the arrows and Enter did nothing (since 0.47.0: the flag of an
  opening took the name of the list of results).

## [0.48.0] - 2026-12-31

### Added

- `ray-menu`: `openAt(point | element | rect, { focus })` opens it from
  code with no trigger (beside a row, at the pointer), with the focus on
  the panel, the first or last item, or the checked one; on close the
  focus goes back to where it was, not to `body`. `keep-open` on a
  `ray-menu-item` keeps the menu open for that item only.
- `ray-tooltip`: `for-titles`, once per page with no child, makes it the
  tooltip of every element with a `title` or `data-tooltip` attribute (in
  open shadow roots too), on hover and keyboard focus, so a finished
  interface gets it without wrapping each element. Over an element its
  title is set aside, so the native tooltip does not show too; from one to
  the next while it shows, the next shows at once.
- `ray-statusbar`: when the items do not fit, the ones with a `short`
  text show it, then the items go, the lowest `priority` first, to a `…`
  menu at the end of the left side, where choosing an action item clicks
  it. `ray-overflow` reports the items set aside; `overflow="hide"` sets
  them aside with no menu, `overflow="none"` keeps the old shrinking.
  Before, they shrank and the left side ran over the right one.
- The icon role `ui.more` (`more-horizontal`).
- `--ray-app-bar-height` sets the height of a `ray-app-bar`'s row.

### Changed

- `ray-menu`: the pointer moves the focus over the items, and the lit row
  is the focused one, so the pointer and the arrow keys no longer light
  two rows at once.

### Fixed

- `ray-app-shell layout="alt"` under a transparent title bar: a
  `ray-sidebar` in the navbar reaches the top of the window and keeps the
  title bar's strip in its own panel, in its color and dragging the
  window (it was a strip of the page's color that did not drag). A
  `ray-app-bar` in the header takes the title bar's height, so its title
  lines up with the window buttons.

## [0.47.0] - 2026-12-30

### Added

- `ray-switch`: `--ray-switch-track`, `--ray-switch-track-border` and
  `--ray-switch-thumb` color it off, for a theme where the muted track
  hardly shows. `ray-checkbox` and `ray-switch` match `:state(checked)`
  when on, to style them from outside.

### Fixed

- `ray-input`, `ray-textarea`: the `placeholder` and `autocomplete`
  properties reach the inner field (only the attributes did), and a
  `value` set from code is in the field at once, so a `setSelectionRange`
  right after it keeps the caret. Both forward `autocorrect` too, and
  `ray-textarea` `autocapitalize`.
- `ray-input` and the fields built on it (combobox, number-input, select…): a
  filled `left` or `right` section takes the field's padding on its side
  only; with something only in `right`, the text touched the left border.
- `ray-search`: the `left` and `right` sections sit between the icon and
  the text, and between the text and the clear button (they were outside
  both), and are documented.
- `ray-button`: the label no longer cuts the descenders of its text (y, g,
  p), seen at `xs` and `sm`; the button keeps its height.
- `ray-dialog`, `ray-drawer`, `ray-command-palette`: `ray-close` (and
  `confirmDialog()`'s answer) comes right after the dialog closes, without
  waiting for the native `close` event, which Chromium delivers with a
  frame: in a window that does not paint (minimized, headless) it never
  came.
- `ray-checkbox`, `ray-switch`: without a label (an `aria-label` instead)
  they take no room after the box or track, so they line up with the edge
  of a row.

## [0.46.0] - 2026-12-07

### Added

- `ray-bottom-nav active-icon`: how the current destination draws its icon.
  `auto` (the default) uses the filled version only when every destination's
  icon has one, so a bar never mixes outline and filled icons; `filled` uses
  it whenever there is one (the old behavior); `line` always draws the
  outline, like the system's bar with `native`.

### Changed

- `ray-bottom-nav`: a bar whose destinations do not all have a filled icon
  now draws the current one outline (`active-icon="auto"`). Set
  `active-icon="filled"` for the old look.

## [0.45.0] - 2026-12-07

### Added

- `ray-avatar-picker remove-icon-only`: Remove shows only its trash icon,
  in a square button; `remove-label` stays its accessible name and tooltip.
  Clearing `remove-label` to hide the text left the button with no name.

## [0.44.0] - 2026-12-06

### Added

- `ray-qr-scanner.reject()`: the code just read is not one the app takes
  (an unknown card, a used ticket). The guide turns red instead of green,
  the camera stays on (or comes back on after a single read) to scan
  another, and that code is not reported again while it stays in sight.

### Fixed

- `ray-qr-scanner`'s flashlight icon filled its whole 44px button: its SVG
  had no size. It is now 1.25rem, centered, like the other icons.
- `ray-qr-scanner` could stay "starting" when the camera was turned on a
  second time: it waited for the video's `play()`, which can stay pending
  on a video that showed an earlier stream. Turning the camera on again
  also starts a fresh session (the last code is forgotten).

## [0.43.1] - 2026-12-06

### Fixed

- `ray-qr-scanner` showed a black box on iOS while it still read codes: its
  `<video>`, cloned from the component's template, was born in the
  template's inert document, and WebKit on iOS plays such a video without
  painting it. The video is now made with `document.createElement`, muted
  and inline as properties too.

## [0.43.0] - 2026-12-06

### Added

- `--ray-keyboard-inset` on `<html>`: how much of the bottom of the page the
  on-screen keyboard covers (iOS lays it over the page), measured with
  `visualViewport`; unset when nothing does. For bars of your own fixed to
  the bottom; the Mobile guide shows how.
- `ray-number-input controls="sides"`: − before the value and + after it,
  each a square of the field's height (44px wide at least on a touch
  screen), with the value centered: a quantity a finger can change. The
  default, `controls="stack"`, keeps the two small arrows.
- `ray-qr-scanner`: reads a QR code with the camera, the counterpart of
  `ray-qr`. The camera's picture with a guide, the code's text in
  `ray-scan`, the camera off after a read (or `continuous`), a flashlight
  button where the camera has one, `ray-error` when the camera is denied or
  missing. Its own decoder, no dependencies, where the system has no
  `BarcodeDetector` (Safari, iOS); `decodeQr(imageData)` reads any picture
  and `readFrame()` a photo. In a raylang app on iOS it needs
  `NSCameraUsageDescription` in `[app.plist]`.

### Changed

- `ray-number-input`: a tap on + or − with a finger no longer focuses the
  field, so the phone's keyboard does not open; a mouse still focuses it.

### Fixed

- `ray-drawer` stayed behind the iOS keyboard: a bottom sheet with fields
  (`position="bottom"`) showed only its header once a field took focus. Its
  bottom edge now rises with the keyboard (the sheet gets shorter and its
  body scrolls), and a side drawer ends above it.

## [0.42.0] - 2026-12-06

### Added

- `--ray-bottom-nav-icon-size` and `--ray-bottom-nav-icon-stroke` set the
  size (1.375rem) and stroke (1.75) of `ray-bottom-nav`'s icons; they were
  fixed inside the component. The stroke reaches the system's bar too.

### Fixed

- `configure({ defaults })` now also reaches the elements already on the
  page. The ones written in the HTML connect when the components are defined,
  before the app's module can call it, so they kept the components' own
  defaults (a field stayed at `size="sm"`). A newer default replaces an older
  one where it was applied; an attribute or a property set still wins.
- `ray-textarea autosize` showed a single line, whatever its `rows`, when it
  got its value while hidden (in a section shown later): it measured the
  text with nothing laid out. It now keeps the rows' height until it can
  measure, and fits again (in the next frame) when it shows or its width
  changes.
- `ray-bottom-nav native`: the system's tab bar stayed on screen, with taps
  that did nothing, after the app loaded another page; and a
  `<ray-bottom-nav native hidden>` there did not take it away. Leaving the
  page now removes it (and coming back from the page cache shows it again),
  and a native bar hidden from the start removes the one an earlier page
  left.
- `ray-bottom-nav native` drew every tab of the system's bar with the
  icon's filled version, selected or not (the system uses one image for
  both), so an icon that has one (`home`) stayed solid among line icons. It
  now sends the line version, with the page's stroke instead of the SVG's 2,
  so the two bars match. `native-icon` still picks a system symbol.

## [0.41.0] - 2026-12-06

### Added

- On a touch screen (`pointer: coarse`) `ray-button`, `ray-icon-button`,
  `ray-checkbox`, `ray-switch` and `ray-radio` take taps in a 44px area
  around them when they are smaller (a `size="xs"` icon button, a
  checkbox's box), without growing or moving anything. The size is the new
  token `--ray-touch-target`.
- The Mobile guide (`MOBILE.md`, mobile.html on the site): mobile first,
  what the components do on a phone, the viewport meta, and the sizes,
  spacing and layout to use; and a "Phones" section in `llms.txt`.
- `ray-elements check` warns about a viewport meta with `maximum-scale`
  under 2 or `user-scalable=no` (rule `viewport-zoom`): they block pinch
  zoom.
- RAYLANG.md and `llms.txt` say when a component uses the system's control
  by itself (`auto`), as an option (`native`) or always, with a table of
  the components.

### Changed

- `ray-mode-input`'s system menu is `native`, the name `ray-menu` uses for
  the same thing. `native-menu` still works and is deprecated.

### Fixed

- iOS no longer zooms the page into a focused field: on a touch screen
  (`pointer: coarse`) the text typed in `ray-input`, `ray-textarea`,
  `ray-number-input`, `ray-combobox`, `ray-tags-input`, `ray-color-input`
  (and the inputs built on `ray-input`) and in `ray-command-palette` is at
  least 16px, whatever the field's `size`. The label, the box and the
  desktop are unchanged.
- `ray-menu`'s reference said its `native` menu was desktop only; it opens
  as the system's menu on a phone too (raylang 1.27.120+), and the summary
  now mentions it.

## [0.40.0] - 2026-12-04

### Added

- `ray-toaster` keeps clear of a `full_content` window's title bar at the
  top (`--ray-titlebar-height`, set by `enableRaylang()`), and
  `--ray-toaster-offset` (a CSS length) moves it further from its edge,
  past an app's own top or bottom bar.
- `ray-command-palette` results that depend on what is typed (a
  calculation, a search in the program): a `ray-query` event
  (`detail.query`) on every keystroke, and `always: true` on an action
  lists it whatever the query, before the matches. Assigning `actions`
  again (now or when an answer arrives) keeps the active action active.

### Changed

- The color conversion code (`definePrimary`'s color math) is no longer in
  every bundle: `core.js` only needed it to restore a stored custom primary on
  load, and `definePrimary()` now stores the worked-out shades, so restoring
  them needs no color math. A component alone is about 1.7 KB gzip smaller
  (`ray-qr`: 12.9 → 11.2 KB; `ray-button` + `ray-icon`: 11.7 → 9.9 KB).
  A custom primary stored by an older version is not restored once (the page
  shows the default primary until `definePrimary()` runs again).

### Fixed

- The raylang examples (README of the `elements` package, RAYLANG.md,
  `bridge.ray`, the command palette and path input pages) looped with
  `for e in ui.events()`, which does not compile (`ui.events()` is a
  channel); they now loop on `ui.next_event()`.
- The `ray-icon` page says that `setIcons()`, `iconNames()`,
  `iconAliases()` and `getIcon()` come from `@raylang/elements/core`, not
  from the `icon` subpath.
- The text form controls give `value === ""` until something is typed or
  chosen, created by code or in markup, as their `string` type says (they
  gave `undefined`): `ray-input`, `ray-search`, `ray-password-input`,
  `ray-path-input`, `ray-mode-input`, `ray-textarea`, `ray-select`,
  `ray-date-picker`, `ray-color-input`, `ray-color-picker`,
  `ray-radio-group` and `ray-segmented-control`. A radio group with none
  checked still submits nothing. (`ray-avatar-picker` keeps `null` and
  `ray-combobox` its `string | string[]`.)
- Secondary text on a filled field reaches WCAG AA in the light scheme: an
  unselected `ray-segmented-control` label on its track over `--ray-muted`
  gave 4.4:1 (and 4.3:1 on a darker app background). `--ray-muted-foreground`
  is a step darker in light (`#686f76` → `#616970`); dark is unchanged.
  The token checks measure it on a field over each surface
  (`"muted-foreground on field over muted"`: a translucent background can
  now be measured over a given surface).

## [0.39.0] - 2026-12-04

### Fixed

- Modern CSS colors are read everywhere the library converts a color:
  `oklch()`, `oklab()`, `lab()`, `lch()`, `color(display-p3 …)`,
  `color-mix()` in any space and relative colors, as well as `light-dark()`,
  `currentcolor` and `var()` against the element. `definePrimary("oklch(…)")`
  threw "is not a CSS color"; a theme whose background or primary was one of
  them left the window's colors and the native tab bar's accent unset in a
  raylang app; `ray-color-picker` rejected them. A wide-gamut color is
  clipped to sRGB, which is what the shades and the native colors use.
  `parseColorValue` keeps the alpha of any format now.
- `withAlpha()` returned a wrong color for a modern one without saying so:
  it took the numbers of `oklch(62.8% 0.2577 29.23)` as rgb and gave
  `rgba(0.628, 0.2577, 29.23, …)`. It reads any CSS color now, and a string
  that is not a color throws a `TypeError` instead of turning black.
  `chartTheme()` gives `#rrggbb` or `rgba()` for every token, also one
  overridden with a modern color, which chart libraries such as Chart.js do
  not parse.

## [0.38.1] - 2026-12-04

### Fixed

- `ray-bottom-nav native` left the system's tab bar in the system's blue
  in the light theme with a primary whose color there is a `color-mix()`
  (teal, among others): the color parser (`definePrimary`, the window and
  accent colors) did not read the `color(srgb r g b)` a computed
  `color-mix()` gives.
- `ray-bottom-nav native` could show both bars, with the system's ignoring
  taps, when the page changed the bar (its labels, its value) while the first
  `tab_bar` call was on its way, as a page that translates itself at start
  does. That call now finishes the switch whenever what it sent is still
  current; and hiding the bar meanwhile takes the system's away.

## [0.38.0] - 2026-12-04

### Changed

- `ray-bottom-nav native`: the system's tab bar marks the selected tab in the
  color the current item has on the page (the bar's `color`, or the theme's
  primary) instead of the system's blue, and again when the theme changes. It
  is the app's accent while the bar shows (on iOS, also the alerts and the
  bar buttons); the app's default comes back when it goes. It needs a shell
  of raylang 1.27.122 or later. The bridge gains the `accent` operation
  (`ui.set_accent`) and the host `setAccent(color)`.
- `elements/bridge`: `Native` has a new field, `accent` (`system()` fills
  it; a fake of your own needs it).

## [0.37.0] - 2026-12-03

### Added

- `ray-bottom-nav native`: in a raylang app on a phone, the system's tab bar
  (iOS `UITabBar`, Android Material's navigation bar) takes the bar's place,
  with its items, labels, badges and disabled state. An item's new
  `native-icon` names the system's icon (`sf:house.fill`); its own icon is
  drawn as an image for the systems that do not read that. A tap clicks the
  item, so `value`, `change`, links and actions work the same; where there is
  no system bar, the page's shows. The bridge gains the `tab_bar` operation
  and turns the `"tab"` event into the page's `ray-elements:tab`.

### Changed

- `ray-bottom-nav glass` is a plain translucent material now: the bar's tint
  and a blur, without the imitation of the iOS Liquid Glass (the light top
  edge, the sheen). Apple's own material, where WebKit exposes it, and the
  solid bar with less transparency stay. For the system's bar in a raylang
  app on a phone, use `native`.
- `elements/bridge`: `Native` has two new fields, `tab_bar` and `mount`
  (`system()` fills them; a fake of your own needs them).

### Removed

- `ray-bottom-nav`: pressing an item no longer swells the bar and turns the
  bubble into a lens (the `data-pressed` state is gone).

## [0.36.0] - 2026-12-03

### Added

- `ray-share-button`: shares a link or a text the best way there is. In a
  raylang app on a phone, the system share sheet (`ui.share`, raylang
  1.27.120; files too on iOS); in a browser with one, the browser's sheet;
  else it copies the text and the link and says "Copied". Empty, it is a
  square button with the new `share` icon and shares the page's address;
  `ray-share` says what happened. `share()` and `copyText()` in the core do
  the same from code. `elements/bridge` adds the `share` operation and
  `Native.share`.

- Haptics, opt-in, in a raylang app: with `enableRaylang({ haptics: true })`
  or `setHaptics(true)`, `ray-switch` taps as it flips and
  `ray-segmented-control` and a stepped `ray-slider` (40 steps or fewer; a
  finer one only at its ends) tick on a change; `haptic(kind)` plays one
  from the app's code (at most one of a kind every 50 ms). `elements/bridge`
  adds the `haptic` operation (`ui.haptic`) and `Native.haptic`. Off by
  default; nothing happens in a browser.

- The system's "reduce transparency" reaches the page in a raylang app
  (macOS, iOS, Windows; WebKit has no `prefers-reduced-transparency`):
  `elements/bridge` says it in `hello` and again when it changes, and
  `enableRaylang()` marks `:root` with `data-ray-reduce-transparency` and
  `--ray-reduce-transparency: 1`. With it, or the browser's
  `prefers-reduced-transparency`, dialog backdrops lose their blur and the
  `ray-carousel` buttons and `ray-bottom-nav glass` turn solid. Components
  of your own use `reducedTransparency(rules)` from the core styles.
- In a raylang app on a phone, `confirmDialog()` asks with the system's
  alert and `ray-menu native` opens the system's menu (iOS 17.4+), at the
  point pressed for a context menu or under the trigger otherwise
  (raylang 1.27.120: `ui.confirm` and `ui.popup_menu_at` on iOS and
  Android). With an older shell the page still asks with its own dialog
  and menu.

### Changed

- `elements` needs raylang 1.27.120. The bridge's `Native.popup` takes the
  point where a phone anchors the menu: `fn(window, x, y, items)`, with
  `-1, -1` for none; a custom `Native` that sets `popup` adds the two
  arguments. The page's `host.popupMenu(items, { x, y })` sends it.
- `elements/bridge`'s `Native` has four new fields, `reduce_transparency`,
  `haptic`, `share` and `windows` (the pages that said hello); `system()` fills them.

## [0.35.0] - 2026-12-01

### Added

- `ray-statusbar` `size`: xs (22px), sm (24px, the default), md (28px)
  and lg (32px, with a larger text); the items' padding and icons follow.

### Changed

- `ray-blockquote` has no colored edge on its start side: the tint, the
  border (outline) and the quote mark set it apart. `hide-edge` is gone
  with it (there is no edge to hide).
- `ray-carousel`: the previous/next buttons are translucent at rest (the
  slide shows through, with a light blur) and turn solid on hover and
  keyboard focus.

### Fixed

- `ray-slider`: the filled part reaches the track's edge, as in
  `ray-progress`, instead of sitting inside the border ring and looking
  thinner than the empty part.

## [0.34.0] - 2026-12-01

### Changed

- Surfaces by role, second batch: `ray-table striped` and the
  `ray-image-crop` stage use `--ray-field` (a veil: the stripes now show in
  light, where 60% of muted was barely there), and the chips of a filled
  `ray-tags-input` or multiple `ray-combobox` take `--ray-raised`, a step
  above the field instead of melting into it. The stepper, attachment,
  empty-state and kbd fills stay muted: they are small fills that must
  stand out.
- `ray-tooltip` in dark: a raised gray (`--ray-raised`) with light text
  instead of a white slab, which glared on the dark page. Light keeps the
  inverted slab.

## [0.33.0] - 2026-11-30

### Added

- A `--ray-inset` token: a panel set into a card, a dialog or an
  example (a settings list, a checkout's steps, a sidebar of links), a
  step darker than the card in dark (#181818 on #1f1f1f) so it reads as
  nested; the subtle step in light.
- A `--ray-field` token: the background of a filled field, a veil (4 %
  black in light, 5 % white in dark) so it is one quiet step above
  whatever it sits on: the page, `--ray-subtle`, a card or a dialog.
- `ray-separator` `icon` and a default slot: an icon of the registry, or
  any content (a `ray-icon`, an avatar, a "Show more" button), in the
  middle of a horizontal rule, alone or with the label (icon, slot,
  label).

### Changed

- Surfaces by role (**Looks different**, mostly in dark, where
  `--ray-muted` is the border's own gray and made large areas a light
  slab):
  - on `--ray-field`: `ray-search`, the filled variant of the text
    fields (`ray-input variant="filled"` and the rest), the search of
    `ray-command-palette` and the track of `ray-segmented-control`. A
    filled field inside a filled card no longer vanishes.
  - on `--ray-subtle`: `ray-statusbar`, `ray-card variant="filled"` and
    the drop zone of `ray-file-upload`.
- `ray-toggle variant="outline"` in dark: **Looks different:** a pressed
  toggle's border mixes 40 % of its color instead of 65 %; with
  `color="gray"` it was a near-white edge.

### Fixed

- `ray-toggle-group` (and any `ray-button-group` of toggles): a toggle
  turned off by a click no longer covers its pressed neighbor's colored
  border (it kept the focus, which put it on top). From the keyboard the
  focused one still comes on top, so its ring shows.
- `ray-scroll-area` in dark: the edge shadows that tell there is more to
  scroll were the foreground at 14 %, white there, so they lightened the
  edge; they are black now (32 %) and shade it as in light. Both themes
  are softer: light goes from 14 % to 8 % of the foreground.

## [0.32.0] - 2026-11-30

### Added

- A `--ray-subtle` token: a quiet surface a step from the page, the same
  step in both themes (the value of `--ray-sidebar`), for a card's head,
  a band, a panel's footer or a doc tab bar. `--ray-muted` stays for
  filled inputs, tiles and chips, which stand out on it. The site uses it
  for the catalog cards' previews, the alternate bands and the example
  bars.

### Changed

- Dark theme: **Looks different:** hovers and focus are quieter.
  `--ray-accent` in dark is a 6 % white veil instead of `dark-6`, the
  border's own color: about 1.15:1 on the page and on a card, the step the
  light theme has (1.11:1), instead of 1.36:1. Menu items, nav links,
  close buttons, table sort headers and the pill tabs take it; the default
  `ray-tabs` and `ray-accordion` hovers take it in dark instead of
  `--ray-muted`. The light theme does not change.
- `ray-doc-tab` in dark: the open tab is `--ray-muted` with a lighter
  border and a hovered one half of that muted, so a hovered tab no longer
  outshines the open one (as Ray Request had it in its own CSS).
- `ray-accordion` in dark: an open item (contained, filled) and the cards
  of separated are 35 % of muted instead of muted, the border's own gray,
  which made a light slab that swallowed the border; the hover is a step
  above that surface instead of below it.
- `ray-carousel` in dark: a hovered arrow turns a step darker than at rest
  (it read as a lighter blot over the slide).

## [0.31.0] - 2026-11-30

### Added

- `ray-bottom-nav indicator="bubble"`: pressing an item swells the bar a
  little and the bubble past its edges, as a glass lens with a soft rim
  and a faint rainbow fringe; the bubble goes to the pressed item, and the
  release (or a cancelled touch) brings them back. A quick tap shows it
  too: the swell lasts at least 450 ms, and the bubble slides in 450 ms.

### Docs

- The `ray-bottom-nav` examples add the iOS 26 tab bar (floating,
  bubble, overlay, glass, minimize-on-scroll over colored tiles) and a
  phone with every option to try, showing the resulting markup.

## [0.30.0] - 2026-11-30

### Added

- `ray-bottom-nav indicator="bubble"`: the iOS 26 tab bar's mark, a capsule
  behind the current item's icon and label that slides, with a slight
  overshoot, to the next one; the items pack tighter. Tint it with
  `--ray-bottom-nav-bubble`; the `bubble` part styles it.

### Changed

- `ray-bottom-nav variant="floating"` is a capsule (fully rounded ends)
  instead of a rounded rectangle, as the iOS 26 tab bar.

## [0.29.0] - 2026-11-30

### Added

- `ray-bottom-nav overlay`: in a `ray-app-shell`, the bar floats over the
  main content, which scrolls under it and ends above it; with
  `hide-on-scroll` it slides away instead of folding. Any variant.
- `ray-bottom-nav glass`: the iOS Liquid Glass look, translucent, blurred
  and saturated with a light top edge and a sheen, so what scrolls under
  the bar shows through as soft shapes. Pair it with `overlay` (or
  `fixed`); tune it with `--ray-bottom-nav-glass-tint` (24%) and
  `--ray-bottom-nav-glass-blur` (9px). Where WebKit exposes Apple's own
  material (the private `-apple-visual-effect`, in a `WKWebView` whose app
  turns on the system appearance), the bar uses the real Liquid Glass
  instead; elsewhere nothing changes.
- `minimize-on-scroll` now morphs: the bar's width and height ease to the
  pill and back, and the destinations fade in as it opens (no motion with
  `prefers-reduced-motion`).

### Changed

- **Looks different:** `variant="floating"` is again only a rounded bar off
  the edges, opaque and in a row of its own, as before 0.28.0. Floating
  over the content and the translucent look are now their own options,
  `overlay` and `glass`: for the 0.28.0 look, use
  `variant="floating" overlay glass`.

## [0.28.0] - 2026-11-30

### Added

- `ray-bottom-nav minimize-on-scroll` (floating only): while the content
  scrolls down the bar shrinks to a pill with the current destination, as
  the iOS tab bar does, instead of hiding; a tap on the pill or scrolling
  up brings the whole bar back.

### Changed

- **Looks different:** a floating `ray-bottom-nav` (`variant="floating"`)
  is translucent, and in a `ray-app-shell` it floats over the main content,
  which scrolls under it and ends above it (the shell leaves the bar's
  height at the end), instead of taking a row of its own. With
  `hide-on-scroll` it slides away there rather than folding, so the content
  keeps its size. Taps beside the bar reach the content.

## [0.27.5] - 2026-11-30

### Fixed

- `ray-bottom-nav hide-on-scroll` (and `ray-app-bar scroll-behavior="hide"`)
  came back by itself at the end of the content, then hid and came back
  again: folding away grew the scroller, the browser moved the content back
  to keep the end in range, and that read as a scroll up. A move the layout
  makes is no longer a change of direction, and the rubber band past either
  end (iOS) is ignored.

## [0.27.4] - 2026-11-29

### Fixed

- **Looks different:** `ray-menu` opened by a tap or a click marked its
  first item, and a `ray-popover trap-focus` focused its first focusable
  (often a button, lit with a focus ring on iOS) or even its own trigger.
  Like `ray-dialog` in 0.27.3: a menu opened by a pointer now focuses its
  panel and marks no item (the arrows and typeahead then reach the items;
  typeahead from the panel also finds the first item), and a trap-focus
  popover focuses its panel unless its first focusable is a field or it
  has an `[autofocus]` element. From the keyboard both behave as before,
  and a trap-focus popover never focuses its trigger.

## [0.27.3] - 2026-11-29

### Fixed

- **Looks different:** a `ray-dialog` or `ray-drawer` opened by a tap or a
  click focused its first focusable, and WebKit (iOS) lit its focus ring:
  a ring around the first tab or button of every sheet. Opened by a tap or
  a click, it now focuses its panel (no ring; Tab still reaches the
  content), unless the first focusable is a field to type into or there is
  an `[autofocus]` element. Opened from the keyboard, it focuses the first
  focusable, as before. With no focusable content, the panel takes the
  focus instead of the close button.
- **Looks different:** on a phone with `viewport-fit=cover`, `ray-drawer`
  kept clear of no safe area: a bottom drawer that grew to the full height
  (`size="content"` or `"full"`) put its header under the status bar, and
  the others ran under the notch and the home indicator. A drawer now pads
  the screen edges it touches by `env(safe-area-inset-*)` (its background
  still runs under the bars), a bottom drawer stops under the status bar,
  and a floating drawer keeps its gap from them. Off a phone the insets are
  0 and nothing changes (finding #516).

## [0.27.2] - 2026-11-28

### Fixed

- `updateNotification(id, options)` without `autoClose` gave the notice the
  default 4 s, so one shown with `autoClose: false` closed by itself (and
  called its `onClose`). It now keeps the auto-close the notice was shown
  with, and restarts it; pass `autoClose` to change it (finding #513).

## [0.27.1] - 2026-11-27

### Fixed

- In a raylang app on a phone, `confirmDialog()` asked the system and its
  promise was rejected with nothing shown: std/ui has no message dialogs on
  iOS and Android (v1). `elements/bridge` no longer offers `confirm` or
  `popup_menu` there, and the page falls back on its own: `confirmDialog()`
  asks with a `ray-dialog` when the system dialog fails, and `ray-menu
  native` opens its own panel when the system menu fails (finding #507).

## [0.27.0] - 2026-11-25

### Added

- A `--ray-sidebar` token: the app's frame, for `ray-sidebar` and an app's
  own header or status bar, with the AA check of `muted-foreground` on it.
- `--ray-surface`: `ray-dialog`, `ray-drawer` and `ray-card` set it to their
  color, for what paints over them.
- `ray-table`: the parts `th` and `td`, and `column.part` (an extra part name
  for a column's cells: `ray-table::part(mono)`), so page CSS reaches the
  cells; `--ray-table-header-background` and
  `--ray-table-selected-background` (`transparent`: only the checkbox shows
  a selected row) (#497).

### Fixed

- `ray-sidebar` in dark: **Looks different:** its default background is a
  gentler step from the page (`#1c1c1c` on `#141414`, was `#262626`), as in
  light, and its border shows against it again (#494).
- `ray-table` with `sticky-header` in a `ray-dialog`, `ray-drawer` or
  `ray-card`: **Looks different:** the header takes the surface's color
  (`--ray-surface`) instead of the page's, so it no longer shows as a darker
  band in dark (#497).

## [0.26.0] - 2026-11-21

### Fixed

- `elements/bridge` with submenus (`ui.submenu`, raylang 1.27.110): the
  items of a submenu now reach the command palette, grouped under their path
  ("File › Open Recent"), and `run_menu` runs them; `set_menu_item` and
  `set_menu_title` update them too, and a disabled submenu disables its
  items. The submenus themselves are not listed (they emit no event). The
  raylang package now needs raylang 1.27.110 (#474).

## [0.25.0] - 2026-11-20

### Added

- `bridge.set_menu_title(n, tag, title)`: `ui.set_menu_title` (an item's
  text, "Undo" → "Undo Split Clip"), and the page's copy of the menus follows,
  so the command palette shows the new text; `bridge.record_title` records it
  without touching the bar. The raylang package now needs raylang 1.27.103
  (#447).
- What changed, where an upgrade finds it: `CHANGELOG.md` ships in
  `@raylang/elements`, `@raylang/react`, `@raylang/vue` and the raylang
  package, each tag gets a GitHub release with its section, and `llms.txt`
  says so. An entry that changes how an untouched page looks starts with
  **Looks different:** (#448).

## [0.24.0] - 2026-11-19

### Added

- `ray-qr`: a QR code of a text or a link (open on a phone, pair a device,
  set up two-step sign-in), drawn as one SVG path, sharp at any size. Its own
  encoder, no dependencies: versions 1-40, error correction L/M/Q/H (raised
  when it costs no size), numeric, alphanumeric and UTF-8 byte modes, checked
  module for module against python-qrcode and read back with zxing. Dark on
  light whatever the theme; `color`, `background`, `size`, `quiet-zone`; a
  logo in the slot (level H); `toSVG()` and `toPNG()`; `matrix`; `ray-error`
  when the text does not fit. The encoder alone: `qrMatrix` from
  `@raylang/elements/qr`. About 5 KB gzip, only for an app that imports it.

## [0.23.0] - 2026-11-17

### Added

- `ray-slider thumb="cap"` plays as a mixing desk's fader (#444): a click on
  the slot no longer jumps the level, a drag moves the cap from where it is
  (Shift: ten times finer), the wheel steps it, and Shift with an arrow key
  takes ten steps. The native range stays for the keyboard, forms and screen
  readers.
- `default-value` on `ray-slider`: a double click returns to it (a fader's
  0 dB); without it, the `value` attribute.
- `taper="fader"` on `ray-slider` and `ray-meter` (#445): dB on a desk's
  curve (the fourth root of the gain), so the range used to mix gets most of
  the travel (with -60…6, 0 dB at 81 %, -12 at 52 %). Marks, zones and the
  meter's scale follow it, and a meter beside a fader with the same taper
  lines up with its marks. The curve is exported for an app's own controls:
  `taperPosition` and `taperValue` from `@raylang/elements/core`.

## [0.22.1] - 2026-11-16

### Fixed

- `ray-icon-button` and `ray-toggle square`: an icon alone sat about 1 px
  below the center (inline, on a line box that follows the font's metrics);
  it is a block now, centered. **Looks different:** a `ray-icon` there is
  now as big as an `<svg>` (1.15 times the button's font, 16 → 18.5 px in `sm`), so "the icon
  scales with it" holds for both; `--ray-icon-size` or the icon's `size`
  still set it (#438).

## [0.22.0] - 2026-11-15

### Added

- `ray-knob`: a rotary control for a mixer or an effect. Drag up or down to
  turn it (Shift: ten times finer), or the wheel; the arrow keys step it,
  Page Up/Down move a tenth, Home/End go to the ends, a double click returns
  to `default-value`. `scale="log"` for frequencies, `bipolar` for pan (the
  arc grows from 0), `format` for the value's text, sizes and colors.
  Form-associated; the dial is a `role="slider"` with the value's text.

## [0.21.0] - 2026-11-15

### Added

- `ray-meter`: an audio level meter for a mixer's channel strip. Peak and RMS
  in dB, green, yellow and red zones (`warn`, `danger`), a peak hold line
  (`hold`), a clip mark at the top of each bar (`clip`, the `ray-clip`
  event, `resetClip()`), falloff ballistics, one bar per channel
  (`channels`), an optional dB scale (`scale`, `marks`), vertical or
  horizontal. `setLevels(peak, rms)` on every animation frame writes CSS
  variables only, so 60 updates a second cost no render; the meter role's
  value follows a few times a second. `--ray-meter-inset` lines it up with a
  vertical slider of the same height, whose marks carry the numbers.
- `ray-slider orientation="vertical"`: a fader. The minimum is at the bottom,
  the marks run on its left, aligned against the track so the numbers line
  up, and the length is the host's height (`--ray-slider-length`, 12rem).
- `ray-slider` thumbs: `thumb="cap"`, a mixing desk's fader cap (a short,
  wide block with a line at its middle, over a plain slot), and the
  `--ray-slider-thumb-size`, `-length`, `-background`, `-border`, `-radius`
  and `-shadow` variables to draw any other.
- `ray-split fixed="end"`: the end pane has the size (`position`, `min`,
  `max`, `collapsed`, `autosave`) and the start pane takes the rest: an
  inspector docked on the right keeps its width while the middle stretches.
  Keys, drag and right to left follow.

## [0.20.1] - 2026-11-14

### Fixed

- `ray-segmented-control` shows an option's new text, value or `disabled`
  when its `<option>` changes (a page that switches language rewrites them),
  as `ray-select` already did; the buttons are kept when the values stay the
  same, so focus and the indicator do not move.
- The Spanish catalog has an entry of its own, `@raylang/elements/strings/es`:
  import maps that map only a package's exact entries (raylang's
  `ui.import_map`) did not resolve it from the `./strings/*` pattern and the
  page's module failed to load. The file name works too
  (`@raylang/elements/strings/es.js`, now also with a bundler).

## [0.20.0] - 2026-11-14

### Added

- Languages: what the components write themselves (button names, screen
  reader labels, "No matches", "Page 3", validation and file messages, about
  140 texts) comes from a catalog, English by default. `setStrings(es)` sets
  one for every element, `setStrings("es", es)` for those under `lang="es"`
  (and "es-AR"…): an element reads its nearest `lang`, across shadow roots,
  and the elements on the page update at once, also when a `lang` changes.
  Ships with Spanish: `@raylang/elements/strings/es`. Plural forms by
  `Intl.PluralRules`. Each component declares its own texts, so a bundle
  carries only those of what it imports, and its reference lists them.
  Also `getString()`, `stringKeys()`, `langOf()`; for your own components,
  `defineStrings()`, the property option `string: "<key>"` and `this.t()`.
- `ray-dialog` and `ray-drawer`: `close-label`, the close button's name.

### Changed

- The `*-label` properties (`pick-label`, `close-label`, `empty-label`,
  `placeholder` of the search and the date picker…) take their default from
  the catalog, so it follows the language; an attribute or a value set still
  wins. About 60 texts that could not be changed before (the dialogs' ×,
  "Clear", "Increment", "Previous month", "Remove {label}", "Select all
  rows", "No options"…) can now.
- `describeAccept(accept, el)` takes an element for its language.
- `ray-statusbar` and `ray-toaster` keep an `aria-label` the app set; the
  default one follows the language.

## [0.19.1] - 2026-11-13

### Changed

- Docs: `ray-combobox` no longer presents itself as Mantine's TagsInput; it
  points to `ray-tags-input` for free-form tags with suggestions and says why
  on a touch screen (the list has little room above the keyboard).
  `ray-tags-input` takes the "TagsInput" alias and points back to
  `ray-combobox` for a fixed list.

## [0.19.0] - 2026-11-13

### Added

- `ray-avatar-picker`: a profile picture field, the composition of
  `ray-avatar`, `ray-image-crop` and a sheet. "Choose photo" opens the system
  picker (the camera or the photo library on a phone); the image opens
  framed in a circle, in a bottom drawer on a narrow screen and a dialog
  otherwise (`sheet`), and "Use photo" makes the framed part, at
  `output-size` (320), the value: a data URL, or a Blob with
  `output="blob"`. Without a picture the avatar shows the initials of
  `display-name`; with one, "Change photo" and "Remove photo". Cancel leaves
  the value as it was; a file that cannot be decoded shows `failed-label`
  and fires `ray-error`. It takes part in a form under `name` (the data
  URL, or a file `<name>.jpg`), with `required` and reset to the `value`
  attribute. Every text is a property. `edit(file)` opens the sheet on an
  image from elsewhere; `pick()`, `clear()`, `toBlob()`. With `preview`,
  the avatar of a picture is a button that fires a cancelable `ray-preview`
  and, unless the app takes it (`preventDefault()`), shows the picture large
  in a dialog (`showPreview()`). `readonly` hides the buttons and keeps the
  preview; `disabled` turns the preview off too. Events: `input`, `change`,
  `ray-preview`.
- Icons `camera` and `trash`, and the roles `ui.photo` (`camera`),
  `ui.delete` (`trash`) and `ui.confirm` (`check`): the buttons of
  `ray-avatar-picker`.

## [0.18.0] - 2026-11-13

### Added

- `ray-tags-input`: free-form tags with the suggestions in view. What is
  typed becomes a tag on Enter, on a separator (`separators`, a comma by
  default; a pasted "a, b, c" adds three) or when the field is left, so a
  Save button tapped before Enter still gets it. The suggestions (child
  `<option>` elements or `data`) are buttons under the field, filtered as
  you type with case and accents aside, the chosen ones left out, at most
  `suggestions-limit` (6). There is no dropdown: on a phone nothing opens
  over the field when the keyboard comes up, and pressing a suggestion
  while typing keeps the focus in the field, so the keyboard stays up. No
  two tags are the same, case and accents aside; `max` caps them. The value
  is an array, one form entry per tag; `addTag()`, `removeTag()`,
  `commitText()`. Events: `input`, `change` (only when the tags change, not
  while typing).
- Icon role `ui.add` (`plus`): the suggestions of `ray-tags-input`.

## [0.17.1] - 2026-11-12

### Fixed

- Dropdowns, menus, popovers and tooltips are placed inside the part of the
  page the user can see. On a phone with the on-screen keyboard up, that is
  the visual viewport, which is smaller than the window and may be scrolled:
  a `ray-combobox` list used to open over its own field and under the status
  bar. The safe areas (notch, status bar, home indicator) are kept clear.
  When neither side has room, the panel takes the roomier side and its
  height is capped to that room, with scrolling. It is placed again when
  the keyboard opens or closes, and when the page scrolls under it.
- `ray-combobox` shows no expand arrow when it has no options to pick from
  (a `creatable` tag field).
- `ray-segmented-control`: after a font size change, the highlight could
  keep the old size and position, outside the control. A `full-width` row
  keeps its width while its options resize, so the resize observer, which
  watched only the row, did not fire. It now also watches the options.

## [0.17.0] - 2026-11-11

### Added

- `ray-image-crop`: frames an image (a URL, `File` or `Blob`) in a rectangle
  or a circle of any `aspect`, by dragging, pinching, the wheel (a trackpad
  pinch too) or the keyboard (arrows move, `+`/`-`, PageUp/PageDown, Home/End
  zoom, `0` resets), with an optional zoom slider (`zoom-control`). The image
  always covers the frame. `crop` reads or sets the framing as a rectangle in
  pixels of the original; `toBlob()`, `toDataURL()` and `toCanvas()` export
  it at `output-size` in `type` and `quality`. The image is kept as a reduced
  working copy, not decoded at full size for the life of the element.
  Events: `input`, `change`, `ray-load`, `ray-error`.
- `ray-calendar`: `full-width` fills the container. The seven columns share
  its width and the days grow square, up to `--ray-calendar-max-cell`
  (default 1.5 times the size's cell); past that they get wider than tall.
- `ray-calendar`: each day also carries the parts `day-selected`,
  `day-today`, `day-outside` and `day-disabled`. `::part()` takes no
  attribute selector, so before this a `dayState` mark could not leave the
  selected day alone; now `::part(day-taken day-selected)` styles a marked
  day that is selected. The date picker's dropdown exports them. `selected`,
  `today`, `outside` and `disabled` are no longer valid `dayState` names.
- `ray-segmented-control`: `orientation="auto"`, a row that stacks when its
  options at their natural width do not fit in the room its parent gives it,
  and goes back to a row when they fit again. Each option's text is the part
  `label`, and the chosen option also carries the part `control-selected`
  (`::part()` takes no attribute selector).
- `ray-button`: `wrap` breaks a long label into lines and lets the button
  grow from its height.

### Fixed

- `ray-calendar` had a fixed width (seven cells of its size) and overflowed
  a narrower container, a phone column with `size="lg"` or `"xl"` for
  example. It now shrinks with the container, in a grid or flex parent too:
  the columns narrow, the days keep their height, and a long month name is
  cut with an ellipsis. In a container that sizes to its content, such as the
  date picker's dropdown, it keeps its width.
- `ray-segmented-control` and `ray-button` overflowed a container narrower
  than their labels (a 320 px phone, a large text size). Both now stay inside
  it. The segmented control's options shrink and their labels end in an
  ellipsis. The button's label ends in an ellipsis too: it was declared, but
  never applied.

## [0.16.0] - 2026-11-10

### Added

- `ray-notification`: each action takes a `variant` (a button variant,
  default `default`; `filled` marks the main answer), a `color` and a `name`.
  Each action button also has the parts `action-<index>` and, with a name,
  `action-<name>`, so `::part(action-1)` styles one alone (`::part(action)`
  still styles them all). `notify({ action })` takes the same fields.

### Fixed

- `updateNotification(id, { message })` replaced every child of the
  notification, slotted action and icon nodes included; it now replaces only
  the message.

## [0.15.0] - 2026-11-10

### Added

- `ray-select`: `native="auto|always|never"`, as in `ray-date-picker`. On a
  touch screen (`auto`) the native select takes the tap and the system's
  picker is the dropdown; the value, events and shown text follow it.
- `ray-notification` and `notify()`: an action can carry an icon
  (`action: { label, icon }`, `actionIcon`), a name or a node such as a
  `<ray-pulse>`; `actions: [...]` gives several buttons (`ray-action`'s
  `detail.index` says which); the `action` slot takes your own controls.
  Part `actions` wraps them.

### Fixed

- `ray-select`: on iOS a tap opened the component's list and the system's
  picker at once: the host's delegated focus reached the hidden native
  select. Outside `native` mode the model is now inert.
- `ray-icon`: follows `--ray-icon-size`, as the documentation says and as the
  components' own icons do (it always measured 1em); `size` still wins.
- `ray-toaster`: after a modal dialog or drawer opened, a tap outside no
  longer collapsed the expanded stack on a touch screen (moving into the
  overlay and back dropped the document listener). It also leaves any
  overlay that is no longer open, whatever closed it.
- `ray-toaster`: in the collapsed stack, a card behind that is taller than
  the front one fills its clipped box, so its bottom border and corners show
  instead of being cut.

## [0.14.2] - 2026-11-10

### Fixed

- `ray-number-input`: on iOS, a tap on the suffix or on the slack beside the
  number closed the keyboard as it opened (the focus was moved by script and
  the touch's compatibility events took it away). The text field is now the
  whole box, the suffix is drawn over it after the digits and takes no
  pointer events, and the prefix is a label for the field, so a tap anywhere
  focuses it natively.

## [0.14.1] - 2026-11-10

### Fixed

- `ray-number-input`: with a `prefix` or `suffix` the text field kept its
  intrinsic width (about 20 characters), so in a wide field the suffix
  floated mid-way instead of hugging the number.

## [0.14.0] - 2026-11-10

### Changed

- `ray-number-input`: `prefix` and `suffix` are drawn beside the editable
  number (parts `prefix` and `suffix`), hugging it, instead of inside the text
  field: on a phone the number pad could not edit "10 min" and the unit read
  as part of the value. The field holds the digits only; `aria-valuetext`,
  the min/max messages and typed text with the affix are as before.

### Fixed

- `ray-toaster`: the stack starts clear of the notch and the home indicator
  (`env(safe-area-inset-top/bottom)`), like `ray-app-bar` and `ray-bottom-nav`.

## [0.13.0] - 2026-11-09

### Added

- `ray-date-picker` `native`: which picker the trigger opens, the system's
  (`always`), the calendar (`never`) or, by default, the system's on a touch
  screen and the calendar elsewhere.
- `ray-input` `type="time"`, `"date"` and `"datetime-local"`: the browser's
  pickers (the native ones on phones) in a field with label, description,
  error and form value.
- `ray-calendar` `dayState(date)`: a function that marks days with a state;
  the day gets `data-state` and the part `day-<state>`, styleable from
  outside (`::part(day-missed)::after` for a dot), and `refresh()` renders
  the month again. The day buttons' `data-date` is now documented.
- `ray-drawer` `size="content"`: as big as what it holds, up to the
  viewport, with the body scrolling past that: a bottom sheet.
- `ray-elements check` finds the icons of `setIcons(ICONS)` when `ICONS` is
  an object literal of the file or imported from a local module, not only
  those written inline in the call.

### Fixed

- `ray-date-picker`: a date picked in the native date input (the system's
  picker on a phone, which a form's previous/next keys could reach beside
  the calendar) was not the field's value and fired no `change`; and the
  two pickers competed on a phone. The native input now sets the value like
  a calendar pick, stays out of the focus order while the calendar is the
  picker, and is the picker on touch screens.
- `ray-toaster` with `position="top-center"` or `"bottom-center"` took half
  the width on a phone: the `-center` rule's `left: 50%` outlived the phone
  layout's full width.

## [0.12.0] - 2026-11-08

### Added

- `ray-input` and `ray-textarea`: `highlightAt(x, y)` and the
  `ray-highlight-hover` event (the range under the pointer and the box of
  the line of it, null on leaving), so an app can put its own popover over a
  highlighted range without reaching into the text layer.
- `ray-popover` and `ray-menu`: `anchor` (an element, a DOMRect or a
  function returning one) places the panel against something other than the
  trigger: a text range, the pointer.

### Fixed

- `ray-menu`, `ray-popover`: an `open = false` right after `open = true` (or
  the reverse) was undone when the popover's late `toggle` event re-committed
  the earlier state; the menu reappeared, anchored to the trigger, and kept
  the focus. The newer value now wins.
- `ray-menu` with `context`: a press on the trigger area outside the open
  menu did not close it, since the trigger is excused from light dismiss;
  for a context menu the trigger is the whole area it serves, so there it
  closes like a system context menu.

## [0.11.0] - 2026-11-07

### Added

- `ray-pulse`: an indeterminate wait indicator softer than `ray-spinner`, up
  to five circles that breathe or ripple. Four presets (`variant`: `cluster`,
  `breathe`, `ripple`, `dots`) overridden one knob at a time by `count`,
  `shape`, `fade` and `direction`; cycle, opacity floor, start scale and
  phase stagger come from `--ray-pulse-*` custom properties.

## [0.10.0] - 2026-10-30

### Added

- `ray-input` and `ray-textarea` parts `suggestion-label`,
  `suggestion-detail` and `suggestion-description`: the pieces of an inline
  suggestion, styleable from outside.
- `bridge.rename_menu(n, old, new)`: `ui.rename_menu`, recorded for the page,
  so the command palette lists the items under the new title and a later
  `replace_menu` with it replaces that menu instead of adding a second one;
  `bridge.record_rename` records it without touching the bar. The package now
  needs raylang 1.27.81 (`ui.rename_menu`).

### Fixed

- An inline suggestion's description is in the interface font, not the
  label's mono one: it sat inside the label (whose text it also joined).

## [0.9.0] - 2026-10-25

### Added

- `ray-command-palette` `navigate-label`, `run-label` and `close-label`: the
  words of its keyboard hint, which were fixed in English.
- `ray-menu` fires a cancelable `ray-request-open` (`{ event }`) before its
  trigger opens it, ahead of reading the items: the place to fill items that
  depend on what was clicked. A native context menu read them in the same
  `contextmenu` as the app's own listener, so it could show the previous
  click's items.
- `ray-code` `verbatim`: shows and copies the text exactly as given, with
  its common indentation and blank first and last lines, for data such as
  a response body or a log.
- `ray-tabs` `size` (`xs` to `xl`, `sm` by default): the height, font size
  and padding of its tabs, for a compact tab bar without restyling each
  `ray-tab` from outside.
- `ray-tabs` with more tabs than width says so: the edge that hides tabs
  fades out, a vertical wheel scrolls the list sideways, and the selected
  tab scrolls into view when `value` changes. The host carries
  `data-overflow-start` / `data-overflow-end` to style it further. Before,
  the list scrolled with no sign, and with a mouse without a trackpad the
  hidden tabs were reachable only from the keyboard.
- `ray-sidebar` `collapse="offcanvas"`: collapsed on a wide screen, the
  sidebar leaves no width and drops out of the tab order instead of
  becoming an icon rail (`collapse="icon"`, the default). Its docs now say
  what it is for (navigation) and what to use for content such as a tree
  of documents (a `ray-split` pane).
- `ray-sidebar` `resizable`: on a wide screen its inner edge is a
  separator that drags, or arrow-keys, the width between `min-width` and
  `max-width` (px), with `ray-resize` after each change and `autosave` to
  keep it.
- `ray-menu-item` `type="checkbox"` and `type="radio"` (with `name`), and
  `checked`: choosing one toggles it, or checks it and unchecks the other
  radio items of its group, before `ray-select`; it shows a check mark,
  with the `menuitemcheckbox`/`menuitemradio` roles, and the native menu
  shows the mark too.
- `ray-command-palette` actions take `prefix`: text or a node of any width
  before the label (a colored HTTP method, a status), where `icon` is a
  small square.
- `ray-tab` `count`: a small number after the label (`"3"`, `"99+"`),
  lighter than a `ray-badge`, for tab bars where a pill per tab does not
  fit.
- `ray-doc-tabs` + `ray-doc-tab`: the tabs of open documents over one
  shared panel (`panel`, WAI-ARIA tabs). Each tab has an icon or tag slot,
  its name, and a × (or, with `dirty`, an unsaved dot that turns into the ×
  under the pointer); the ×, a middle click or Delete fire
  `ray-request-close` and the app removes the tab. The tab that takes the
  closed one's place is selected and, if the closed tab had the focus,
  focused. An `end` slot holds a new-tab button; too many tabs scroll
  sideways like `ray-tabs`.
- `ray-mode-input`: a text field with a menu of modes on one side; choosing
  a mode applies its attributes to the field (`type`, `placeholder`,
  `pattern`…), so one control says what a value is and the value (text or
  a file, € or $, by name or ID). Modes come from `<option>` children
  (`data-set-<attribute>`) or `options`; `ray-mode-change` is cancelable;
  the menu is native with `native-menu`. Everything else is `ray-input`.
- EXTENDING.md: putting a ray-element, such as a `ray-menu`, in your
  component's shadow root.
- `highlight` on `ray-input` and `ray-textarea`: a function from the text
  to ranges (`{ start, end, kind?, title? }`) painted in a layer behind it,
  in step with typing and with values set from script; `kind: "error"` is
  red with a wavy underline, other kinds are styled with
  `::part(highlight-<kind>)`, and a range's `title` is the tooltip over
  it. `refreshHighlight()` runs it again when what it marks changes (the
  `{{variables}}` an app defines, say).
- EXTENDING.md: why a sheet pushed into a component's
  `adoptedStyleSheets` disappears, and what to use instead.
- `complete` on `ray-input` and `ray-textarea`: inline suggestions over
  free text. A function of the text and the caret returns the part a
  suggestion replaces and the suggestions (`{ from, to, items }`, or a
  promise of it); a list opens under that part (arrows, Enter or Tab,
  Escape, Ctrl+Space to ask), the chosen value replaces it as an undoable
  edit, and `ray-complete` follows. The field is a combobox for assistive
  technology. `ray-combobox` still picks a value from a list; this
  completes a fragment inside the text.

### Changed

- `ray-split` `autosave` also keeps whether the start pane is collapsed
  (by the divider or by script), not only its size: a hidden side panel
  stays hidden after a reload. A saved state wins over the `collapsed`
  attribute.

### Fixed

- `ray-icon-button` gives its host the square's width, so an `auto` grid
  track or a shrink-to-fit box sizes it without relying on the inner
  button's flex basis (an app saw it measure 0 in WebKit). A width set on
  the element still wins.

## [0.8.0] - 2026-10-19

### Added

- Icons with a direction: under `dir="rtl"` the roles that point along the
  text (`ui.next`, `ui.previous`, `ui.first`, `ui.last`, `ui.disclosure`,
  `ui.separator`) are drawn mirrored, the built-in glyph or the app's own
  (pagination, date-picker, breadcrumbs, nav-link, whose open chevron turns
  the other way). `<ray-icon mirror>` does it for an icon of yours (a back
  arrow).
- Keyboard and pointer right to left. Arrow keys follow the reading
  direction (ArrowLeft is forward under `dir="rtl"`) in tabs, radio groups,
  the segmented control, toggle groups, the calendar, the carousel and the
  split. The split drags and sizes its start pane on the right, the carousel
  scrolls toward the left with its next button there, `ray-scroll-area`'s
  shadows, `scrollToEnd()` and `ray-reach-end` (`edge: "left"`) follow, and
  the slider's fill and marks and `ray-indicator`'s `start`/`end` positions
  mirror. The
  color picker stays as it is: a color space is a picture, not text.
- `isRtl(el)` and `inlineKey(key, el)`, for components of your own.
- Right to left in the docs: a README section and the `llms.txt` rules,
  and an **RTL** button on the site that shows every example with
  `dir="rtl"` (remembered; the site around them stays left to right).
- `start`/`end` values for the attributes that name a side, following the
  writing direction: `ray-checkbox`/`ray-switch` `label-position`,
  `ray-accordion` `chevron-position`, `ray-separator` `label-position`,
  `ray-timeline` `align`, `ray-drawer` `position`, `ray-sidebar` `side`
  (its border and its narrow-screen drawer) and `ray-toaster` `position`
  (`top-start`, `bottom-end`…). `left` and `right` stay sides of the
  screen, whatever the direction; `ray-stepper` `icon-position` is now
  `start` (`left` still works).

### Changed

- The components' CSS uses logical properties (`inset-inline-start`,
  `padding-inline-end`, `text-align: start`…) instead of left and right, the
  first step toward right-to-left support: under `dir="rtl"` paddings,
  labels, the switch's thumb, vertical tabs, select and search adornments and
  the like mirror. Nothing changes left to right. Still physical: the
  `left`/`right` values of the attributes that name a side (see the
  `start`/`end` values below) and the color picker. `ray-code` always lays
  code out left to right.
- Floating panels align `-start`/`-end` with the writing direction: under
  `dir="rtl"` a `bottom-start` popover, menu, select, combobox or
  date-picker panel lines up with the right edge of its trigger, and a
  context menu opens to the left of the pointer. The sides (`top`, `bottom`,
  `left`, `right`) stay sides of the screen; nothing changes left to right.
- The defaults that named a side are logical: `end` for `label-position`,
  `chevron-position` and `ray-drawer` `position`, `start` for
  `ray-sidebar` `side`, `ray-timeline` `align` and `ray-stepper`
  `icon-position`, `bottom-end` for `ray-toaster`. Left to right they look
  the same; code that read the default (`drawer.position === "right"`) sees
  the new name. Right to left, a drawer opens from the left, notifications
  stack bottom left and a sidebar's drawer slides in from the right.
- `build` rejects physical CSS in the components unless the line is marked
  `/* physical */`, gradients toward a side included.

### Fixed

- A parent `ray-nav-link` draws its chevron (the icon was never
  painted into the link, rendered after the template).

## [0.7.0] - 2026-10-18

### Added

- `IconName`, the type of icon names: the default set (and `"none"`) for
  completion, any other name still valid. `ray-icon`'s `name` and the `icon`
  of `ray-alert`, `ray-blockquote`, `ray-bottom-nav-item`, `ray-notification`
  and `ray-timeline-item` take it, in TypeScript and in the React and Vue
  wrappers; the VS Code data suggests the names (and the scale of an open
  `size`). The list is generated from the registry, so it cannot drift.
- Filled icons, for a state: `<ray-icon name="star" filled>` draws the
  filled version, or the outline one when there is none. Built in for `user`,
  `info`, `circle-check`, `alert-triangle`, `circle-x`, `folder`, `bell`,
  `star`, `settings`, `home` and `message-circle`; an app adds its own with
  `setIcons({ "name:filled": … })`. `getIcon(name, { filled })`,
  `iconNames({ filled: true })`, and `data-ray-icon-filled` for
  `paintIcons()` in your own components. The current item of a
  `ray-bottom-nav` draws its icon filled.
- `ray-step-dots` `value-text` and `done-text`: the announced text in the
  page's language (`value-text="Asalto {step} de {count}"`), numbers formatted
  with Intl; it was always English ("Round 4 of 12").
- The icon gallery finds icons by what they are for ("favorite" finds `star`,
  "warning" `alert-triangle`), and `llms.txt` lists the icons with a filled
  version (and now `quote`, which it missed).
- Icon roles: the components draw `ui.close`, `ui.remove`, `ui.clear`,
  `ui.expand`, `ui.next`, `ui.checked`… instead of glyph names. Each role
  draws its glyph until the app registers the role, so `setIcons({ close: … })`
  still changes every × and `setIcons({ "ui.remove": … })` only the chips'.
  `iconAliases()` lists them; `llms.txt` too.
- `ray-elements check` warns (`no-filled-icon`) when `filled` is on an icon
  without a filled version; it reads `"name:filled"` keys in `setIcons()`.

### Changed

- `ray-elements check` reports an unregistered icon (`unknown-icon`) in every
  attribute that takes an icon name, not only in `ray-icon`'s `name`.

## [0.6.0] - 2026-10-17

### Added

- `size` of `ray-button`, `ray-icon-button` and `ray-toggle` takes any CSS
  length besides xs…xl; the font, the padding and the icon follow.
  `<ray-icon-button size="5.5rem" radius="full" variant="gradient">` is the big
  main action of a phone screen (start, pause, record).
- `ray-number-input format="duration"`: the value is seconds, shown and typed
  as m:ss (h:mm:ss when min or max reaches an hour; a plain number is
  seconds), with an `aria-valuetext` such as "3 minutes, 15 seconds" in the
  page's language. The form still gets the seconds. `formatDuration`,
  `parseDuration` and `durationText` are exported beside `formatNumber`.
- `ray-ring-progress`: progress as a ring, with the default slot in the
  middle (a countdown's clock, a goal). `value` of `max`, `color`, `size`
  (xs…xl or a length: the diameter), `thickness`, `round-caps`, `show-value`;
  indeterminate without a value; announced as a progressbar.
- `ray-radio-card`: a radio drawn as a card (title, detail, icon, more
  content), in a `ray-radio-group` like a `ray-radio`: arrow keys, the form,
  `required` and `disabled` come from the group, and cards and radios can be
  mixed. Put the cards in a `ray-grid` for columns; `hide-indicator` leaves
  the border and the background alone to show the choice.
- `ray-step-dots`: a row of dots, one per step (done, current, to do), for
  rounds, onboarding pages or a quiz. `count` and `value` (the current step,
  0-based), `color`, `size`, `align`; announced as a progressbar with
  `label` as the step's name ("Round 4 of 12").

## [0.5.2] - 2026-10-17

### Added

- `ray-elements check`, a checker of the markup that uses ray-elements, in
  `@raylang/elements` (`npx ray-elements check src/`; in a raylang app, `node
  node_modules/@raylang/elements/check/cli.js check assets/`) and as
  `@raylang/elements/check` (`checkMarkup()`). It reads HTML, Vue, Svelte,
  Astro, JSX and TSX against the installed version's `custom-elements.json`
  and icons, and reports unknown elements, attributes, slots and events,
  invalid values, `disabled="false"`, unregistered icons, icon buttons
  without a label and literal colors, with a suggestion; JSON output for
  tools and agents. `llms.txt` tells agents to run it.

### Fixed

- `custom-elements.json` and `vscode.html-custom-data.json` list the
  attributes a component inherits from `FieldControl` and `Floating`
  (`ray-number-input` lacked `label`, `name`, `required`…), as the types
  already did.
- They also list the attributes that only set the initial value: `checked`
  on `ray-checkbox` and `ray-switch`, `value` on `ray-checkbox-group` and
  `ray-combobox` (marked `initial = true` in `component.toml`); the API pages
  and `llms-full.txt` say so instead of "property only".
- `ray-radio`: `checked` can be set, as on a native radio (`radio.checked =
  true` makes it the group's value, without events); it was read-only, so
  `<RayRadio checked>` in React 19 threw. Its `checked` attribute, which marks
  the group's initial value, is in the manifests too.
- The bottom navigation's example: its app bar hid on scroll with
  `scroll-behavior="hide"`, not `scroll="hide"` (found by `ray-elements
  check`). The `ray-icon` reference says that `name="none"` draws a blank.

## [0.5.1] - 2026-10-16

### Added

- Docs for AI agents: `llms.txt` (the rules for using the components, and a
  link to each one's API as Markdown, `components/<name>.md`) and
  `llms-full.txt` (the whole reference in one file: components, tokens, icon
  names, the core's types), on the site and in `@raylang/elements` (so also in
  a raylang app's `node_modules/`). Generated from `site/llms.md` and the
  components' metadata.

## [0.5.0] - 2026-10-12

### Removed

- `@raylang/vue`: the `RayDs` alias of the plugin (deprecated in 0.4.0); use
  `RayElements`.

### Changed

- The `elements` raylang package, the tools and `examples/starter`,
  `desktop-app` and `lean-app` need raylang 1.27.48.
- `enableRaylang()` tints the title bar for a chosen theme (light or dark) in
  a `full_content` window too, so the window's appearance follows the theme.
  Before 1.27.48 a title bar color made that bar opaque.

## [0.4.1] - 2026-10-12

### Fixed

- `ray-input` (and `ray-password-input`, `ray-search`) and `ray-number-input`:
  Enter submits the form, as in a native field. Their `<input>` lives in a
  shadow root, so the browser's implicit submission never reached the form.
  The HTML rule: a click on the first submit button (`ray-button
  type="submit"` included; nothing when it is disabled), or, without one, a
  submit when the form has a single text field.
- `base.css` defines `.ray-muted` (secondary text), which the starter already
  used.
- `examples/starter`, `desktop-app` and `lean-app` ask for raylang 1.27.44,
  the first with `[web] package`; `lean-app`'s Add button shows its icon
  (`slot="left"`, not `start`).

## [0.4.0] - 2026-10-11

### Changed

- `@raylang/vue`: the plugin is `RayElements` (`import RayElements from
  "@raylang/vue"; app.use(RayElements)`). `RayDs`, the 0.3.0 name, stays as a
  deprecated alias until 0.5.0.

## [0.3.0] - 2026-10-11

The first public release, under its final name: the project is **ray-elements**
(formerly ray-ds), the npm packages are `@raylang/elements`, `@raylang/react` and
`@raylang/vue`, and the raylang package is `elements` (`elements/bridge`). The
bridge protocol key and the page event are `ray-elements` and
`ray-elements:menu`.

### Components (68)

- **Buttons:** button, button group, icon button, toggle, toggle group.
- **Inputs:** input, number input, password input, search, textarea, select,
  combobox (searchable, multiple, creatable), checkbox and checkbox group,
  radio group, switch, segmented control, slider, date picker and calendar,
  color picker and color input, file upload, path input.
- **Navigation:** tabs, nav link, sidebar, bottom nav, breadcrumbs, stepper,
  pagination.
- **Overlays:** dialog (the modal, with `confirmDialog()`), drawer, popover,
  tooltip, menu (also as a context menu), command palette.
- **Data display:** icon, badge, avatar, indicator, blockquote, code
  (pluggable highlighter), kbd, accordion, table, stat, carousel, timeline,
  attachment.
- **Feedback:** alert, spinner, progress, empty state, skeleton,
  notifications (`notify()`).
- **Layout:** app shell, app bar, stack, group, grid, container, center,
  scroll area, card, separator, split, status bar, aspect ratio.
- **Theme:** theme toggle.

### Foundations

- Design tokens in `tokens.toml` → `dist/tokens.css` and `tokens.json`:
  palette, light and dark themes, primary color, spacing, radius, shadows,
  motion, charts; contrast checked at build time (AA).
- Runtime theming: `setTheme()`, `setPrimary()`, `definePrimary()` with any
  CSS color, `chartTheme()` for chart libraries.
- `RayElement`, `FormControl`, `FieldControl` and `Floating` base classes for
  components of your own; an icon registry (`setIcons()`).

### Integrations

- `@raylang/elements`, `@raylang/react` and `@raylang/vue` packages (not yet on
  npm): typed (`.d.ts`), `custom-elements.json`, VS Code HTML data, React
  wrappers and Vue wrappers with `v-model`. Each names its source (repository,
  directory, issues) and publishes with public access; the repository's
  `repository` and `homepage` live in `ray-elements.toml`.
- Only what you use: `@raylang/elements/<name>` (one component and what it
  uses) and `@raylang/elements/core` (the API alone); `@raylang/react` and
  `@raylang/vue` are a module per component with `sideEffects: false`, so a
  bundle keeps the wrappers it imports and their elements (a button with an
  icon: 9.5 KB gzip instead of 94 KB). `examples/lean-app` does it in a raylang
  app: per-component modules, and a dialog loaded on first open. `tests/packages` checks it with esbuild,
  and compiles the generated declarations with `tsc`.
- The `release` workflow, on a version tag: the raylang package to its
  repository (`git subtree split`), the npm packages (`NPM_TOKEN` or trusted
  publishing, with provenance from a public repository) and the site.
- Tools: `tools/run.sh add` copies components (and what they
  need) into an app; `wrap` generates types and React/Vue wrappers for an
  app's own components.

### raylang

- A native bridge between the page and a raylang program: `elements/bridge`
  (`bridge.handle(e)` in the app's event loop) and `enableRaylang()` in the
  page (`core/raylang.js`). Components ask a host registry (`core/host.js`),
  never the bridge, and keep their web behavior without one.
- With it: `ray-file-upload native` opens the system file dialog and gives
  paths (`paths`), `ray-path-input` gets a Browse… button for a file, a
  folder or a save target, `confirmDialog()` asks with the system dialog,
  `ray-menu native` opens as the system's context menu, and
  `ray-command-palette native-menus` lists and runs the app's menu bar
  (declared with `bridge.menu`; `bridge.route` gives the app the menu event).
- The window: in a `full_content` window `ray-app-shell` turns its header
  into the title bar (room for the window buttons, drags the window;
  `dragRegion()` for any element), the window's background and title bar
  follow the theme, and `trackEdits(form)` shows unsaved changes.
- An "In a raylang app" section on the pages of the components that use the
  bridge, and `examples/desktop-app`, a folder browser that uses all of it.
- The raylang package `elements` (raylang 1.27.44 or later): it carries
  `@raylang/elements` as published (`elements/web`, `[web] package`), and the
  app's pages import it by its npm name, as with a bundler
  (`import "@raylang/elements/button"`): raylang serves it at
  `ray://app/node_modules/@raylang/elements/` with an import map, under
  `ray run` and in a native binary, and links it into the app's
  `node_modules/` so the editor resolves the imports with their types;
  `examples/starter` is the smallest app with it. It is published to its own
  repository, `github.com/ray-language/elements` (`git+https://…/elements@v0.3.0`),
  split out of `elements/` with its history on every version tag.

### Docs site

- A page per component with live examples, their code in HTML, React and
  Vue, and the API generated from `component.toml`; a catalog with
  thumbnails, ⌘K search, guides and the foundations page.
- `tools/run.sh site` writes the site ready to publish, with a
  404 page.

[0.3.0]: https://github.com/ray-language/ray-elements/releases/tag/v0.3.0
