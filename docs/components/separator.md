# Separator

A horizontal or vertical rule, optionally with a label, an icon or any content in the middle (Mantine's Divider).

Import: `import "@raylang/elements/separator";` · Category: Layout

## `<ray-separator>` (RaySeparator, extends RayElement)

Properties:

- `orientation`: `horizontal` | `vertical`, default `horizontal`, reflects. Direction of the rule.
- `label`: string, reflects. Text in the middle of a horizontal rule.
- `icon`: string, reflects. An icon of the registry in the middle of a horizontal rule, alone or before the label ("star", "calendar").
- `labelPosition` (attribute `label-position`): `start` | `center` | `end` | `left` | `right`, default `center`, reflects. Where the label sits: start/end follow the writing direction; left/right are sides of the screen.
- `size`: `xs` | `sm` | `md` | `lg` | `xl`, default `xs`, reflects. Thickness (1–5px).
- `variant`: `solid` | `dashed` | `dotted`, default `solid`, reflects. Line style.

Slots:

- (default): Any content in the middle of a horizontal rule (a ray-icon, an avatar, a "Show more" button), between the icon and the label.

Parts (`::part()`):

- `icon`: The icon.
- `line`: The rule without label.
- `label`: The rule with a label, an icon or content in the middle.

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.38.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<div style="display: grid; gap: 1rem">
  <ray-separator></ray-separator>
  <ray-separator label="Or continue with"></ray-separator>
  <ray-separator label="Start" label-position="start" variant="dashed"></ray-separator>
  <ray-separator icon="star"></ray-separator>
  <ray-separator icon="calendar" label="Today" label-position="start"></ray-separator>
  <ray-separator><ray-button size="xs" variant="default" radius="full">Show 12 more</ray-button></ray-separator>
  <div class="demo-row">Files <ray-separator orientation="vertical"></ray-separator> Edit <ray-separator orientation="vertical"></ray-separator> View</div>
</div>
```
