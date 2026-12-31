// page: tests/pages/bridge.html
//
// The native bridge: core/host.js, core/raylang.js against the real
// elements/bridge (the runner answers with scripted dialogs: the file dialog
// returns the paths of its title, a confirmation says yes when its title
// starts with "yes"), confirmDialog() and ray-file-upload in native mode.

const T = window.__rayTest;
await customElements.whenDefined("ray-file-upload");
const { setHost, getHost, hostCan, onHostChange, HostFile, typeOfName, extensionsOfType, acceptFilters, setHaptics, hapticsEnabled, haptic, share } = await import("../../src/core/host.js");
const { enableRaylang, PROTOCOL } = await import("../../src/core/raylang.js");
const { confirmDialog } = await import("../../src/components/dialog/dialog.js");

async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}
const changed = (el) => new Promise((resolve) => el.addEventListener("change", resolve, { once: true }));

T.test("host: registry and file types", async (T) => {
  setHost(null);
  const seen = [];
  const stop = onHostChange((h) => seen.push(h?.name ?? null));
  T.ok(!hostCan("confirm"), "no host");
  setHost({ name: "fake", can: (op) => op === "confirm" });
  T.ok(hostCan("confirm") && !hostCan("pick_files"), "what the host offers");
  T.eq(getHost().name, "fake");
  setHost(null);
  stop();
  setHost(null);
  T.eq(seen.join(","), "fake,");
  T.eq(typeOfName("a.PNG"), "image/png");
  T.eq(typeOfName("Makefile"), "");
  T.ok(extensionsOfType("image/*").includes("webp"), "wildcard");
  T.eq(extensionsOfType("application/pdf").join(), "pdf");
  const f = new HostFile({ path: "C:\\docs\\plan.md", size: -1 });
  T.eq(f.name, "plan.md");
  T.eq(f.size, 0, "unknown size");
  T.eq(f.type, "text/markdown");
});

T.test("path-input: a text field without a host", async (T) => {
  const { dirName, baseName } = await import("../../src/components/path-input/path-input.js");
  T.eq(dirName("/Users/ada/notes/plan.md"), "/Users/ada/notes");
  T.eq(dirName("C:\\docs\\a.txt"), "C:\\docs");
  T.eq(dirName("/plan.md"), "/");
  T.eq(dirName("plan.md"), "");
  T.eq(baseName("C:\\docs\\a.txt"), "a.txt");
  const box = await mount(`<form><ray-path-input name="out" label="Output" value="/tmp/x"></ray-path-input></form>`);
  const el = box.querySelector("ray-path-input");
  T.ok(!el.canBrowse, "no host");
  T.ok(el.shadowRoot.querySelector(".browse").hidden, "no Browse…");
  T.eq(await el.browse(), null);
  T.eq(new FormData(box.querySelector("form")).get("out"), "/tmp/x");
  box.remove();
});

T.test("raylang: no bridge, no host", async (T) => {
  T.eq(await enableRaylang({ ray: {} }), null, "no window.ray.request");
  const silent = { request: () => new Promise(() => {}) };
  T.eq(await enableRaylang({ ray: silent, timeout: 50 }), null, "the program never answers");
  const other = { request: async () => "pong" };
  T.eq(await enableRaylang({ ray: other }), null, "an answer that is not the bridge's");
  T.eq(getHost(), null);
});

T.test("raylang: hello from elements/bridge", async (T) => {
  const host = await enableRaylang();
  T.ok(host, "the runner answers");
  T.eq(host.name, "raylang");
  T.eq(PROTOCOL, 1);
  T.ok(["macos", "linux", "windows"].includes(host.platform), host.platform);
  T.ok(host.version.length > 0, "version");
  T.ok(host.can("pick_files") && host.can("confirm") && !host.can("fly"), "ops");
  T.eq(getHost(), host, "installed");
  T.eq(await enableRaylang(), host, "once");
  T.eq(document.documentElement.getAttribute("data-ray-host"), "raylang");
});

T.test("raylang: the system's reduce transparency reaches the page", async (T) => {
  await enableRaylang();
  const root = document.documentElement;
  T.ok(!root.hasAttribute("data-ray-reduce-transparency"), "off in the runner");
  // What elements/bridge sends when the setting changes.
  document.dispatchEvent(new CustomEvent("ray-elements:reduce-transparency", { detail: { on: true } }));
  T.ok(root.hasAttribute("data-ray-reduce-transparency"), "the attribute");
  T.eq(getComputedStyle(root).getPropertyValue("--ray-reduce-transparency").trim(), "1", "the property components read");
  document.dispatchEvent(new CustomEvent("ray-elements:reduce-transparency", { detail: { on: false } }));
  T.ok(!root.hasAttribute("data-ray-reduce-transparency"));
  T.eq(getComputedStyle(root).getPropertyValue("--ray-reduce-transparency").trim(), "");
});

T.test("raylang: confirmDialog asks the program", async (T) => {
  T.eq(await confirmDialog({ label: "yes, delete it?", color: "red" }), true);
  T.eq(await confirmDialog({ label: "Delete it?" }), false);
  T.eq(document.querySelector("ray-dialog"), null, "no ray-dialog");
  // native: false keeps the page's dialog.
  const answer = confirmDialog({ label: "yes?", native: false });
  await T.settle();
  const d = document.querySelector("ray-dialog");
  T.ok(d && d.open, "a ray-dialog");
  d.querySelector("[data-dialog-close=confirm]").click();
  T.eq(await answer, true);
});

T.test("raylang: errors of the program reject", async (T) => {
  let error = null;
  try {
    await getHost().confirm({ title: "x", style: "loud" });
  } catch (e) {
    error = e;
  }
  T.ok(error && /unknown style 'loud'/.test(error.message), String(error));
});

