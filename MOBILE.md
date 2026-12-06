# Mobile first

Build the phone layout first and widen it from there. A phone is the
tightest case: one column, a finger instead of a pointer, an on-screen
keyboard, a notch and a home indicator. A layout that works there grows into
a desktop one by adding columns; a desktop layout squeezed into a phone
rarely works.

ray-elements does part of this by itself; this page says what, and what is
left to your page.

## What the components already do

- **No zoom into a focused field.** iOS zooms the page into a field whose
  text is under 16px. On a touch screen (`pointer: coarse`) the text typed in
  `ray-input`, `ray-textarea`, `ray-number-input`, `ray-combobox`,
  `ray-tags-input`, `ray-color-input`, the inputs built on `ray-input` and
  `ray-command-palette` is at least 16px, whatever the field's `size`. With a
  mouse the field keeps its size.
- **Touch targets of 44px.** On a touch screen `ray-button`,
  `ray-icon-button`, `ray-checkbox`, `ray-switch` and `ray-radio` take taps
  in `--ray-touch-target` (44px, Apple's minimum) around them when they are
  smaller, without growing: a `size="xs"` icon button still looks like one.
- **The frame switches by itself.** `ray-app-shell` takes a phone layout
  below its `breakpoint` (48em, measured on the shell): one column, the
  `ray-sidebar` becomes a drawer, and its `bottom` slot (a `ray-bottom-nav`)
  shows.
- **Grids are mobile-first.** `<ray-grid cols="1 sm:2 lg:4">` is one column,
  then two from `sm`, four from `lg`, measured on the grid itself.
- **Safe areas.** `ray-app-bar`, `ray-bottom-nav`, `ray-drawer` and
  `ray-toaster` keep clear of the notch and the home indicator (with
  `viewport-fit=cover`, below).
- **The keyboard.** iOS lays the on-screen keyboard over the page without
  resizing it, so whatever is fixed to the bottom ends up behind it. While
  it shows, ray-elements sets `--ray-keyboard-inset` on `<html>` (how much of
  the bottom it covers, measured with `visualViewport`), and `ray-drawer`
  uses it: a bottom sheet with fields rises with the keyboard, a side drawer
  ends above it. Android resizes the page instead, so there the variable
  stays unset and nothing needs to move.

## The page

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

- **Never `maximum-scale=1` or `user-scalable=no`.** They were the usual
  cure for the zoom into a field, which the components no longer need, and
  they take pinch zoom away from the people who need it (WCAG 1.4.4).
  `ray-elements check` warns about them.
- `viewport-fit=cover` lets the page draw under the notch; the components
  above pad themselves. A fixed bar of your own pads with
  `env(safe-area-inset-top, 0px)` (or `-bottom`, `-left`, `-right`).
- Full height is `100dvh`, not `100vh`: on a phone `100vh` is the height with
  the browser's bars hidden, so the bottom of the page starts under them.
- Load `base.css`: among other defaults it stops iOS from enlarging the text
  when the phone turns (`text-size-adjust: 100%`).

## Sizes

The defaults (`size="sm"`) fit a phone; the touch areas above make them easy
to tap. Use a larger size where a thumb does the main work:

| Where | Size |
|---|---|
| The main action of a screen (Save, Pay, Continue) | `size="md"` or `lg`, `full-width` |
| Form fields | the default `sm`; `md` in a form that is the whole screen |
| Icon buttons in a bar | the default `sm` (36px, a 44px target) |
| Secondary, dense controls (a table's row actions) | `xs`, kept apart (below) |

Text: body copy at `--ray-font-size-md` (16px); `sm` (14px) for secondary
text; `xs` (12px) only for captions and badges, never for something to read
at length.

## Spacing

| Between | Token |
|---|---|
| The screen's edge and the content | `--ray-space-md` (16px) on a phone, `--ray-space-xl` (32px) from `md` |
| Fields of a form, cards of a list | `--ray-space-md` (`<ray-stack gap="md">`) |
| Groups of a form, sections of a screen | `--ray-space-xl` |
| Two tappable controls side by side | at least `--ray-space-2` (8px) |

Controls that touch (a button group of icon buttons) share their touch areas;
keep `xs` controls in a row at least 8px apart so a tap lands where it is
meant to.

## Layout

Write the phone's CSS first and add to it with `min-width` media queries,
never the other way round. Custom properties cannot be used inside `@media`,
so the breakpoints are written as their values (`xs` 36em, `sm` 48em, `md`
62em, `lg` 75em, `xl` 88em; also in `tokens.json`):

```css
.page { padding: var(--ray-space-md); }
.fields { display: grid; gap: var(--ray-space-md); }

@media (min-width: 48em) {
  .page { padding: var(--ray-space-xl); }
  .fields { grid-template-columns: 1fr 1fr; }
}
```

- One column on a phone: `ray-stack`, or `ray-grid` with `cols="1 sm:2"`.
- Navigation: a `ray-sidebar` in the shell's `navbar` slot (a drawer on a
  phone) and, for three to five main destinations, a `ray-bottom-nav` in its
  `bottom` slot.
- A sheet from the bottom: `<ray-drawer position="bottom" size="content">`.
- A phone has no hover: never put an action only behind `:hover`, and give
  every tooltip's content another way to be seen.

## Fields on a phone

The keyboard follows the field: `type="email"`, `type="tel"`, `type="url"`
and `type="number"` choose it, `inputmode` refines it (`numeric`, `decimal`),
`enterkeyhint` labels its Enter key (`next`, `search`, `done`, `send`), and
`autocomplete` (`email`, `name`, `one-time-code`…) fills the field from what
the phone knows:

```html
<ray-input label="Email" type="email" autocomplete="email" enterkeyhint="next"></ray-input>
<ray-input label="Code" inputmode="numeric" autocomplete="one-time-code" enterkeyhint="done"></ray-input>
```

A quantity a finger changes (0 to 20 services, guests) is
`<ray-number-input controls="sides">`: − and + beside the value, big enough
to hit, and a tap steps without opening the keyboard. The default stacked
arrows are for a mouse.

To read a code (a gift card, a ticket), `<ray-qr-scanner>` uses the camera
of the page; in a raylang app on iOS it needs `NSCameraUsageDescription` in
`[app.plist]`. Always offer typing the code too.

A text field of your own (not a ray-elements one) needs the 16px itself:
`font-size: max(16px, 1em)`.

A bar or panel of your own fixed to the bottom, with a field in it (a chat's
composer), rises over the keyboard with the same variable:

```css
.composer { position: fixed; inset-inline: 0; bottom: var(--ray-keyboard-inset, 0px); }
```

## A checklist

- The viewport meta above, without `maximum-scale` or `user-scalable`.
- Tried at 360px wide: no horizontal scroll, nothing cut off.
- Nothing only on hover.
- Fixed bars of your own clear of the safe areas; heights in `dvh`.
- `ray-elements check` passes.
