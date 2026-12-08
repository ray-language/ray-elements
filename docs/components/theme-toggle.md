# Theme toggle

Icon button that cycles the document theme: system, light, dark.

Import: `import "@raylang/elements/theme-toggle";` · Category: Theme

## `<ray-theme-toggle>` (RayThemeToggle, extends RayElement)

Properties:

- `size`: `xs` | `sm` | `md` | `lg` | `xl`, default `sm`, reflects. Control height.

Events:

- `ray-theme-change` (detail `{ theme: "light" | "dark" | "system"; resolved: "light" | "dark"; primary: string | null }`): Fired on the document root by setTheme(); detail: { theme, resolved, primary }.

Parts (`::part()`):

- `button`: The inner button.

Texts (`setStrings`; English):

- `theme-toggle.system`: System theme
- `theme-toggle.light`: Light theme
- `theme-toggle.dark`: Dark theme
- `theme-toggle.switch`: {theme} (switch to {next})
- `theme-toggle.to-system`: system
- `theme-toggle.to-light`: light
- `theme-toggle.to-dark`: dark

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.46.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<div class="demo-caption">Sizes</div>
<div class="demo-row">
  <ray-theme-toggle size="xs"></ray-theme-toggle>
  <ray-theme-toggle></ray-theme-toggle>
  <ray-theme-toggle size="md"></ray-theme-toggle>
  <ray-theme-toggle size="lg"></ray-theme-toggle>
</div>

<div class="demo-caption">In an app's header, beside the other actions</div>
<div class="demo-tt-header">
  <strong>ray-remote</strong>
  <span class="demo-tt-spacer"></span>
  <ray-icon-button label="Notifications" color="gray"><ray-icon name="bell"></ray-icon></ray-icon-button>
  <ray-icon-button label="Settings" color="gray"><ray-icon name="settings"></ray-icon></ray-icon-button>
  <ray-theme-toggle class="demo-tt-quiet"></ray-theme-toggle>
</div>
<p class="demo-muted">Quiet, without its border: <code>ray-theme-toggle::part(button) { border-color: transparent; }</code>. Each click goes system → light → dark.</p>

<div class="demo-caption">A settings row: the same choice spelled out, kept in sync</div>
<div class="demo-tt-setting">
  <div>
    <div>Appearance</div>
    <span class="demo-muted" id="demo-tt-readout">Follows the system</span>
  </div>
  <ray-segmented-control id="demo-tt-choice" size="sm" aria-label="Appearance">
    <option value="system">System</option>
    <option value="light">Light</option>
    <option value="dark">Dark</option>
  </ray-segmented-control>
  <ray-theme-toggle></ray-theme-toggle>
</div>
<p class="demo-muted"><code>setTheme(value)</code> on change, and <code>onThemeChange()</code> to follow the toggle (and the system, while it is the choice).</p>

<div class="demo-caption">A theme for one panel: setTheme(theme, { el })</div>
<div class="demo-grid">
  <div class="demo-tt-panel" data-theme="light" id="demo-tt-panel">
    <ray-group justify="space-between">
      <strong>Preview</strong>
      <ray-badge variant="light" id="demo-tt-panel-badge">light</ray-badge>
    </ray-group>
    <ray-switch label="Notifications" checked></ray-switch>
    <ray-group>
      <ray-button size="xs">Save</ray-button>
      <ray-button size="xs" variant="default" id="demo-tt-flip">Flip this panel</ray-button>
    </ray-group>
  </div>
  <p class="demo-muted">The panel carries its own <code>data-theme</code>: it keeps its scheme whatever the page shows (an email preview, a print view, a chart exported in light). <code>persist: false</code> is the default off the document root, so the page's choice is not touched.</p>
</div>

<style>
  .demo-tt-header { display: flex; align-items: center; gap: var(--ray-space-1); padding: var(--ray-space-2) var(--ray-space-3); background: var(--ray-subtle); border: 1px solid var(--ray-border); border-radius: var(--ray-radius-md); }
  .demo-tt-spacer { flex: 1; }
  .demo-tt-quiet::part(button) { border-color: transparent; }
  .demo-tt-setting { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ray-space-3); padding: var(--ray-space-3) var(--ray-space-4); background: var(--ray-inset); border: 1px solid var(--ray-border); border-radius: var(--ray-radius-md); }
  .demo-tt-setting > div:first-child { flex: 1; display: grid; gap: 0.125rem; min-width: 10rem; }
  .demo-tt-panel { display: grid; gap: var(--ray-space-3); padding: var(--ray-space-4); color: var(--ray-foreground); background: var(--ray-card); border: 1px solid var(--ray-border); border-radius: var(--ray-radius-md); }
</style>

<script type="module">
  import { getTheme, setTheme, resolvedTheme, onThemeChange } from "@raylang/elements/core";

  // The settings row: the segmented control sets the theme; the toggle and
  // the system move it back.
  const choice = document.getElementById("demo-tt-choice");
  const readout = document.getElementById("demo-tt-readout");
  const sync = () => {
    const theme = getTheme();
    choice.value = theme;
    readout.textContent = theme === "system" ? `Follows the system (now ${resolvedTheme()})` : `Always ${theme}`;
  };
  choice.addEventListener("change", () => setTheme(choice.value));
  onThemeChange(sync);
  sync();

  // One panel with its own theme.
  const panel = document.getElementById("demo-tt-panel");
  const badge = document.getElementById("demo-tt-panel-badge");
  document.getElementById("demo-tt-flip").addEventListener("click", () => {
    const next = getTheme(panel) === "dark" ? "light" : "dark";
    setTheme(next, { el: panel });
    badge.textContent = next;
  });
</script>
```