T.test("host: accept to dialog filters", async (T) => {
  T.eq(JSON.stringify(acceptFilters(".png,image/jpeg")), JSON.stringify([{ name: "PNG, JPG, JPEG", extensions: ["png", "jpg", "jpeg"] }]));
  T.eq(acceptFilters(".md", "Notes")[0].name, "Notes");
  T.eq(acceptFilters("").length, 0, "any file");
  T.eq(acceptFilters(".png,application/x-thing").length, 0, "an unknown type: any file");
});

T.test("file-upload native: the dialog gives paths", async (T) => {
  const box = await mount(`<form><ray-file-upload name="docs" native multiple accept=".md,.toml" label="README.md,tokens.toml"></ray-file-upload></form>`);
  const up = box.querySelector("ray-file-upload");
  const next = changed(up);
  up.shadowRoot.querySelector(".zone").click();
  await next;
  T.eq(up.paths.length, 2);
  T.ok(up.paths[0].endsWith("/README.md") && up.paths[1].endsWith("/tokens.toml"), up.paths.join());
  const [readme] = up.files;
  T.ok(readme instanceof HostFile, "a HostFile");
  T.eq(readme.name, "README.md");
  T.eq(readme.type, "text/markdown");
  T.ok(readme.size > 1000, `a real size: ${readme.size}`);
  T.eq(up.lastChange.added.length, 2);
  await T.settle();
  const row = up.attachmentFor(readme);
  T.eq(row.name, "README.md");
  T.eq(new FormData(box.querySelector("form")).getAll("docs").join(), up.paths.join(), "the form submits the paths");
  box.remove();
});

T.test("file-upload native: accept still checks; cancel adds nothing", async (T) => {
  const box = await mount(`<ray-file-upload native multiple accept=".md" label="README.md,tokens.toml"></ray-file-upload>`);
  const up = box.querySelector("ray-file-upload");
  const refused = new Promise((resolve) => up.addEventListener("ray-reject", (e) => resolve(e.detail.rejected), { once: true }));
  up.open();
  const rejected = await refused;
  T.eq(rejected.length, 1);
  T.eq(rejected[0].file.name, "tokens.toml");
  T.eq(up.paths.length, 1);
  // An empty title: the scripted dialog is cancelled.
  up.label = "";
  let changes = 0;
  up.addEventListener("change", () => changes++);
  up.open();
  await new Promise((r) => setTimeout(r, 30));
  T.eq(changes, 0);
  T.eq(up.paths.length, 1);
  box.remove();
});

T.test("file-upload: without native, the web picker even with a host", async (T) => {
  const box = await mount(`<ray-file-upload label="README.md"></ray-file-upload>`);
  const up = box.querySelector("ray-file-upload");
  let clicked = 0;
  up.shadowRoot.querySelector("input").click = () => clicked++;
  up.open();
  T.eq(clicked, 1);
  T.eq(up.paths.length, 0);
  box.remove();
});

T.test("path-input: Browse… asks the program", async (T) => {
  const box = await mount(`<form><ray-path-input name="out" label="Export to" mode="save" accept=".json,.toml" value="/Users/ada/report.json"></ray-path-input></form>`);
  const el = box.querySelector("ray-path-input");
  const btn = el.shadowRoot.querySelector(".browse");
  T.ok(el.canBrowse && !btn.hidden, "Browse… with the raylang host");
  T.eq(btn.textContent.trim(), "Browse…");
  const events = [];
  el.addEventListener("input", () => events.push("input"));
  el.addEventListener("change", () => events.push("change"));
  const done = new Promise((r) => el.addEventListener("change", r, { once: true }));
  btn.click();
  await done;
  // The scripted dialog describes what it was asked: mode, folder, suggested name, filters.
  T.eq(el.value, "save:/Users/ada|report.json|1");
  T.eq(events.join(), "input,change");
  T.eq(new FormData(box.querySelector("form")).get("out"), el.value);
  el.mode = "folder";
  el.value = "/Users/ada";
  T.eq(await el.browse(), "folder:/Users/ada||0", "a folder starts at the path itself, without filters");
  // Cancelled (an empty title): nothing changes.
  el.label = "";
  T.eq(await el.browse(), null);
  T.eq(el.value, "folder:/Users/ada||0");
  el.disabled = true;
  await T.settle();
  T.ok(btn.disabled, "disabled");
  T.eq(await el.browse(), null);
  box.remove();
});

T.test("path-input: Browse… follows the host", async (T) => {
  const host = getHost();
  const box = await mount(`<ray-path-input label="x"></ray-path-input>`);
  const el = box.querySelector("ray-path-input");
  const btn = el.shadowRoot.querySelector(".browse");
  T.ok(!btn.hidden);
  setHost(null);
  await T.settle();
  T.ok(btn.hidden, "hidden once the host goes");
  setHost(host);
  await T.settle();
  T.ok(!btn.hidden, "back");
  box.remove();
});

// --- menus (the runner declares File: New document ⌘N, Close window
// (disabled); View: Zoom in ⌘=; its context menus choose the first enabled item)

const menuEvent = () => new Promise((resolve) => document.addEventListener("ray-test:menu", (e) => resolve(e.detail), { once: true }));

