# Notification

Toasts: notify(), updateNotification(), hideNotification(), clearNotifications(); shown in a ray-toaster (a polite live region in the top layer). ray-notification is usable on its own.

Import: `import "@raylang/elements/notification";` · Category: Feedback

## `<ray-notification>` (RayNotification, extends RayElement)

notify({ id, title, message, color, icon, loading, autoClose (ms, default 4000; false = stays), closable, withBorder, onClose }) returns its id. A color adds a status icon in that color: green/teal a check, red/pink an error, yellow/orange a warning, others info. The status icon and the loader are 1.5rem with a 1.5 stroke; set --ray-notification-icon-size and --ray-notification-icon-stroke to change them.

Properties:

- `label`: string. Title.
- `color`: string, reflects. Status color: tints the status icon (and a slotted icon's circle).
- `icon`: `IconName`. Status icon from the registry (default: from the color); "none" for no icon.
- `loading`: boolean, reflects. Shows a spinner (notify() does not auto-close it).
- `hideClose` (attribute `hide-close`): boolean, reflects. No close button.
- `withBorder` (attribute `with-border`): boolean, reflects. Draws a border.
- `actionLabel` (attribute `action-label`): string. Text of an action button (e.g. "Undo"); pressing it fires ray-action.
- `actionIcon` (property only): `string | Node | undefined`. Before the action's text: an icon name, or a node (a <ray-pulse> while an alarm rings).
- `actions` (property only): `{ label: string; icon?: string | Node; variant?: "default" | "filled" | "light" | "outline" | "subtle" | "transparent"; color?: string; name?: string }[] | undefined`. Several action buttons (e.g. "Taken" and "Snooze"); replaces actionLabel. Each takes a button variant (default "default"; "filled" marks the main answer), a color (default the notification's) and a name (adds the part action-<name>). Pressing one fires ray-action with its index.

Events:

- `ray-close`: The close button was pressed.
- `ray-action`: An action button was pressed; detail.index says which (notify() runs its onClick and closes it).

Slots:

- (default): Message.
- `action`: Your own action controls (ray-button…), beside the close button, after the action buttons.
- `icon`: Your own icon, in a colored circle (replaces the status icon).

Parts (`::part()`):

- `actions`: The row of action buttons and the action slot.
- `action`: Each action button. Each also has the part action-<index> (action-0, action-1…) and, with a name, action-<name>, to style one alone.
- `status-icon`: The status icon.

## `<ray-toaster>` (RayToaster, extends RayElement)

Created by notify() when missing; add one yourself to choose its position. A stack (newest in front, older ones peeking behind) that spreads into a list on hover or keyboard focus; on touch screens a tap expands it, a tap outside collapses it, and a sideways swipe dismisses a toast. Auto-close pauses while expanded. Full width on phones. It keeps clear of the safe-area insets and, at the top, of a full_content window's title bar (--ray-titlebar-height); --ray-toaster-offset (a CSS length, on the toaster or an ancestor) moves it further from its edge, past an app's own top or bottom bar.

Properties:

- `position`: `bottom-end` | `bottom-start` | `bottom-center` | `top-end` | `top-start` | `top-center` | `bottom-right` | `bottom-left` | `top-right` | `top-left`, default `bottom-end`, reflects. Corner of the stack: -start/-end follow the writing direction; -left/-right are sides of the screen.
- `limit`: number, default `5`. Maximum kept; the oldest go first.
- `visible`: number, default `3`. Toasts shown in the collapsed stack (the rest wait, hidden).
- `expand`: boolean, reflects. Always expanded: a list instead of a stack.
- `gap`: number, default `12`. Pixels between toasts when expanded.

Methods and properties:

- `expanded: boolean`: Whether the stack is spread out (set it to expand or collapse it).
- `layout(): void`: Places the toasts again (done automatically on changes).
- `raise(): void`: Brings the stack above everything else in the top layer.

Exports (from `@raylang/elements/notification` and `@raylang/elements`):

- `function notify(options?: NotifyOptions): string`: Shows a notification; returns its id.
- `function updateNotification(id: string, options?: NotifyOptions): boolean`: Changes a shown notification and restarts its auto-close. Without autoClose it keeps the one it was shown with (autoClose: false stays).
- `function hideNotification(id: string): boolean`: Removes a notification.
- `function clearNotifications(): void`: Removes every notification.
- `function statusIcon(color: string): string`: The status icon a color gets: circle-check, circle-x, alert-triangle or info.

Types:

- `{ label: string; icon?: string | Node; variant?: "default" | "filled" | "light" | "outline" | "subtle" | "transparent"; color?: string; name?: string; onClick?: () => void }`: An action button of notify(): its text, an icon name or a node before it, its variant (default "default"; "filled" for the main answer) and color, a name (the part action-<name>), and what pressing it runs (the notification closes).
- `{ id?: string; title?: string; message?: string; color?: string; icon?: string; loading?: boolean; autoClose?: number | false; closable?: boolean; withBorder?: boolean; action?: NotifyAction; actions?: NotifyAction[]; onClose?: () => void }`: Options of notify() and updateNotification().

Texts (`setStrings`; English):

- `notification.close`: Close notification
- `notification.region`: Notifications

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.43.1.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<div class="demo-row">
  <ray-button id="demo-notify" variant="default">Notify</ray-button>
  <ray-button id="demo-notify-undo" variant="default">With an action</ray-button>
  <ray-button id="demo-notify-load" variant="default">Loading → done</ray-button>
  <ray-button id="demo-notify-error" variant="light" color="red">Error</ray-button>
</div>
<div style="display: grid; gap: 0.75rem; max-width: 24rem">
  <ray-notification label="Build finished" color="green" with-border>ray-remote 0.4.1 is ready to publish.</ray-notification>
  <ray-notification label="Build failed" color="red" with-border>type error at 12:5: 'f' expects 2 argument(s)</ray-notification>
  <ray-notification label="Certificate expires soon" color="yellow" with-border>update.json is signed with a key that expires in 7 days.</ray-notification>
  <ray-notification label="New version" color="blue" with-border>ray 0.9 is available.</ray-notification>
  <ray-notification label="Uploading" loading hide-close with-border>bundle-macos-arm64.zip</ray-notification>
  <ray-notification label="Event created" action-label="Undo" with-border>Sunday, December 3 at 9:00 AM</ray-notification>
</div>
<p style="margin: 0.75rem 0 0; color: var(--ray-muted-foreground); font-size: var(--ray-font-size-sm)">Several toasts stack; hover (or tap, on touch screens) to spread them. Swipe one sideways to dismiss it.</p>
<script type="module">
  import { notify, updateNotification } from "@raylang/elements/notification";
  document.getElementById("demo-notify").addEventListener("click", () =>
    notify({ title: "Saved", message: "Your changes are on disk." }));
  document.getElementById("demo-notify-undo").addEventListener("click", () =>
    notify({ title: "Event created", message: "Sunday, December 3 at 9:00 AM", action: { label: "Undo", onClick: () => notify({ message: "Event removed." }) } }));
  document.getElementById("demo-notify-load").addEventListener("click", () => {
    const id = notify({ title: "Deploying", message: "Uploading the bundle…", loading: true, closable: false });
    setTimeout(() => updateNotification(id, { title: "Deployed", message: "ray-remote 0.4.1 is live.", loading: false, color: "green", closable: true }), 1500);
  });
  document.getElementById("demo-notify-error").addEventListener("click", () =>
    notify({ title: "Build failed", message: "type error at 12:5: 'f' expects 2 argument(s)", color: "red", autoClose: false }));
</script>
```
