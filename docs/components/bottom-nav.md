# Bottom nav

The bottom navigation of a phone app (Material's navigation bar, the iOS tab bar): three to five destinations with an icon, a label and a badge, the current one marked by a pill. Links or a value; an action button in the middle; hides on scroll. Icons are 1.375rem with a 1.75 stroke; set --ray-bottom-nav-icon-size and --ray-bottom-nav-icon-stroke to change them (the stroke reaches the system's bar too).

Import: `import "@raylang/elements/bottom-nav";` · Category: Navigation

## `<ray-bottom-nav>` (RayBottomNav, extends RayElement)

With href items it marks the link to this page (aria-current="page"); without, it is a control (value, change). Clear of the home indicator (safe-area inset). In a ray-app-shell, put it in the bottom slot.

Properties:

- `value`: string, reflects. The current destination (an item's value, else its href, else its label).
- `label`: string, default `Main` (text `bottom-nav.label`). Accessible name of the navigation.
- `labels`: `always` | `active` | `never`, default `always`, reflects. Which labels show (the others stay for assistive technology).
- `indicator`: `pill` | `line` | `bubble` | `none`, default `pill`, reflects. How the current destination is marked besides its color. pill: behind its icon (Material); line: under it; bubble: a capsule behind its icon and label that slides to the next one, with the items packed tighter (pair it with variant="floating" and glass). Tint the bubble with --ray-bottom-nav-bubble.
- `activeIcon` (attribute `active-icon`): `auto` | `filled` | `line`, default `auto`, reflects. The current destination's icon. auto: its filled version only when every destination's icon has one (home, settings… or yours, setIcons({ "name:filled": … })), so the bar never mixes outline and filled; filled: the filled version whenever it has one; line: always the outline, like the system's bar (native).
- `color`: string, reflects. A palette color or any CSS color for the current item and the action (default: primary).
- `variant`: `default` | `floating`, default `default`, reflects. default: a bar across the bottom; floating: a capsule off the edges. Combine with overlay, glass and minimize-on-scroll.
- `hideOnScroll` (attribute `hide-on-scroll`): boolean, reflects. Slides away while the content scrolls down, back on the way up. Over the content (fixed, the window's scroll, or overlay in a ray-app-shell) it slides down; in the flow it folds and gives its room to the content.
- `minimizeOnScroll` (attribute `minimize-on-scroll`): boolean, reflects. Floating only: while the content scrolls down it shrinks to a pill with the current destination (no labels) instead of hiding; a tap on the pill or scrolling up brings the whole bar back. Takes precedence over hide-on-scroll. The bar morphs to the pill and back (no motion with prefers-reduced-motion).
- `overlay`: boolean, reflects. In a ray-app-shell: floats over the main content, which scrolls under it and ends above it (the shell leaves the bar's height at the end), instead of taking a row. Taps beside the bar reach the content. Pair it with glass to see the content through the bar.
- `glass`: boolean, reflects. Translucent, blurred and saturated (backdrop-filter): what scrolls under the bar shows through as soft shapes. A plain material, not an imitation of a system's; for the system's own bar in a raylang app on a phone, use native. Use it with overlay or fixed. Tune it with --ray-bottom-nav-glass-tint (how much of the bar color, 24%) and --ray-bottom-nav-glass-blur (9px). Where WebKit exposes Apple's own material (the private -apple-visual-effect, in a WKWebView with the system appearance on), it uses the real one instead. With less transparency asked for (the system's setting) the bar turns solid.
- `fixed`: boolean, reflects. Pinned to the bottom of the window (outside a shell).
- `native`: boolean, reflects. In a raylang app on a phone (core/raylang.js; a shell of raylang 1.27.120+, and on Android [android] material = true), the system's tab bar shows instead of this one: up to 5 items, their labels, badges (a dot as •), disabled state and icons (native-icon first, else the item's icon drawn as an image: its line version, with the page's stroke, since the system uses one image for the selected tab and the rest and marks the selected one by color); the selected tab in the current item's color (color, or the theme's primary; raylang 1.27.122+), which is the app's accent while the bar shows. A tap there clicks the item, so value, change, links and actions work as here. Where the system has no bar (a desktop, a browser, an older shell) this one shows. hidden removes the system's bar too, and so does leaving the page. The system's bar outlives a page loaded in the same window: a page with no bar of its own takes it away with <ray-bottom-nav native hidden>.
- `scrollTarget` (attribute `scroll-target`): string. A selector of the element whose scrolling it follows (default: its shell's, else the window).

Events:

- `change`: The user picked another destination (read value).
- `ray-select` (detail `{ value: string }`): An action item was pressed.

Slots:

- (default): ray-bottom-nav-item elements (3 to 5).

Parts (`::part()`):

- `nav`: The <nav>.
- `bubble`: The capsule behind the current item (indicator="bubble").

Methods and properties:

- `readonly items: RayBottomNavItem[]`: The items, in order.

Vue `v-model`: `value` (updated on change).

## `<ray-bottom-nav-item>` (RayBottomNavItem, extends RayElement)

A link with href, else a button. The badge is read with the label ("Messages, 3").

Properties:

- `value`: string, reflects. Its value (default: its href, else its label).
- `label`: string. The label.
- `icon`: `IconName`. An icon of the registry; on the current item, its filled version as the bar's active-icon says (or put one in the icon slot: yours, as it is).
- `href`: string, reflects. Makes it a link.
- `badge`: string. A count or a short text on the icon.
- `dot`: boolean, reflects. A dot on the icon (something new).
- `active`: boolean, reflects. Set by the bar: the current destination.
- `disabled`: boolean, reflects. Not interactive.
- `action`: boolean, reflects. A raised round button ("New"): it fires ray-select on the bar, it is not a destination.
- `nativeIcon` (attribute `native-icon`): string. With the bar's native: the icon of the system's tab bar, as raylang reads it: "sf:house.fill" (an SF Symbol, Apple's systems), "ray://app/icons/home.png" (an image the app mounted), a file path, or several joined by | (the first the system reads wins). The item's icon, drawn as an image, comes after it, so Android shows that one.

Slots:

- `icon`: A custom icon (a ray-icon, an svg, an avatar).

Parts (`::part()`):

- `item`: The link or button.
- `indicator`: The pill behind the icon.
- `badge`: The badge.
- `label`: The label.

Texts (`setStrings`; English):

- `bottom-nav.label`: Main
- `bottom-nav.badge`: {label}, {badge}
- `bottom-nav.dot`: {label}, new

## In a raylang app

With `native` and [the native bridge](https://elements.raylang.dev/raylang.html#using-the-bridge), a phone app shows the system's tab bar instead of this one: the real `UITabBar` on iOS, Material's navigation bar on Android. Its items, labels, badges and disabled state go there; a tap clicks the item, so `value`, `change`, links and action items work as they do here.

```html
<ray-bottom-nav native>
  <ray-bottom-nav-item value="home" label="Home" icon="home" native-icon="sf:house.fill"></ray-bottom-nav-item>
  <ray-bottom-nav-item value="inbox" label="Inbox" icon="inbox" native-icon="sf:tray.fill" badge="3"></ray-bottom-nav-item>
  <ray-bottom-nav-item value="you" label="You" icon="user" native-icon="sf:person.crop.circle.fill"></ray-bottom-nav-item>
</ray-bottom-nav>
```

`native-icon` is the icon as the system reads it: an SF Symbol (`sf:house.fill`), an image the app mounted (`ray://app/icons/home.png`), or several joined by `|`. The item's `icon` is drawn as an image too and goes after it, so a system that does not read SF Symbols (Android) shows your icon. The system paints them, and the selected tab takes the color the current item has here (the bar's `color`, or the theme's primary), again whenever the theme changes. That color is the app's accent (`ui.set_accent`), so on iOS the system's alerts and bar buttons take it too; when the system bar goes away, the app's default (`[app] accent` in `ray.toml`) comes back. Coloring the selected tab needs a shell of raylang 1.27.122 or later; an older one keeps the system's.

The system bar holds up to five items. It needs a shell generated by raylang 1.27.120 or later, and on Android `[android] material = true` in `ray.toml`. Where there is no system bar (a desktop, a browser, an older shell), this one shows as usual. On iOS the system adds its height to `env(safe-area-inset-bottom)`, which the page already pads with. `hidden`, removing the element or leaving the page takes the system bar away. A bar the shell keeps across pages (a page loaded in the same window) is taken away by a page with `<ray-bottom-nav native hidden>`, for one that has no bar of its own.

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.45.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<div class="demo-caption">Patterns (tap the destinations; scroll the last two)</div>
<div class="demo-phones">
  <figure class="demo-phone-fig">
    <div class="demo-phone">
      <ray-app-shell style="height: 100%">
        <ray-center class="demo-phone-screen"><ray-stack align="center" gap="2"><span class="demo-phone-big" data-bn-out="demo-bn-1">Home</span><span class="demo-muted">value · change</span></ray-stack></ray-center>
        <ray-bottom-nav slot="bottom" id="demo-bn-1" value="home">
          <ray-bottom-nav-item value="home" label="Home" icon="home"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="search" label="Search" icon="search"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="messages" label="Messages" icon="message-circle" badge="3"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="profile" label="Profile" icon="user" dot></ray-bottom-nav-item>
        </ray-bottom-nav>
      </ray-app-shell>
    </div>
    <figcaption>The pill, a count and a dot</figcaption>
  </figure>

  <figure class="demo-phone-fig">
    <div class="demo-phone">
      <ray-app-shell style="height: 100%">
        <ray-center class="demo-phone-screen"><ray-stack align="center" gap="2"><span class="demo-phone-big" data-bn-out="demo-bn-2">Today</span><span class="demo-muted">labels="active" · indicator="line"</span></ray-stack></ray-center>
        <ray-bottom-nav slot="bottom" id="demo-bn-2" value="today" labels="active" indicator="line" color="teal">
          <ray-bottom-nav-item value="today" label="Today" icon="calendar"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="files" label="Files" icon="folder"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="photos" label="Photos" icon="image"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="saved" label="Saved" icon="star" badge="12"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="settings" label="Settings" icon="settings"></ray-bottom-nav-item>
        </ray-bottom-nav>
      </ray-app-shell>
    </div>
    <figcaption>Five destinations, only the current label, a teal line</figcaption>
  </figure>

  <figure class="demo-phone-fig">
    <div class="demo-phone">
      <ray-app-shell style="height: 100%">
        <ray-center class="demo-phone-screen"><ray-stack align="center" gap="2"><span class="demo-phone-big" data-bn-out="demo-bn-3">Feed</span><span class="demo-muted" id="demo-bn-3-act">The + fires ray-select</span></ray-stack></ray-center>
        <ray-bottom-nav slot="bottom" id="demo-bn-3" value="feed" variant="floating" color="violet">
          <ray-bottom-nav-item value="feed" label="Feed" icon="home"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="explore" label="Explore" icon="search"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="post" label="Post" icon="plus" action></ray-bottom-nav-item>
          <ray-bottom-nav-item value="inbox" label="Inbox" icon="bell" badge="9+"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="me" label="Me"><ray-avatar slot="icon" name="Ada Lovelace" color="pink" size="xs"></ray-avatar></ray-bottom-nav-item>
        </ray-bottom-nav>
      </ray-app-shell>
    </div>
    <figcaption>variant="floating", an action in the middle, an avatar as icon</figcaption>
  </figure>

  <figure class="demo-phone-fig">
    <div class="demo-phone">
      <ray-app-shell style="height: 100%">
        <ray-app-bar slot="header" label="Library" scroll-behavior="hide"></ray-app-bar>
        <ul class="demo-feed" id="demo-bn-feed"></ul>
        <ray-bottom-nav slot="bottom" value="library" hide-on-scroll labels="active">
          <ray-bottom-nav-item value="library" label="Library" icon="folder"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="search" label="Search" icon="search"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="downloads" label="Downloads" icon="download"></ray-bottom-nav-item>
        </ray-bottom-nav>
      </ray-app-shell>
    </div>
    <figcaption>hide-on-scroll (with an app bar that hides too)</figcaption>
  </figure>

  <figure class="demo-phone-fig">
    <div class="demo-phone">
      <ray-app-shell style="height: 100%">
        <ul class="demo-tiles" data-bn-tiles></ul>
        <ray-bottom-nav slot="bottom" value="photos" variant="floating" indicator="bubble" overlay glass minimize-on-scroll>
          <ray-bottom-nav-item value="photos" label="Photos" icon="image"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="albums" label="Albums" icon="folder"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="saved" label="Saved" icon="star" badge="2"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="search" label="Search" icon="search"></ray-bottom-nav-item>
        </ray-bottom-nav>
      </ray-app-shell>
    </div>
    <figcaption>Floating, indicator="bubble", overlay, glass, minimize-on-scroll. Scroll down and back up.</figcaption>
  </figure>
</div>

<div class="demo-caption">Try the options</div>
<div class="demo-options demo-device-bar" id="demo-bn-options">
  <span class="demo-options-label" id="demo-bn-opt-indicator">Current item<small>indicator</small></span>
  <ray-segmented-control size="xs" data-attr="indicator" value="bubble" aria-labelledby="demo-bn-opt-indicator">
    <option value="pill">Pill</option>
    <option value="line">Line</option>
    <option value="bubble">Bubble</option>
    <option value="none">None</option>
  </ray-segmented-control>
  <span class="demo-options-label" id="demo-bn-opt-labels">Labels shown<small>labels</small></span>
  <ray-segmented-control size="xs" data-attr="labels" value="always" aria-labelledby="demo-bn-opt-labels">
    <option value="always">All</option>
    <option value="active">Current only</option>
    <option value="never">None</option>
  </ray-segmented-control>
  <span class="demo-options-label" id="demo-bn-opt-look">Bar<small>variant · overlay · glass</small></span>
  <ray-group gap="md" role="group" aria-labelledby="demo-bn-opt-look">
    <ray-switch size="xs" data-attr="variant" label="Floating capsule" checked></ray-switch>
    <ray-switch size="xs" data-attr="overlay" label="Over the content" checked></ray-switch>
    <ray-switch size="xs" data-attr="glass" label="Glass" checked></ray-switch>
  </ray-group>
  <span class="demo-options-label" id="demo-bn-opt-scroll">Scrolling down<small>hide- · minimize-on-scroll</small></span>
  <ray-group gap="md" role="group" aria-labelledby="demo-bn-opt-scroll">
    <ray-switch size="xs" data-attr="hide-on-scroll" label="Hides"></ray-switch>
    <ray-switch size="xs" data-attr="minimize-on-scroll" label="Shrinks to a pill (floating only)"></ray-switch>
  </ray-group>
</div>
<div class="demo-phones">
  <figure class="demo-phone-fig">
    <div class="demo-phone">
      <ray-app-shell style="height: 100%">
        <ul class="demo-tiles" data-bn-tiles></ul>
        <ray-bottom-nav slot="bottom" id="demo-bn-try" value="home">
          <ray-bottom-nav-item value="home" label="Home" icon="home"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="search" label="Search" icon="search"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="new" label="New" icon="plus" action></ray-bottom-nav-item>
          <ray-bottom-nav-item value="chats" label="Chats" icon="message-circle" badge="3"></ray-bottom-nav-item>
          <ray-bottom-nav-item value="profile" label="Profile" icon="user" dot></ray-bottom-nav-item>
        </ray-bottom-nav>
      </ray-app-shell>
    </div>
    <figcaption><code id="demo-bn-try-code"></code></figcaption>
  </figure>
</div>

<script type="module">
  // Each bar shows its value on its screen.
  for (const id of ["demo-bn-1", "demo-bn-2", "demo-bn-3"]) {
    const nav = document.getElementById(id);
    nav.addEventListener("change", () => {
      const item = nav.items.find((i) => i.value === nav.value);
      document.querySelector(`[data-bn-out="${id}"]`).textContent = item?.label ?? nav.value;
    });
  }
  document.getElementById("demo-bn-3").addEventListener("ray-select", (e) => {
    document.getElementById("demo-bn-3-act").textContent = `ray-select: ${e.detail.value}`;
  });

  const feed = document.getElementById("demo-bn-feed");
  for (let i = 0; i < 20; i++) {
    const li = document.createElement("li");
    li.innerHTML = `<b>${["Design system.pdf", "Release notes.md", "Roadmap.key", "Screenshots", "Invoices", "Contracts"][i % 6]}</b><small>${(i * 1.7 + 0.4).toFixed(1)} MB</small>`;
    feed.append(li);
  }

  // Colored tiles to scroll under a glass bar.
  const hues = ["blue", "violet", "pink", "orange", "teal", "green", "red", "cyan"];
  for (const list of document.querySelectorAll("[data-bn-tiles]")) {
    for (let i = 0; i < 16; i++) {
      const li = document.createElement("li");
      li.style.background = `linear-gradient(135deg, var(--ray-${hues[i % hues.length]}-filled), var(--ray-${hues[(i + 3) % hues.length]}-light))`;
      list.append(li);
    }
  }

  // The options: each control sets one attribute of the bar; the markup
  // below the phone shows the result.
  const nav = document.getElementById("demo-bn-try");
  const controls = [...document.querySelectorAll("#demo-bn-options [data-attr]")];
  const code = document.getElementById("demo-bn-try-code");
  const minimize = controls.find((c) => c.dataset.attr === "minimize-on-scroll");
  const apply = () => {
    const floating = controls.find((c) => c.dataset.attr === "variant").checked;
    minimize.disabled = !floating;
    for (const c of controls) {
      const name = c.dataset.attr;
      if (c.localName === "ray-segmented-control") nav.setAttribute(name, c.value);
      else if (name === "variant") nav.setAttribute("variant", floating ? "floating" : "default");
      else nav.toggleAttribute(name, c.checked && !c.disabled);
    }
    const attrs = ["variant", "indicator", "labels"]
      .filter((a) => nav.getAttribute(a) !== { variant: "default", indicator: "pill", labels: "always" }[a])
      .map((a) => `${a}="${nav.getAttribute(a)}"`)
      .concat(["overlay", "glass", "hide-on-scroll", "minimize-on-scroll"].filter((a) => nav.hasAttribute(a)));
    code.textContent = `<ray-bottom-nav${attrs.map((a) => " " + a).join("")}>`;
  };
  for (const c of controls) c.addEventListener("change", apply);
  apply();
</script>
```