T.test("menu native: the system's context menu", async (T) => {
  const box = await mount(`
    <ray-menu native context>
      <div slot="trigger" style="width: 10rem; height: 4rem">Right-click here</div>
      <ray-menu-label>File</ray-menu-label>
      <ray-menu-item value="lock" disabled>Lock</ray-menu-item>
      <ray-menu-divider></ray-menu-divider>
      <ray-menu-item value="rename"><ray-icon slot="left" name="file"></ray-icon>Rename <ray-kbd slot="right">F2</ray-kbd></ray-menu-item>
      <ray-menu-item value="delete">Delete</ray-menu-item>
    </ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const host = getHost();
  const original = host.popupMenu;
  let sent = null;
  let at = null;
  host.popupMenu = (items, point) => { sent = items; at = point; return original(items, point); };
  const selected = new Promise((resolve) => menu.addEventListener("ray-select", (e) => resolve(e.detail.value), { once: true }));
  menu.querySelector("[slot=trigger]").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
  T.eq(await selected, "rename", "the first enabled item, chosen in the scripted menu");
  host.popupMenu = original;
  T.eq(JSON.stringify(sent), JSON.stringify([{ title: "Lock", enabled: false }, { separator: true }, { title: "Rename", enabled: true }, { title: "Delete", enabled: true }]), "items and dividers, no labels, no sections");
  T.ok(!menu.open, "the page's panel stays closed");
  T.eq(JSON.stringify(at), JSON.stringify({ x: 10, y: 10 }), "the point pressed, where a phone anchors it");
  box.remove();
});

T.test("menu native: ray-request-open fills the items before they are read", async (T) => {
  const box = await mount(`
    <ray-menu native context>
      <div slot="trigger"><div class="row" data-kind="folder">Folder</div><div class="row" data-kind="request">Request</div></div>
    </ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const host = getHost();
  const original = host.popupMenu;
  const sent = [];
  host.popupMenu = (items) => { sent.push(items.map((i) => i.title).join()); return Promise.resolve(null); };
  menu.addEventListener("ray-request-open", (e) => {
    for (const item of menu.querySelectorAll("ray-menu-item")) item.remove();
    const kind = e.detail.event.target.dataset.kind;
    for (const label of kind === "folder" ? ["New request", "Rename folder"] : ["Duplicate"]) {
      const item = document.createElement("ray-menu-item");
      item.textContent = label;
      menu.append(item);
    }
  });
  const rightClick = (el) => el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 }));
  const [folder, request] = box.querySelectorAll(".row");
  rightClick(folder);
  rightClick(request);
  const cancel = (e) => e.preventDefault();
  menu.addEventListener("ray-request-open", cancel);
  rightClick(folder);
  await T.settle();
  host.popupMenu = original;
  T.eq(sent.join(" | "), "New request,Rename folder | Duplicate", "each click's own items; a cancelled request shows nothing");
  box.remove();
});

T.test("menu native: checkbox and radio items carry checked", async (T) => {
  const box = await mount(`<ray-menu native><ray-button slot="trigger">View</ray-button>
    <ray-menu-item type="checkbox" checked>Wrap</ray-menu-item>
    <ray-menu-item type="radio" name="m">Text</ray-menu-item>
    <ray-menu-item>Plain</ray-menu-item></ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const host = getHost();
  const original = host.popupMenu;
  let sent = null;
  let at = null;
  host.popupMenu = (items, point) => { sent = items; at = point; return Promise.resolve(0); };
  const item = await menu.popupNative();
  host.popupMenu = original;
  const r = menu.querySelector("[slot=trigger]").getBoundingClientRect();
  T.eq(JSON.stringify(at), JSON.stringify({ x: Math.round(r.left), y: Math.round(r.bottom) }), "under the trigger, at its start");
  T.eq(JSON.stringify(sent), JSON.stringify([{ title: "Wrap", enabled: true, checked: true }, { title: "Text", enabled: true, checked: false }, { title: "Plain", enabled: true }]));
  T.eq(item.checked, false, "choosing the checkbox in the native menu toggles it");
  box.remove();
});

T.test("mode-input native (and native-menu, its older name): the system's menu, radio checks, no descriptions", async (T) => {
  await customElements.whenDefined("ray-mode-input");
  for (const attr of ["native", "native-menu"]) {
    const box = await mount(`<ray-mode-input ${attr} label="Part" mode="text">
      <option value="text" label="Text" data-description="As typed"></option>
      <option value="file" label="File" data-description="From disk"></option>
    </ray-mode-input>`);
    const el = box.firstElementChild;
    const host = getHost();
    const original = host.popupMenu;
    let sent = null;
    host.popupMenu = (items) => { sent = items; return Promise.resolve(1); };
    let changed = null;
    el.addEventListener("ray-mode-change", (e) => { changed = e.detail.mode; });
    el.shadowRoot.querySelector('[part="trigger"]').click();
    await T.settle();
    await T.settle();
    host.popupMenu = original;
    T.eq(JSON.stringify(sent), JSON.stringify([{ title: "Text", enabled: true, checked: true }, { title: "File", enabled: true, checked: false }]), attr);
    T.eq(changed, "file", `${attr}: the choice switches the mode`);
    T.eq(el.mode, "file");
    box.remove();
  }
});

T.test("menu native: a dropdown too; a newer popup settles the older", async (T) => {
  const box = await mount(`<ray-menu native><ray-button slot="trigger">Actions</ray-button><ray-menu-item value="a">A</ray-menu-item></ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const host = getHost();
  const first = host.popupMenu.call(host, [{ title: "never chosen", enabled: false }]);
  const item = await menu.popupNative();
  T.eq(item?.value, "a");
  T.eq(await first, null, "the dismissed one");
  box.remove();
});

T.test("menu: without native, the page's menu even with a host", async (T) => {
  const box = await mount(`<ray-menu><ray-button slot="trigger">Actions</ray-button><ray-menu-item value="a">A</ray-menu-item></ray-menu>`);
  const menu = box.querySelector("ray-menu");
  menu.querySelector("[slot=trigger]").click();
  await T.settle();
  T.ok(menu.open, "the ray-menu panel");
  menu.open = false;
  box.remove();
});

T.test("command palette native-menus: the menu bar as commands", async (T) => {
  const box = await mount(`<ray-command-palette native-menus></ray-command-palette>`);
  const palette = box.querySelector("ray-command-palette");
  palette.actions = [{ id: "own", label: "Own command", group: "App" }];
  palette.show();
  const actions = await palette._loadMenus();
  await T.settle();
  T.eq(actions.map((a) => `${a.group}/${a.label}`).join(), "File/New document,File/Close window,View/Zoom in");
  T.ok(actions[1].disabled, "a disabled menu item");
  T.ok(actions[0].native && actions[0].id === "menu:new", "marked native");
  T.ok(/N$/.test(actions[0].shortcut) && actions[0].shortcut.length <= 8, `shortcut ${actions[0].shortcut}`);
  T.eq(palette.results.length, 4, "the app's own and the menu's");
  const got = menuEvent();
  palette.query = "new doc";
  await T.settle();
  palette.shadowRoot.querySelector(".option").click();
  T.eq(await got, "new", "the program got the menu event");
  T.ok(!palette.open, "closed");
  let error = null;
  try { await getHost().runMenu("close"); } catch (e) { error = e; }
  T.ok(error && /disabled/.test(error.message), String(error));
  box.remove();
});

T.test("command palette: without native-menus, only its actions", async (T) => {
  const box = await mount(`<ray-command-palette></ray-command-palette>`);
  const palette = box.querySelector("ray-command-palette");
  palette.actions = [{ id: "own", label: "Own command" }];
  palette.show();
  T.eq((await palette._loadMenus()).length, 0);
  T.eq(palette.results.length, 1);
  palette.hide();
  box.remove();
});

// --- the window (the runner's window calls come back as "ray-test:native")

const native = () => new Promise((resolve) => document.addEventListener("ray-test:native", (e) => resolve(e.detail), { once: true }));
const { titlebar, dragRegion, trackEdits } = await import("../../src/core/host.js");
const { setTheme, setPrimary } = await import("../../src/core/core.js");

T.test("raylang: window colors and the edited mark reach the program", async (T) => {
  const host = getHost();
  T.ok(host.can("window_colors") && host.can("set_edited"), "ops");
  let got = native();
  await host.setWindowColors({ background: "#112233" });
  T.eq(await got, "window_colors:#112233|-", "the title bar untouched");
  got = native();
  await host.setWindowColors({ background: "#112233", titlebar: "" });
  T.eq(await got, "window_colors:#112233|", "the title bar back to the system's");
  let error = null;
  try { await host.setWindowColors({ background: "blue" }); } catch (e) { error = e; }
  T.ok(error && /not a #rrggbb/.test(error.message), String(error));
  got = native();
  await host.setEdited(true);
  T.eq(await got, "set_edited:true");
  T.eq(titlebar(), null, "a document window has no title bar over the page");
});

T.test("trackEdits: dirty while the form differs from what was saved", async (T) => {
  const box = await mount(`<form><ray-input name="title" value="Draft"></ray-input></form>`);
  const form = box.querySelector("form");
  const input = form.querySelector("ray-input");
  const flips = [];
  const marks = [];
  const onNative = (e) => marks.push(e.detail);
  document.addEventListener("ray-test:native", onNative);
  const t = trackEdits(form, { onChange: (d) => flips.push(d) });
  T.ok(!t.dirty);
  const edit = async (value, type = "input") => {
    input.value = value;
    input.dispatchEvent(new Event(type, { bubbles: true }));
    await T.settle();
  };
  await edit("Draft 2");
  T.ok(t.dirty, "changed");
  await edit("Draft");
  T.ok(!t.dirty, "typed back to what was saved");
  await edit("Final", "change");
  T.ok(t.dirty);
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  T.ok(!t.dirty, "submitted: saved");
  T.eq(flips.join(), "true,false,true,false");
  await new Promise((r) => setTimeout(r, 100));
  T.eq(marks.join(), "set_edited:true,set_edited:false,set_edited:true,set_edited:false", "the window's mark follows");
  t.stop();
  document.removeEventListener("ray-test:native", onNative);
  box.remove();
});

T.test("raylang: under a title bar (full_content)", async (T) => {
  const real = getHost();
  const calls = [];
  const ray = {
    titlebar_height: 28,
    request: async (m) => {
      calls.push(m);
      return m.op === "hello" ? { ok: true, value: { ops: ["hello", "window_colors"], platform: "macos", version: "t" } } : { ok: true, value: true };
    },
  };
  const root = document.documentElement;
  try {
    const host = await enableRaylang({ ray });
    T.eq(JSON.stringify(titlebar()), JSON.stringify({ height: 28, inset: 78 }));
    T.eq(root.style.getPropertyValue("--ray-titlebar-height"), "28px");
    T.eq(root.style.getPropertyValue("--ray-titlebar-inset"), "78px");
    T.ok(root.hasAttribute("data-ray-titlebar"));
    const painted = calls.filter((c) => c.op === "window_colors");
    T.eq(painted.length, 1, "the window takes the theme's background at once");
    T.ok(/^#[0-9a-f]{6}$/.test(painted[0].background), JSON.stringify(painted[0]));
    setTheme(painted[0].background === "#ffffff" ? "dark" : "light", { persist: false });
    await T.settle();
    const again = calls.filter((c) => c.op === "window_colors");
    T.ok(again.length >= 2 && again.at(-1).background !== painted[0].background, "and follows the theme");
    setTheme("system", { persist: false });
    await T.settle();
    // Under a transparent title bar too, a chosen theme tints the bar (the
    // window's appearance follows it) and the system theme gives it back.
    const sent = calls.filter((c) => c.op === "window_colors");
    T.ok(!("titlebar" in sent[0]), "system theme: the bar is the system's");
    T.ok(sent.some((c) => c.titlebar === c.background), "a chosen theme tints it");
    T.eq(sent.at(-1).titlebar, "", "back to the system theme: given back");

    // ray-app-shell: the header is the title bar and drags the window.
    const box = await mount(`
      <ray-app-shell style="height: 300px">
        <ray-app-bar slot="header" label="Inbox"><ray-button slot="end" id="tb-new">New</ray-button></ray-app-bar>
        <p>Content</p>
      </ray-app-shell>`);
    const shell = box.querySelector("ray-app-shell");
    const bar = box.querySelector("ray-app-bar");
    T.ok(shell.hasAttribute("data-titlebar"), "the shell knows");
    T.ok(bar.hasAttribute("data-ray-drag"), "the header drags the window");
    T.eq(getComputedStyle(shell.shadowRoot.querySelector(".header")).paddingInlineStart, "78px", "room for the window buttons");
    // A button inside the bar stays a button: the attribute steps aside on pointer down.
    const inner = box.querySelector("#tb-new").shadowRoot.querySelector("button");
    inner.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    T.ok(!bar.hasAttribute("data-ray-drag"), "not while pressing a button");
    dispatchEvent(new PointerEvent("pointerup"));
    T.ok(bar.hasAttribute("data-ray-drag"), "back after");
    bar.shadowRoot.querySelector(".title").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    T.ok(bar.hasAttribute("data-ray-drag"), "the title drags");
    dispatchEvent(new PointerEvent("pointerup"));
    shell.setAttribute("layout", "alt");
    await T.settle();
    await customElements.whenDefined("ray-sidebar");
    // layout="alt": the sidebar reaches the top, the strip is its own and
    // drags; the app bar's row takes the title bar's height.
    const alt = await mount(`
      <ray-app-shell layout="alt" style="height: 300px; width: 1000px">
        <ray-sidebar slot="navbar"><span slot="header">Brand</span><a href="#a">A</a></ray-sidebar>
        <ray-app-bar slot="header" label="Notes"></ray-app-bar>
        <p>Content</p>
      </ray-app-shell>
      <ray-app-shell layout="alt" style="height: 300px; width: 1000px">
        <div slot="navbar" id="plain-nav" style="width: 120px">Nav</div>
        <p>Content</p>
      </ray-app-shell>`);
    const altShell = alt.querySelector("ray-app-shell");
    const side = alt.querySelector("ray-sidebar");
    const strip = side.shadowRoot.querySelector(".titlebar");
    T.eq(getComputedStyle(altShell.shadowRoot.querySelector(".navbar")).paddingTop, "0px", "no page-colored strip above the sidebar");
    T.eq(Math.round(side.shadowRoot.querySelector(".panel").getBoundingClientRect().top), Math.round(altShell.getBoundingClientRect().top), "the sidebar's panel reaches the top");
    T.eq(Math.round(strip.getBoundingClientRect().height), 28, "the strip is the title bar's height, inside the panel");
    T.ok(strip.hasAttribute("data-ray-drag"), "and drags the window");
    T.eq(getComputedStyle(alt.querySelector("ray-app-bar").shadowRoot.querySelector(".row")).minHeight, "28px", "the app bar's row: the title bar's height");
    T.eq(getComputedStyle(alt.querySelector("#plain-nav")).marginTop, "28px", "other navbar content starts below the title bar");
    alt.remove();
    T.ok(host === getHost(), "the fake host");
    // No title bar any more: everything back.
    setHost(real);
    await T.settle();
    T.ok(!shell.hasAttribute("data-titlebar") && !bar.hasAttribute("data-ray-drag"), "undone without a title bar");
    box.remove();
  } finally {
    setHost(real);
    root.style.removeProperty("--ray-titlebar-height");
    root.style.removeProperty("--ray-titlebar-inset");
    root.removeAttribute("data-ray-titlebar");
  }
});

T.test("dragRegion: only under a title bar", async (T) => {
  const box = await mount(`<header>Toolbar</header>`);
  const el = box.firstElementChild;
  const undo = dragRegion(el);
  T.ok(!el.hasAttribute("data-ray-drag"), "the runner's window has no title bar over the page");
  undo();
  box.remove();
});

T.test("raylang: a window with its own title bar tints it only for a chosen theme", async (T) => {
  const real = getHost();
  const calls = [];
  const ray = {
    titlebar_height: 0,
    request: async (m) => {
      calls.push(m);
      return m.op === "hello" ? { ok: true, value: { ops: ["hello", "window_colors"], platform: "macos", version: "t" } } : { ok: true, value: true };
    },
  };
  try {
    await enableRaylang({ ray });
    const last = () => calls.filter((c) => c.op === "window_colors").at(-1);
    T.ok(!("titlebar" in last()), "system theme: the bar is the system's");
    setTheme("dark", { persist: false });
    await T.settle();
    T.eq(last().titlebar, last().background, "dark: the bar takes the background");
    setTheme("system", { persist: false });
    await T.settle();
    T.eq(last().titlebar, "", "back to system: the bar is given back once");
    setPrimary("#7c3aed", { persist: false });
    await T.settle();
    T.ok(!("titlebar" in last()), "and left alone afterwards");
    setPrimary(null, { persist: false });
    // A theme whose background is a modern color still paints the window.
    document.documentElement.style.setProperty("--ray-background", "oklch(62.8% 0.2577 29.23)");
    setTheme("dark", { persist: false });
    await T.settle();
    T.eq(last().background, "#ff0000", "an oklch() background reaches the window as #rrggbb");
    document.documentElement.style.removeProperty("--ray-background");
    setTheme("system", { persist: false });
    await T.settle();
  } finally {
    setHost(real);
  }
});

T.test("a native call that fails falls back to the page: confirmDialog, ray-menu native", async (T) => {
  await customElements.whenDefined("ray-menu");
  const before = getHost();
  setHost({
    name: "phone",
    can: (op) => op === "confirm" || op === "popup_menu",
    confirm: () => Promise.reject(new Error("ui: message dialogs are not available on mobile (v1)")),
    popupMenu: () => Promise.reject(new Error("ui: menus are not available on mobile (v1)")),
  });
  const asked = confirmDialog({ label: "Disconnect?", confirmLabel: "Disconnect" });
  await T.settle();
  const d = [...document.querySelectorAll("ray-dialog")].find((x) => x.label === "Disconnect?");
  T.ok(d && d.open, "the page's dialog asks");
  d.querySelector('[data-dialog-close="confirm"]').click();
  T.eq(await asked, true);

  const box = await mount(`<ray-menu native><ray-button slot="trigger">More</ray-button><ray-menu-item value="a">A</ray-menu-item></ray-menu>`);
  const menu = box.querySelector("ray-menu");
  box.querySelector("ray-button").click();
  await T.settle();
  await T.settle();
  T.ok(menu.open, "the page's menu opens");
  menu.open = false;
  box.remove();
  setHost(before);
});

T.test("haptics: off by default; on, the switch, segmented control and slider tick", async (T) => {
  const host = await enableRaylang();
  T.ok(host.can("haptic"), "the program offers it");
  T.eq(await host.haptic("selection"), true, "the program plays it");
  const original = host.haptic;
  const played = [];
  host.haptic = (kind) => { played.push(kind); return Promise.resolve(true); };
  const gap = () => new Promise((r) => setTimeout(r, 60));
  const box = await mount(`
    <ray-switch label="Wi-Fi"></ray-switch>
    <ray-segmented-control value="a"><option value="a">A</option><option value="b">B</option></ray-segmented-control>
    <ray-slider label="Steps" min="0" max="4" value="0"></ray-slider>
    <ray-slider label="Fine" min="0" max="100" step="0.5" value="50"></ray-slider>`);
  const sw = box.querySelector("ray-switch");
  const flip = () => sw.shadowRoot.querySelector("input").click();
  T.eq(hapticsEnabled(), false, "off by default");
  flip();
  T.eq(played.length, 0, "nothing until an app turns them on");
  await enableRaylang({ haptics: true });
  T.ok(hapticsEnabled(), "enableRaylang({ haptics: true })");
  flip();
  T.eq(played.join(), "light", "the switch: a light tap");
  box.querySelector("ray-segmented-control").shadowRoot.querySelector('[data-value="b"]').click();
  T.eq(played.at(-1), "selection", "the segmented control: a tick");
  const range = (el) => el.shadowRoot.querySelector("input");
  const slide = async (el, v) => { await gap(); range(el).value = String(v); range(el).dispatchEvent(new Event("input", { bubbles: true, composed: true })); };
  const [steps, fine] = box.querySelectorAll("ray-slider");
  played.length = 0;
  await slide(steps, 1);
  await slide(steps, 2);
  T.eq(played.length, 2, "a stepped slider ticks on each step");
  played.length = 0;
  await slide(fine, 60);
  await slide(fine, 100);
  T.eq(played.length, 1, "a fine one only at its end");
  played.length = 0;
  T.eq(haptic("success"), true);
  T.eq(haptic("success"), false, "at most one of a kind every 50 ms");
  setHaptics(false);
  await gap();
  flip();
  T.eq(played.join(), "success", "off again");
  host.haptic = original;
  box.remove();
});

// Replaces navigator's `name` for the length of `fn` (undefined removes it).
async function withNavigator(name, value, fn) {
  const own = Object.getOwnPropertyDescriptor(navigator, name);
  Object.defineProperty(navigator, name, { value, configurable: true, writable: true });
  try {
    return await fn();
  } finally {
    if (own) Object.defineProperty(navigator, name, own);
    else delete navigator[name];
  }
}

T.test("share: the system sheet, else the browser's, else the clipboard", async (T) => {
  const host = await enableRaylang();
  T.ok(host.can("share"), "the program offers it");
  let failed = false;
  try { await host.share({ text: "https://x.dev" }); } catch { failed = true; }
  T.ok(failed, "a desktop has no share sheet: the program answers an error");
  const original = host.share;
  const sent = [];
  host.share = (d) => { sent.push(d); return Promise.resolve(true); };
  T.eq(await share({ text: "Look:", url: "https://x.dev", files: ["/tmp/a.png"] }), "shared");
  T.eq(JSON.stringify(sent), JSON.stringify([{ text: "Look: https://x.dev", files: ["/tmp/a.png"] }]), "the text and the link as one message, and the paths");
  T.eq(await share({}), null, "nothing to share");
  host.share = () => Promise.reject(new Error("share sheets are not available on the desktops"));
  const browser = [];
  await withNavigator("share", (d) => { browser.push(d); return Promise.resolve(); }, async () => {
    T.eq(await share({ text: "Look:", url: "https://x.dev", title: "X" }), "shared", "the browser's sheet when the system's fails");
  });
  T.eq(JSON.stringify(browser), JSON.stringify([{ title: "X", text: "Look:", url: "https://x.dev" }]));
  await withNavigator("share", () => Promise.reject(new DOMException("no", "AbortError")), async () => {
    T.eq(await share({ url: "https://x.dev" }), null, "cancelled in the browser's sheet");
  });
  const copied = [];
  await withNavigator("share", undefined, () => withNavigator("clipboard", { writeText: (t) => { copied.push(t); return Promise.resolve(); } }, async () => {
    T.eq(await share({ text: "Look:", url: "https://x.dev" }), "copied", "else the clipboard");
  }));
  T.eq(copied.join(), "Look: https://x.dev");
  host.share = original;
});

T.test("share-button: an icon when empty, the page's address, Copied", async (T) => {
  const host = await enableRaylang();
  const box = await mount(`<ray-share-button></ray-share-button><ray-share-button url="https://x.dev">Share</ray-share-button>`);
  const [icon, text] = box.querySelectorAll("ray-share-button");
  const inner = (b) => b.shadowRoot.querySelector(".button");
  T.ok(icon.hasAttribute("data-icon-only"), "empty: the icon alone");
  T.eq(inner(icon).getAttribute("aria-label"), "Share", "named Share");
  T.ok(inner(icon).querySelector(".fallback svg"), "the share icon");
  T.eq(Math.round(inner(icon).getBoundingClientRect().width), Math.round(inner(icon).getBoundingClientRect().height), "square");
  T.ok(!text.hasAttribute("data-icon-only") && !inner(text).hasAttribute("aria-label"), "with text: its text names it");
  const original = host.share;
  const sent = [];
  host.share = (d) => { sent.push(d.text); return Promise.resolve(true); };
  const done = new Promise((r) => icon.addEventListener("ray-share", (e) => r(e.detail.result), { once: true }));
  inner(icon).click();
  T.eq(await done, "shared");
  T.eq(sent.join(), location.href, "empty: the page's address");
  host.share = () => Promise.reject(new Error("no sheet"));
  await withNavigator("share", undefined, () => withNavigator("clipboard", { writeText: () => Promise.resolve() }, async () => {
    T.eq(await text.share(), "copied");
  }));
  T.ok(text.hasAttribute("data-copied"), "it says so");
  T.eq(text.shadowRoot.querySelector(".sr-only").textContent, "Copied", "and announces it");
  host.share = original;
  box.remove();
});

T.test("bottom-nav native: the system's tab bar, taps click the items", async (T) => {
  const host = await enableRaylang();
  T.ok(host.can("tab_bar"), "the program offers it");
  const box = await mount(`<ray-bottom-nav native>
    <ray-bottom-nav-item value="home" label="Home" icon="home" native-icon="sf:house.fill"></ray-bottom-nav-item>
    <ray-bottom-nav-item value="inbox" label="Inbox" icon="inbox" badge="3"></ray-bottom-nav-item>
    <ray-bottom-nav-item value="new" label="New" icon="plus" action></ray-bottom-nav-item>
    <ray-bottom-nav-item value="you" label="You" dot disabled></ray-bottom-nav-item>
  </ray-bottom-nav>`);
  const nav = box.querySelector("ray-bottom-nav");
  const wait = () => new Promise((r) => setTimeout(r, 50));
  await wait();
  T.ok(!nav.hasAttribute("data-native") && nav.getBoundingClientRect().height > 0, "a desktop has no tab bar: the page's shows");
  const original = host.tabBar;
  const sent = [];
  host.tabBar = (items, selected) => { sent.push({ items, selected }); return Promise.resolve(true); };
  T.ok(host.can("accent"), "the program offers the accent");
  const originalAccent = host.setAccent;
  const accents = [];
  host.setAccent = (color) => { accents.push(color); return Promise.resolve(true); };
  nav.native = false;
  await wait();
  nav.native = true;
  await wait();
  T.ok(nav.hasAttribute("data-native"), "the system's bar shows");
  T.eq(nav.getBoundingClientRect().height, 0, "the page's does not");
  T.ok(/^#[0-9a-f]{6}$/.test(accents[accents.length - 1]), "the selected tab in the brand color");
  setPrimary("green", { persist: false });
  await wait();
  const green = accents[accents.length - 1];
  T.ok(accents.length >= 2 && green !== accents[0], "a new primary tints it again");
  nav.color = "#c62828";
  await wait();
  T.eq(accents[accents.length - 1], "#c62828", "the bar's own color");
  nav.color = undefined;
  // Teal's light-theme color is a color-mix(): it reaches the bar too.
  setTheme("light", { persist: false });
  setPrimary("teal", { persist: false });
  await wait();
  T.ok(/^#[0-9a-f]{6}$/.test(accents[accents.length - 1]), `teal in the light theme: ${accents[accents.length - 1]}`);
  setTheme("system", { persist: false });
  setPrimary(null, { persist: false });
  await wait();
  const last = () => sent[sent.length - 1];
  T.eq(last().items.map((i) => i.title).join(), "Home,Inbox,New,You");
  T.eq(last().selected, 0, "the first destination");
  T.eq(last().items[0].icon, "sf:house.fill", "native-icon as given");
  T.ok(last().items[0].image.startsWith("iVBOR"), "the item's icon drawn as a PNG");
  T.eq(last().items[3].image, "", "no icon, no image");
  T.eq(last().items.map((i) => i.badge).join(), ",3,,•", "badges, a dot as •");
  T.eq(last().items.map((i) => i.enabled).join(), "true,true,true,false");
  const count = sent.length;
  nav.native = true;
  await wait();
  T.eq(sent.length, count, "nothing new, nothing sent");
  const change = changed(nav);
  document.dispatchEvent(new CustomEvent("ray-elements:tab", { detail: { index: 1 } }));
  await change;
  T.eq(nav.value, "inbox", "a tap picks the destination");
  await wait();
  T.eq(last().selected, 1, "and the bar marks it");
  const selected = new Promise((r) => nav.addEventListener("ray-select", (e) => r(e.detail.value), { once: true }));
  document.dispatchEvent(new CustomEvent("ray-elements:tab", { detail: { index: 2 } }));
  T.eq(await selected, "new", "an action fires ray-select");
  await wait();
  T.eq(nav.value, "inbox");
  T.eq(last().selected, 1, "the bar marks the destination again");
  nav.querySelector('[value="inbox"]').badge = "4";
  await wait();
  T.eq(last().items[1].badge, "4", "a new badge reaches the bar");
  nav.hidden = true;
  await wait();
  T.eq(last().items.length, 0, "hidden: the bar is removed");
  T.eq(accents[accents.length - 1], "", "and the app's accent comes back");
  T.ok(!nav.hasAttribute("data-native"));
  nav.hidden = false;
  await wait();
  T.ok(nav.hasAttribute("data-native"), "back");
  sent.length = 0;
  box.remove();
  await wait();
  T.eq(sent.length === 1 && sent[0].items.length, 0, "removed with the element");
  host.tabBar = original;
  host.setAccent = originalAccent;
});

T.test("bottom-nav native: the system's icons are the line ones, with the page's stroke", async (T) => {
  const { setIcons } = await import("../../src/core/icons.js");
  const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${d}"/></svg>`;
  // Lines along the edges; the filled version is a solid square.
  setIcons({
    "test-tab": line("M2 2h20M2 22h20"),
    "test-tab:filled": `<svg viewBox="0 0 24 24" fill="currentColor"><rect width="24" height="24"/></svg>`,
  });
  const host = await enableRaylang();
  const original = host.tabBar;
  const sent = [];
  host.tabBar = (items) => { sent.push(items); return Promise.resolve(true); };
  const wait = () => new Promise((r) => setTimeout(r, 50));
  const box = await mount(`<ray-bottom-nav native>
    <ray-bottom-nav-item value="a" label="A" icon="test-tab"></ray-bottom-nav-item>
    <ray-bottom-nav-item value="b" label="B" icon="test-tab"></ray-bottom-nav-item>
  </ray-bottom-nav>`);
  const nav = box.querySelector("ray-bottom-nav");
  await wait();
  // How much of the image is painted, and whether its middle is.
  const ink = async (png) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 3; i < d.length; i += 4) sum += d[i];
    const mid = g.getImageData(c.width / 2, c.height / 2, 1, 1).data[3];
    return { sum, mid };
  };
  const first = await ink(sent[sent.length - 1][0].image);
  T.eq(first.mid, 0, "the line version, not the filled one, even on the current tab");
  T.eq(sent[sent.length - 1][0].image, sent[sent.length - 1][1].image, "the same image for every tab");
  const wrap = nav.querySelector("ray-bottom-nav-item").shadowRoot.querySelector(".icon-wrap");
  T.eq(getComputedStyle(wrap.querySelector("svg")).strokeWidth, "1.75px", "the page's stroke");
  nav.style.setProperty("--ray-bottom-nav-icon-stroke", "4");
  nav.style.setProperty("--ray-bottom-nav-icon-size", "2rem");
  nav.native = false;
  await wait();
  T.eq(getComputedStyle(wrap.querySelector("svg")).strokeWidth, "4px", "--ray-bottom-nav-icon-stroke on the page");
  T.eq(wrap.querySelector("svg").getBoundingClientRect().width, 32, "--ray-bottom-nav-icon-size");
  nav.native = true;
  await wait();
  const thick = await ink(sent[sent.length - 1][0].image);
  T.ok(thick.sum > first.sum * 1.8, `and on the system's bar: ${thick.sum} against ${first.sum}`);
  host.tabBar = original;
  box.remove();
  await wait();
});

T.test("bottom-nav native: hidden at start and leaving the page take the system's bar away", async (T) => {
  const host = await enableRaylang();
  const original = host.tabBar;
  const sent = [];
  host.tabBar = (items) => { sent.push(items); return Promise.resolve(true); };
  const wait = () => new Promise((r) => setTimeout(r, 50));
  // A page with no bar of its own, after one that had it.
  const box = await mount(`<ray-bottom-nav native hidden>
    <ray-bottom-nav-item value="home" label="Home" icon="home"></ray-bottom-nav-item>
  </ray-bottom-nav>`);
  const nav = box.querySelector("ray-bottom-nav");
  await wait();
  T.eq(sent.length === 1 && sent[0].length, 0, "hidden at start: the bar an earlier page left is removed");
  nav._nativeSync();
  await wait();
  T.eq(sent.length, 1, "only once");
  nav.hidden = false;
  await wait();
  T.eq(sent[sent.length - 1].length, 1, "shown: the system's bar");
  T.ok(nav.hasAttribute("data-native"));
  dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
  T.eq(sent[sent.length - 1].length, 0, "leaving the page removes it");
  T.ok(!nav.hasAttribute("data-native"), "and the page's bar is back");
  dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  await wait();
  T.eq(sent[sent.length - 1].length, 1, "back from the page cache: it shows again");
  T.ok(nav.hasAttribute("data-native"));
  const count = sent.length;
  dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false }));
  await wait();
  T.eq(sent.length, count, "a first load sends nothing new");
  host.tabBar = original;
  box.remove();
  await wait();
});

T.test("bottom-nav native: a sync during a pending tab_bar still finishes the bar", async (T) => {
  const host = await enableRaylang();
  const original = host.tabBar;
  const calls = [];
  // The system answers when the test says so.
  host.tabBar = (items) => new Promise((resolve) => calls.push({ items, resolve }));
  const box = await mount(`<ray-bottom-nav>
    <ray-bottom-nav-item value="home" label="Home" icon="home"></ray-bottom-nav-item>
    <ray-bottom-nav-item value="inbox" label="Inbox" icon="inbox"></ray-bottom-nav-item>
  </ray-bottom-nav>`);
  const nav = box.querySelector("ray-bottom-nav");
  const wait = () => new Promise((r) => setTimeout(r, 50));
  nav.native = true;
  await wait();
  T.eq(calls.length, 1, "the first call is on its way");
  // The page touches the bar again (a translation, a value) with the same tabs.
  nav.querySelector('[value="home"]').label = "Home";
  nav._nativeSync();
  await wait();
  T.eq(calls.length, 1, "the same tabs are not sent twice");
  calls[0].resolve(true);
  await wait();
  T.ok(nav.hasAttribute("data-native"), "the system's bar takes over once it answers");
  const change = changed(nav);
  document.dispatchEvent(new CustomEvent("ray-elements:tab", { detail: { index: 1 } }));
  await change;
  T.eq(nav.value, "inbox", "and its taps arrive");
  await wait();
  calls.forEach((c) => c.resolve(true));
  // Hidden while a call is on its way: the system's bar is taken away.
  calls.length = 0;
  nav.querySelector('[value="inbox"]').badge = "2";
  await wait();
  T.eq(calls.length, 1, "a new badge on its way");
  nav.hidden = true;
  await wait();
  T.eq(calls[calls.length - 1].items.length, 0, "hidden meanwhile: the bar is removed");
  calls.forEach((c) => c.resolve(true));
  await wait();
  T.ok(!nav.hasAttribute("data-native"), "and the late answer does not bring it back");
  host.tabBar = original;
  box.remove();
  await wait();
  calls.forEach((c) => c.resolve(true));
});
