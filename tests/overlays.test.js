// page: docs/components/all.html
//
// Phase 2 in the real webview: dialog, popover, tooltip, menu, notifications,
// tabs, segmented control, accordion.

const T = window.__rayTest;
const tags = ["ray-select", "ray-dialog", "ray-popover", "ray-tooltip", "ray-menu", "ray-menu-item", "ray-toaster", "ray-notification", "ray-tabs", "ray-tab", "ray-tab-panel", "ray-segmented-control", "ray-accordion", "ray-accordion-item"];
await Promise.all(tags.map((t) => customElements.whenDefined(t)));
const { confirmDialog } = await import("../../src/components/dialog/dialog.js");
const { notify, updateNotification, hideNotification, clearNotifications } = await import("../../src/components/notification/notification.js");

async function until(test, ms = 3000) {
  const end = performance.now() + ms;
  while (!test()) {
    if (performance.now() > end) return false;
    await new Promise((r) => setTimeout(r, 20));
  }
  return true;
}

async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const key = (el, k, extra = {}) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, composed: true, cancelable: true, ...extra }));
const deepActive = () => {
  let a = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};

// --- dialog -----------------------------------------------------------------

T.test("dialog: opened by a tap or a click, focus lights no ring on a button or a tab", async (T) => {
  const box = await mount(`<ray-dialog label="Help"><ray-button>One</ray-button><ray-button>Two</ray-button></ray-dialog>
    <ray-drawer label="New" position="bottom"><ray-button>Kind</ray-button><ray-input label="Title"></ray-input></ray-drawer>
    <ray-dialog label="Form"><ray-input label="Name"></ray-input><ray-button>Save</ray-button></ray-dialog>`);
  const [help, form] = box.querySelectorAll("ray-dialog");
  const drawer = box.querySelector("ray-drawer");
  const open = async (d) => { d.show(); await T.settle(); await T.settle(); };
  const close = async (d) => { d.open = false; await T.settle(); };
  // A pointer: the panel takes the focus (still inside, so Tab reaches the content).
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await open(help);
  T.eq(deepActive(), help.dialog, "the panel, not the first button");
  await close(help);
  await open(drawer);
  T.eq(deepActive(), drawer.dialog, "a drawer's panel too");
  await close(drawer);
  await open(form);
  T.eq(deepActive()?.tagName, "INPUT", "a field first is still focused");
  await close(form);
  // The keyboard: the first focusable, as before.
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await open(help);
  T.eq(document.activeElement, help.querySelector("ray-button"), "from the keyboard, the first button");
  await close(help);
  box.remove();
});

T.test("dialog: opens modal, focuses content, locks scroll, restores focus", async (T) => {
  const box = await mount(`<button id="opener">open</button><ray-dialog label="Rename"><input id="name" autofocus><ray-button data-dialog-close="save">Save</ray-button></ray-dialog>`);
  const d = box.querySelector("ray-dialog");
  const opener = box.querySelector("#opener");
  opener.focus();
  let opened = 0;
  d.addEventListener("ray-open", () => opened++);
  d.show();
  await T.settle();
  T.eq(d.dialog.open, true, "native dialog open");
  T.eq(d.dialog.matches(":modal"), true, "modal");
  T.eq(opened, 1);
  T.eq(document.activeElement.id, "name", "autofocus element focused");
  T.eq(document.documentElement.style.overflow, "hidden", "scroll locked");
  T.eq(d.dialog.getAttribute("aria-labelledby"), "title");
  let closed = null;
  d.addEventListener("ray-close", (e) => { closed = e.detail.returnValue; });
  box.querySelector("ray-button").click();
  await T.settle();
  T.eq(d.open, false);
  T.eq(closed, "save", "returnValue from data-dialog-close");
  T.eq(document.activeElement, opener, "focus restored");
  T.eq(document.documentElement.style.overflow, "", "scroll unlocked");
  box.remove();
});

T.test("dialog: overlay blur from the token, a subtree and the overlay-blur attribute", async (T) => {
  const { configure } = await import("../../src/core/core.js");
  const box = await mount(`<ray-dialog label="Blur"><p>x</p></ray-dialog><div style="--ray-overlay-blur: 9px"><ray-drawer label="Side"><p>y</p></ray-drawer></div>`);
  const d = box.querySelector("ray-dialog");
  const dr = box.querySelector("ray-drawer");
  const blur = (el) => {
    const cs = getComputedStyle(el.dialog, "::backdrop");
    return cs.backdropFilter || cs.webkitBackdropFilter;
  };
  d.show();
  await T.settle();
  T.eq(blur(d), "blur(4px)", "default: [overlay] blur");
  const bg = getComputedStyle(d.dialog, "::backdrop").backgroundColor;
  T.ok(bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent", `overlay color (${bg})`);
  d.setAttribute("overlay-blur", "12");
  await T.settle();
  T.eq(blur(d), "blur(12px)", "a number is px");
  d.overlayBlur = "none";
  await T.settle();
  T.eq(blur(d), "blur(0px)", "none turns it off");
  d.removeAttribute("overlay-blur");
  d.overlayBlur = undefined;
  await T.settle();
  T.eq(blur(d), "blur(4px)", "unset: back to the inherited value");
  d.close();
  await T.settle();
  dr.show();
  await T.settle();
  T.eq(blur(dr), "blur(9px)", "the drawer follows its subtree");
  dr.close();
  await T.settle();
  configure({ defaults: { "ray-dialog": { overlayBlur: "2px" } } });
  const d2 = document.createElement("ray-dialog");
  box.append(d2);
  d2.show();
  await T.settle();
  T.eq(blur(d2), "blur(2px)", "configure() defaults");
  d2.close();
  await T.settle();
  configure({ defaults: { "ray-dialog": { overlayBlur: undefined } } });
  box.remove();
});

T.test("dialog: Escape closes; persistent and preventDefault keep it open", async (T) => {
  const box = await mount(`<ray-dialog label="X"><p>Body</p></ray-dialog>`);
  const d = box.querySelector("ray-dialog");
  const escape = () => d.dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
  d.show();
  await T.settle();
  T.eq(deepActive(), d.dialog, "no focusable content: the panel focused (Tab reaches the close button)");
  escape();
  await T.settle();
  T.eq(d.open, false, "Escape closes");
  d.persistent = true;
  d.show();
  await T.settle();
  escape();
  await T.settle();
  T.eq(d.open, true, "persistent ignores Escape");
  d.persistent = false;
  const veto = (e) => e.preventDefault();
  d.addEventListener("ray-request-close", veto);
  escape();
  await T.settle();
  T.eq(d.open, true, "ray-request-close canceled");
  d.removeEventListener("ray-request-close", veto);
  d.close("done");
  await T.settle();
  T.eq(d.returnValue, "done");
  box.remove();
});

T.test("dialog: description, free size and height, radius", async (T) => {
  const box = await mount(`<ray-dialog label="Settings" description="Project ray-remote" size="70%" height="70%" radius="none"><p>Body</p></ray-dialog>`);
  const d = box.querySelector("ray-dialog");
  d.show();
  await T.settle();
  const desc = d.shadowRoot.querySelector("#description");
  T.eq(desc.hidden, false);
  T.eq(desc.textContent, "Project ray-remote");
  T.eq(d.dialog.getAttribute("aria-describedby"), "description");
  const r = d.dialog.getBoundingClientRect();
  const want = Math.min(Math.max(innerWidth * 0.7, 640), innerWidth - 32);
  T.ok(Math.abs(r.width - want) <= 2, `width ${r.width} ≈ ${want}`);
  const wantH = Math.min(Math.max(innerHeight * 0.7, 480), innerHeight - 64);
  T.ok(Math.abs(r.height - wantH) <= 2, `height ${r.height} ≈ ${wantH}`);
  T.eq(getComputedStyle(d.dialog).borderTopLeftRadius, "0px");
  d.description = "";
  d.size = "sm";
  await T.settle();
  T.eq(desc.hidden, true);
  T.eq(d.dialog.hasAttribute("aria-describedby"), false);
  T.ok(d.dialog.getBoundingClientRect().width <= 380 + 1, "back to a preset");
  d.close();
  await T.settle();
  box.remove();
});

T.test("dialog: hide-close hides the close button", async (T) => {
  const box = await mount(`<ray-dialog label="X" hide-close><ray-button>OK</ray-button></ray-dialog>`);
  const d = box.querySelector("ray-dialog");
  d.show();
  await T.settle();
  T.eq(getComputedStyle(d.shadowRoot.querySelector(".close")).display, "none");
  d.close();
  await T.settle();
  box.remove();
});

T.test("dialog, drawer, command-palette: ray-close without the native close event, once (finding #621)", async (T) => {
  // Chromium sends the native close with a frame: a window that does not
  // paint never gets it. Swallow it on the way down to the <dialog>.
  const swallow = (el) => el.shadowRoot.addEventListener("close", (e) => e.stopPropagation(), true);
  for (const tag of ["ray-dialog", "ray-drawer", "ray-command-palette"]) {
    const box = await mount(`<${tag} label="X"></${tag}>`);
    const el = box.firstElementChild;
    let closes = 0;
    el.addEventListener("ray-close", () => closes++);
    el.open = true;
    await T.settle();
    swallow(el);
    el.open = false;
    T.ok(await until(() => closes === 1), `${tag}: ray-close without the native event`);
    T.ok(!el.dialog.open, `${tag}: closed`);
    // With the native event too (it comes after): still once.
    const box2 = await mount(`<${tag} label="Y"></${tag}>`);
    const el2 = box2.firstElementChild;
    let closes2 = 0;
    el2.addEventListener("ray-close", () => closes2++);
    el2.open = true;
    await T.settle();
    el2.open = false;
    await until(() => closes2 > 0);
    await new Promise((r) => setTimeout(r, 100));
    T.eq(closes2, 1, `${tag}: once with the native event`);
    el2.open = true;
    await T.settle();
    el2.open = false;
    await until(() => closes2 > 1);
    await new Promise((r) => setTimeout(r, 100));
    T.eq(closes2, 2, `${tag}: once per opening`);
    box.remove();
    box2.remove();
  }
  const p = confirmDialog({ label: "Delete?", confirmLabel: "Delete" });
  await T.settle();
  const d = document.querySelector("body > ray-dialog");
  swallow(d);
  [...d.querySelectorAll("ray-button")].find((b) => b.textContent === "Delete").click();
  T.eq(await Promise.race([p, new Promise((r) => setTimeout(() => r("timeout"), 2000))]), true, "confirmDialog answers");
});

T.test("dialog: confirmDialog resolves with the choice", async (T) => {
  const p = confirmDialog({ label: "Delete?", message: "Sure?", confirmLabel: "Delete", color: "red" });
  await T.settle();
  const d = document.querySelector("body > ray-dialog");
  T.ok(d, "dialog appended");
  T.eq(d.label, "Delete?");
  const del = [...d.querySelectorAll("ray-button")].find((b) => b.textContent === "Delete");
  T.eq(document.activeElement, del, "focus on the confirm button (rendered after the dialog opened)");
  del.click();
  T.eq(await p, true);
  T.eq(document.querySelector("body > ray-dialog"), null, "removed");
  const p2 = confirmDialog({});
  await T.settle();
  document.querySelector("body > ray-dialog").dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
  T.eq(await p2, false, "Escape -> false");
});

// --- popover ----------------------------------------------------------------

T.test("popover: toggles, aria-expanded, positioned below, light dismiss syncs", async (T) => {
  const box = await mount(`<div style="position: fixed; top: 20px; left: 20px"><ray-popover><ray-button slot="trigger">Open</ray-button><p>Content</p></ray-popover></div>`);
  const pop = box.querySelector("ray-popover");
  const trigger = box.querySelector("ray-button");
  T.eq(trigger.getAttribute("aria-haspopup"), "dialog");
  T.eq(trigger.shadowRoot.querySelector("button").getAttribute("aria-haspopup"), "dialog", "mirrored to the inner button");
  trigger.click();
  await T.settle();
  T.eq(pop.open, true);
  T.eq(pop.panel.matches(":popover-open"), true);
  T.eq(trigger.getAttribute("aria-expanded"), "true");
  T.eq(trigger.shadowRoot.querySelector("button").getAttribute("aria-expanded"), "true");
  const t = trigger.getBoundingClientRect();
  const p = pop.panel.getBoundingClientRect();
  T.ok(p.top >= t.bottom, `below the trigger (${p.top} >= ${t.bottom})`);
  T.ok(p.left >= 0 && p.right <= document.documentElement.clientWidth, "inside the viewport");
  let closes = 0;
  pop.addEventListener("ray-close", () => closes++);
  pop.panel.hidePopover();  // what Escape / an outside click do
  await T.settle();
  T.eq(pop.open, false, "open synced after light dismiss");
  T.eq(trigger.getAttribute("aria-expanded"), "false");
  T.eq(closes, 1);
  box.remove();
});

T.test("popover: flips to the top when there is no room below", async (T) => {
  const box = await mount(`<div style="position: fixed; left: 20px; bottom: 4px"><ray-popover><button slot="trigger">x</button><div style="height: 200px; width: 100px">tall</div></ray-popover></div>`);
  const pop = box.querySelector("ray-popover");
  pop.open = true;
  await T.settle();
  T.eq(pop.panel.dataset.placement, "top-center");
  T.ok(pop.panel.getBoundingClientRect().bottom <= box.querySelector("button").getBoundingClientRect().top, "above");
  box.remove();
});

// --- tooltip ----------------------------------------------------------------

T.test("tooltip: describes its trigger, opens on focus, closes on Escape", async (T) => {
  const box = await mount(`<ray-tooltip label="Saves to disk" open-delay="0"><ray-button>Save</ray-button></ray-tooltip>`);
  const tip = box.querySelector("ray-tooltip");
  const btn = box.querySelector("ray-button");
  const ids = btn.getAttribute("aria-describedby").split(" ");
  const desc = document.getElementById(ids[ids.length - 1]);
  T.eq(desc?.textContent, "Saves to disk", "aria-describedby -> label text");
  const inner = btn.shadowRoot.querySelector("button");
  if ("ariaDescribedByElements" in inner) T.eq(inner.ariaDescribedByElements?.[0], desc, "inner button references it");
  T.eq(btn.hasAttribute("aria-expanded"), false, "not a popup trigger");
  btn.focus();
  await T.settle();
  T.eq(tip.open, true, "focus opens");
  T.eq(tip.panel.getAttribute("role"), "tooltip");
  T.eq(tip.panel.textContent, "Saves to disk");
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await T.settle();
  T.eq(tip.open, false, "Escape closes");
  box.remove();
});

T.test("tooltip: for-titles serves every title and data-tooltip, without wrapping", async (T) => {
  const box = await mount(`<ray-tooltip for-titles open-delay="0"></ray-tooltip>
    <div style="position: fixed; top: 80px; left: 40px; display: flex; gap: 8px">
      <button id="save" title="Save file">S</button>
      <div id="row" title="A row"><span id="cell">cell</span></div>
      <button id="data" data-tooltip="From data" title="ignored">D</button>
      <span id="host"></span>
      <span id="plain">plain</span>
    </div>`);
  const tip = box.querySelector("ray-tooltip");
  const host = box.querySelector("#host");
  // The real pointer over the window (a layout change under it fires
  // pointerover too) would move the tooltip: only the test's events count.
  const real = (e) => { if (e.isTrusted) e.stopImmediatePropagation(); };
  for (const type of ["pointerover", "pointerout", "pointerdown"]) window.addEventListener(type, real, true);
  host.attachShadow({ mode: "open" }).innerHTML = `<b id="inner" title="In a shadow root">i</b>`;
  const $ = (id) => box.querySelector(`#${id}`);
  const shown = () => tip.panel.matches(":popover-open");
  const over = (el) => el.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, composed: true, pointerType: "mouse" }));
  const out = (el, to) => el.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, composed: true, pointerType: "mouse", relatedTarget: to }));
  over($("save"));
  T.ok(await until(shown), "shows over a [title]");
  T.eq(tip.panel.textContent, "Save file");
  T.eq($("save").hasAttribute("title"), false, "its title is set aside: no native tooltip on top");
  T.eq(tip.anchor, $("save"), "placed against it");
  out($("save"), $("cell"));
  over($("cell"));
  T.eq(tip.open, true, "to the next one while it shows: at once");
  T.eq($("save").getAttribute("title"), "Save file", "the title is back on leaving");
  await T.settle();
  T.eq(tip.panel.textContent, "A row", "a child's pointer counts as its titled parent");
  T.eq(tip.anchor, $("row"));
  out($("cell"), $("row"));
  T.eq(tip.anchor, $("row"), "onto the parent itself: it stays");
  out($("row"), $("plain"));
  T.ok(await until(() => !shown()), "leaving to an element with no title: it hides");
  T.eq($("row").getAttribute("title"), "A row");
  over($("data"));
  T.ok(await until(shown));
  T.eq(tip.panel.textContent, "From data", "data-tooltip wins over title");
  out($("data"), $("plain"));
  T.ok(await until(() => !shown()));
  over(host.shadowRoot.querySelector("#inner"));
  T.ok(await until(shown), "in a shadow root too");
  T.eq(tip.panel.textContent, "In a shadow root");
  out(host.shadowRoot.querySelector("#inner"), $("plain"));
  T.ok(await until(() => !shown()));
  $("save").focus();
  T.ok(await until(shown), "keyboard focus shows it");
  T.eq($("save").getAttribute("title"), "Save file", "by focus the title stays (the accessible description)");
  $("save").blur();
  T.ok(await until(() => !shown()), "blur hides it");
  tip.forTitles = false;
  await T.settle();
  over($("save"));
  await wait(50);
  T.eq(shown(), false, "without for-titles it no longer listens");
  for (const type of ["pointerover", "pointerout", "pointerdown"]) window.removeEventListener(type, real, true);
  box.remove();
});

// --- menu -------------------------------------------------------------------

T.test("menu: keyboard opens, moves, skips disabled, typeahead, selects", async (T) => {
  const box = await mount(`<ray-menu>
    <ray-button slot="trigger">File</ray-button>
    <ray-menu-item value="new">New</ray-menu-item>
    <ray-menu-item value="open">Open</ray-menu-item>
    <ray-menu-item value="save" disabled>Save</ray-menu-item>
    <ray-menu-divider></ray-menu-divider>
    <ray-menu-item value="quit">Quit</ray-menu-item>
  </ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const trigger = box.querySelector("ray-button");
  const items = menu.items;
  T.eq(trigger.getAttribute("aria-haspopup"), "menu");
  T.eq(items[0].internals.role, "menuitem");
  T.eq(menu.panel.getAttribute("role"), "menu");
  trigger.focus();
  key(trigger, "ArrowDown");
  await T.settle();
  T.eq(menu.open, true, "ArrowDown opens");
  T.eq(document.activeElement, items[0], "first item focused");
  key(items[0], "ArrowDown");
  T.eq(document.activeElement, items[1]);
  key(items[1], "ArrowDown");
  T.eq(document.activeElement, items[3], "disabled skipped");
  key(items[3], "ArrowDown");
  T.eq(document.activeElement, items[0], "wraps");
  key(items[0], "End");
  T.eq(document.activeElement, items[3]);
  key(items[3], "o");
  T.eq(document.activeElement, items[1], "typeahead 'o' -> Open");
  let chosen = null;
  menu.addEventListener("ray-select", (e) => { chosen = e.detail.value; });
  key(items[1], "Enter");
  await T.settle();
  T.eq(chosen, "open");
  T.eq(menu.open, false, "closes on select");
  T.eq(document.activeElement, trigger, "focus back to the trigger");
  items[2].click();
  T.eq(chosen, "open", "disabled item cannot be chosen");
  box.remove();
});

T.test("menu and trap-focus popover: opened by a tap or a click, no item or button lit", async (T) => {
  const box = await mount(`<ray-menu>
    <ray-button slot="trigger">File</ray-button>
    <ray-menu-item value="new">New</ray-menu-item>
    <ray-menu-item value="open">Open</ray-menu-item>
  </ray-menu>
  <ray-popover trap-focus><ray-button slot="trigger" id="pop-trigger">Share</ray-button><ray-button id="pop-copy">Copy link</ray-button></ray-popover>
  <ray-popover trap-focus><ray-button slot="trigger">Rename</ray-button><ray-input label="Name"></ray-input></ray-popover>`);
  const menu = box.querySelector("ray-menu");
  const items = menu.items;
  const [share, rename] = box.querySelectorAll("ray-popover");
  const pointer = () => document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  pointer();
  menu.querySelector("ray-button").click();
  await T.settle();
  T.eq(menu.open, true, "a click opens");
  T.eq(deepActive(), menu.panel, "the panel, no item marked");
  key(menu.panel, "n");
  T.eq(document.activeElement, items[0], "typeahead from the panel finds the first item too");
  menu.open = false;
  await T.settle();
  menu.open = true; // the same way: the panel again (a click right after closing is ignored)
  await T.settle();
  T.eq(deepActive(), menu.panel, "the panel again");
  key(menu.panel, "ArrowDown");
  T.eq(document.activeElement, items[0], "ArrowDown reaches the first item");
  menu.open = false;
  await T.settle();
  pointer();
  share.open = true;
  await T.settle();
  T.eq(deepActive(), share.panel, "a trap-focus popover: its panel, not its trigger nor a button");
  share.open = false;
  await T.settle();
  pointer();
  rename.open = true;
  await T.settle();
  T.eq(deepActive()?.tagName, "INPUT", "a field first is focused");
  rename.open = false;
  await T.settle();
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  share.open = true;
  await T.settle();
  T.eq(document.activeElement, box.querySelector("#pop-copy"), "from the keyboard, the first button (not the trigger)");
  share.open = false;
  await T.settle();
  box.remove();
});

T.test("menu: checkbox and radio items", async (T) => {
  const box = await mount(`<ray-menu keep-open>
    <ray-button slot="trigger">View</ray-button>
    <ray-menu-item type="checkbox" value="wrap" checked>Word wrap</ray-menu-item>
    <ray-menu-item type="radio" name="mode" value="text" checked>Text</ray-menu-item>
    <ray-menu-item type="radio" name="mode" value="file">File</ray-menu-item>
    <ray-menu-item type="radio" name="sort" value="name" checked>By name</ray-menu-item>
    <ray-menu-item value="plain">Plain</ray-menu-item>
  </ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const [wrap, text, file, byName, plain] = menu.items;
  const mark = (i) => getComputedStyle(i.shadowRoot.querySelector('[part="mark"]'));
  T.eq([wrap, text, plain].map((i) => i.internals.role).join(), "menuitemcheckbox,menuitemradio,menuitem");
  T.eq(wrap.internals.ariaChecked, "true");
  T.eq(file.internals.ariaChecked, "false");
  T.eq(plain.internals.ariaChecked, null, "a plain item has no aria-checked");
  T.eq(mark(wrap).visibility, "visible", "checked: the mark shows");
  T.eq(mark(file).display !== "none" && mark(file).visibility === "hidden", true, "unchecked: its column is kept");
  T.eq(mark(plain).display, "none", "a plain item has no mark column");
  let seen = null;
  menu.addEventListener("ray-select", (e) => { seen = `${e.detail.value}:${e.detail.item.checked}`; });
  wrap.click();
  await T.settle();
  T.eq(seen, "wrap:false", "checkbox toggled before ray-select");
  T.eq(wrap.internals.ariaChecked, "false");
  file.click();
  await T.settle();
  T.eq(`${text.checked},${file.checked},${byName.checked}`, "false,true,true", "one radio per name");
  file.click();
  await T.settle();
  T.eq(file.checked, true, "choosing a checked radio keeps it checked");
  box.remove();
});

T.test("menu: context mode opens at the pointer", async (T) => {
  const box = await mount(`<div style="position: fixed; top: 20px; left: 20px"><ray-menu context><div slot="trigger" style="width: 300px; height: 100px"></div><ray-menu-item>Copy</ray-menu-item></ray-menu></div>`);
  const menu = box.querySelector("ray-menu");
  const area = box.querySelector("[slot=trigger]");
  T.eq(area.hasAttribute("aria-haspopup"), false, "the area is not a popup button");
  const r = area.getBoundingClientRect();
  const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 50, clientY: r.top + 30 });
  area.dispatchEvent(ev);
  await T.settle();
  T.eq(ev.defaultPrevented, true, "native menu suppressed");
  T.eq(menu.open, true);
  // The assigned position (the rect is mid scale-in animation).
  const left = parseFloat(menu.panel.style.left);
  const top = parseFloat(menu.panel.style.top);
  T.ok(Math.abs(left - (r.left + 50)) <= 1 && Math.abs(top - (r.top + 30 + 4)) <= 1, `at the pointer (${left},${top})`);
  menu.open = false;
  box.remove();
});

T.test("menu: openAt from code, focus back, the pointer moves the focus, keep-open on an item", async (T) => {
  const box = await mount(`<button id="origin" style="position: fixed; top: 40px; left: 300px">Row</button>
  <ray-menu>
    <ray-menu-item value="cut">Cut</ray-menu-item>
    <ray-menu-item value="copy" type="checkbox" checked>Copy path</ray-menu-item>
    <ray-menu-item value="pin" type="checkbox" keep-open>Pin</ray-menu-item>
    <ray-menu-item value="gone" disabled>Gone</ray-menu-item>
  </ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const origin = box.querySelector("#origin");
  const [cut, copy, pin, gone] = menu.items;
  origin.focus();
  menu.openAt({ x: 120, y: 80 }, { focus: "checked" });
  await T.settle();
  T.eq(menu.open, true, "opens with no trigger");
  T.eq(document.activeElement, copy, "focus: checked lights the checked item");
  T.ok(Math.abs(parseFloat(menu.panel.style.left) - 120) <= 1 && Math.abs(parseFloat(menu.panel.style.top) - 84) <= 1, `at the point (${menu.panel.style.left},${menu.panel.style.top})`);
  // The pointer moves the focus; the arrows then move it on, one row lit.
  const move = (el) => el.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, composed: true, pointerType: "mouse" }));
  move(cut);
  T.eq(document.activeElement, cut, "the pointer focuses the row under it");
  key(cut, "ArrowDown");
  T.eq(document.activeElement, copy);
  const bg = (el) => getComputedStyle(el).backgroundColor;
  T.ok(bg(cut) !== bg(copy), "the row under the still pointer is no longer lit");
  move(gone);
  T.eq(deepActive(), menu.panel, "over a disabled row none is lit");
  // keep-open on one item only.
  pin.click();
  await T.settle();
  T.eq(menu.open, true, "a keep-open item leaves it open");
  T.eq(pin.checked, true);
  cut.focus();
  menu.open = false;
  T.ok(await until(() => !menu.panel.matches(":popover-open")), "closes");
  T.eq(document.activeElement, origin, "focus back to where it was");
  // Beside an element, the first item from the option.
  menu.openAt(origin, { focus: "first" });
  await T.settle();
  T.eq(document.activeElement, cut, "focus: first");
  const r = origin.getBoundingClientRect();
  T.ok(Math.abs(parseFloat(menu.panel.style.top) - (r.bottom + 4)) <= 1, `under the element (${menu.panel.style.top} vs ${r.bottom + 4})`);
  cut.click();
  T.ok(await until(() => !menu.panel.matches(":popover-open")), "an item without keep-open closes it");
  T.eq(document.activeElement, origin, "and the focus comes back");
  box.remove();
});

T.test("menu: ray-request-open comes before it opens; cancelling keeps it closed", async (T) => {
  const box = await mount(`<ray-menu><ray-button slot="trigger">Actions</ray-button><ray-menu-item value="a">A</ray-menu-item></ray-menu>`);
  const menu = box.querySelector("ray-menu");
  const trigger = menu.querySelector("[slot=trigger]");
  const seen = [];
  let cancel = true;
  menu.addEventListener("ray-request-open", (e) => {
    seen.push(`${e.detail.event.type}:${Boolean(menu.open)}`);
    if (cancel) e.preventDefault();
  });
  trigger.click();
  await T.settle();
  T.ok(!menu.open, "cancelled");
  trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
  await T.settle();
  T.ok(!menu.open, "cancelled from the keyboard too");
  cancel = false;
  trigger.click();
  await T.settle();
  T.eq(menu.open, true, "opens");
  trigger.click();
  await T.settle();
  T.ok(!menu.open, "closing asks nothing");
  T.eq(seen.join(), "click:false,keydown:false,click:false");
  box.remove();
});

T.test("tabs: too many for the width — the hidden edge is marked, the wheel scrolls, the selected tab shows", async (T) => {
  const names = ["Params", "Headers", "Body", "Auth", "Tests", "Variables", "Scripts", "Settings"];
  const tabs = names.map((n) => `<ray-tab value="${n}">${n}</ray-tab>`).join("");
  const box = await mount(`<ray-tabs style="width: 220px">${tabs}</ray-tabs><ray-tabs style="width: 220px" dir="rtl">${tabs}</ray-tabs><ray-tabs style="width: 900px">${tabs}</ray-tabs>`);
  const [el, rtl, wide] = box.querySelectorAll("ray-tabs");
  const list = el.shadowRoot.querySelector('[part="list"]');
  const marks = (t) => `${t.hasAttribute("data-overflow-start")},${t.hasAttribute("data-overflow-end")}`;
  T.eq(marks(el), "false,true", "at the start: more at the end");
  T.ok(getComputedStyle(list).maskImage !== "none" || getComputedStyle(list).webkitMaskImage !== "none", "the end fades");
  T.eq(marks(wide), "false,false", "all fit: no marks");
  T.eq(getComputedStyle(wide.shadowRoot.querySelector('[part="list"]')).webkitMaskImage, "none", "and no fade");
  el.value = "Settings";
  await T.settle();
  const last = el.querySelector('ray-tab[value="Settings"]').getBoundingClientRect();
  const l = list.getBoundingClientRect();
  T.ok(last.right <= l.right + 1 && last.left >= l.left - 1, "the selected tab scrolled into view");
  T.eq(marks(el), "true,false", "now more at the start");
  const wheel = (dy) => {
    const e = new WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true });
    list.dispatchEvent(e);
    return e.defaultPrevented;
  };
  T.eq(wheel(120), false, "at the end the wheel is the page's");
  const before = list.scrollLeft;
  T.eq(wheel(-120), true, "a vertical wheel scrolls the list");
  T.ok(list.scrollLeft < before, `back toward the start (${before} → ${list.scrollLeft})`);
  T.eq(marks(rtl), "false,true", "right to left: more at the end (the left)");
  rtl.value = "Settings";
  await T.settle();
  T.ok(rtl.shadowRoot.querySelector('[part="list"]').scrollLeft < 0, "scrolled toward the left");
  T.eq(marks(rtl), "true,false");
  box.remove();
});

T.test("tabs: count, a small number after the label", async (T) => {
  const box = await mount(`<ray-tabs><ray-tab value="a">Tests</ray-tab><ray-tab value="b" count="2">Headers</ray-tab></ray-tabs>`);
  const [a, b] = box.querySelectorAll("ray-tab");
  const count = (t) => t.shadowRoot.querySelector('[part="count"]');
  T.eq(getComputedStyle(count(a)).display, "none", "no count: nothing");
  T.eq(count(b).textContent, "2");
  T.ok(parseFloat(getComputedStyle(count(b)).fontSize) < parseFloat(getComputedStyle(b).fontSize), "smaller than the label");
  a.count = "99+";
  await T.settle();
  T.eq(a.getAttribute("count"), "99+", "reflected");
  T.eq(count(a).textContent, "99+");
  a.count = "";
  await T.settle();
  T.eq(getComputedStyle(count(a)).display, "none", "emptied: gone");
  box.remove();
});

// --- notifications ----------------------------------------------------------

T.test("notify: shows in a live region, updates, hides, auto-closes", async (T) => {
  clearNotifications();
  const id = notify({ title: "Saved", message: "On disk", autoClose: false });
  await T.settle();
  const toaster = document.querySelector("ray-toaster");
  T.ok(toaster, "toaster created");
  T.eq(toaster.getAttribute("aria-live"), "polite");
  T.eq(toaster.matches(":popover-open"), true, "in the top layer");
  const sheet = toaster.shadowRoot.adoptedStyleSheets.map((s) => [...s.cssRules].map((r) => r.cssText).join("\n")).join("\n");
  T.ok(/position\^="top"[^}]*top: calc\(env\(safe-area-inset-top, 0px\)/.test(sheet), "clear of the notch");
  T.ok(/position\^="bottom"[^}]*bottom: calc\(env\(safe-area-inset-bottom, 0px\)/.test(sheet), "clear of the home indicator");
  // Clear of a full_content title bar at the top, and moved by --ray-toaster-offset.
  const root = document.documentElement;
  const edge = () => toaster.getBoundingClientRect();
  toaster.setAttribute("position", "top-end");
  T.eq(Math.round(edge().top), 0, "at the top edge");
  root.style.setProperty("--ray-titlebar-height", "28px");
  T.eq(Math.round(edge().top), 28, "below the title bar");
  root.style.setProperty("--ray-toaster-offset", "12px");
  T.eq(Math.round(edge().top), 40, "and the offset");
  toaster.setAttribute("position", "bottom-end");
  T.eq(Math.round(innerHeight - edge().bottom), 12, "the offset at the bottom; the title bar not");
  root.style.removeProperty("--ray-titlebar-height");
  root.style.removeProperty("--ray-toaster-offset");
  toaster.removeAttribute("position");
  const el = toaster.querySelector(`[data-notification-id="${id}"]`);
  T.eq(el.label, "Saved");
  T.eq(el.textContent, "On disk");
  updateNotification(id, { title: "Updated", color: "green", autoClose: false });
  await T.settle();
  T.eq(el.label, "Updated");
  T.eq(el.color, "green");
  hideNotification(id);
  T.eq(toaster.querySelector(`[data-notification-id="${id}"]`), null, "hidden");
  T.eq(toaster.matches(":popover-open"), false, "empty toaster hides");
  let closed = false;
  const id2 = notify({ message: "short", autoClose: 60, onClose: () => { closed = true; } });
  await wait(150);
  T.eq(document.querySelector(`[data-notification-id="${id2}"]`), null, "auto-closed");
  T.eq(closed, true, "onClose called");
});

T.test("updateNotification keeps the auto-close the notice was shown with (finding #513)", async (T) => {
  clearNotifications();
  // The hidden test window throttles timers: record the delays scheduled instead of waiting.
  const real = window.setTimeout;
  const delays = [];
  window.setTimeout = (fn, ms, ...rest) => {
    delays.push(ms);
    return real(() => {}, 0);
  };
  try {
    const short = notify({ message: "short", autoClose: 150 });
    updateNotification(short, { message: "still short" });
    T.eq(delays.join(), "150,150", "an update without autoClose restarts the one it was shown with");
    delays.length = 0;
    const stays = notify({ message: "stays", autoClose: false });
    updateNotification(stays, { message: "still here" });
    updateNotification(stays, { actions: [{ label: "OK" }] });
    T.eq(delays.join(), "", "shown with autoClose: false, updates schedule no close");
    updateNotification(stays, { autoClose: 60 });
    T.eq(delays.join(), "60", "an explicit autoClose applies");
  } finally {
    window.setTimeout = real;
    clearNotifications();
  }
});

T.test("notify: close button, same id updates, limit", async (T) => {
  clearNotifications();
  const id = notify({ id: "job", title: "Working", loading: true });
  notify({ id: "job", title: "Done", loading: false, autoClose: false });
  T.eq(document.querySelectorAll('[data-notification-id="job"]').length, 1, "same id updates in place");
  const el = document.querySelector('[data-notification-id="job"]');
  T.eq(el.label, "Done");
  el.shadowRoot.querySelector(".close").click();
  T.eq(document.querySelector('[data-notification-id="job"]'), null, "close button hides");
  const toaster = document.querySelector("ray-toaster");
  toaster.limit = 2;
  for (let i = 0; i < 4; i++) notify({ id: `n-${i}`, message: String(i), autoClose: false });
  T.eq([...toaster.children].map((c) => c.dataset.notificationId).join(), "n-2,n-3", "oldest dropped");
  toaster.limit = 5;
  clearNotifications();
  void id;
});

// --- tabs -------------------------------------------------------------------

T.test("tabs: ARIA wiring, click, keyboard, disabled, manual activation", async (T) => {
  const box = await mount(`<ray-tabs>
    <ray-tab value="a">A</ray-tab><ray-tab value="b">B</ray-tab><ray-tab value="c" disabled>C</ray-tab><ray-tab value="d">D</ray-tab>
    <ray-tab-panel value="a">pa</ray-tab-panel><ray-tab-panel value="b">pb</ray-tab-panel><ray-tab-panel value="c">pc</ray-tab-panel><ray-tab-panel value="d">pd</ray-tab-panel>
  </ray-tabs>`);
  const tabs = box.querySelector("ray-tabs");
  const [a, b, c, d] = tabs.tabs;
  const [pa, pb] = tabs.panels;
  T.eq(tabs.value, "a", "first tab by default");
  T.eq(a.getAttribute("role"), "tab");
  T.eq(a.getAttribute("aria-selected"), "true");
  T.eq(a.getAttribute("aria-controls"), pa.id);
  T.eq(pa.getAttribute("aria-labelledby"), a.id);
  T.eq([pa.hidden, pb.hidden].join(), "false,true");
  T.eq([a, b, c, d].map((t) => t.tabIndex).join(), "0,-1,-1,-1");
  let changes = 0;
  tabs.addEventListener("change", () => changes++);
  b.click();
  await T.settle();
  T.eq(tabs.value, "b");
  T.eq(pb.hidden, false);
  key(b, "ArrowRight");
  await T.settle();
  T.eq(tabs.value, "d", "disabled tab skipped");
  key(d, "ArrowRight");
  await T.settle();
  T.eq(tabs.value, "a", "wraps");
  key(a, "End");
  await T.settle();
  T.eq(tabs.value, "d");
  T.eq(changes, 4);
  tabs.activation = "manual";
  key(d, "Home");
  await T.settle();
  T.eq(document.activeElement, a, "manual: focus moves");
  T.eq(tabs.value, "d", "manual: not activated yet");
  key(a, "Enter");
  await T.settle();
  T.eq(tabs.value, "a", "manual: Enter activates");
  box.remove();
});

T.test("tabs: size scales the tabs; a nested tab bar keeps its own", async (T) => {
  const box = await mount(`<ray-tabs id="outer"><ray-tab value="a">A</ray-tab><ray-tab-panel value="a"><ray-tabs id="inner"><ray-tab value="x">X</ray-tab></ray-tabs></ray-tab-panel></ray-tabs>`);
  const outer = box.querySelector("#outer");
  const tabA = outer.querySelector('ray-tab[value="a"]');
  const tabX = box.querySelector('#inner ray-tab');
  const px = (v) => parseFloat(v);
  const sm = { h: px(getComputedStyle(tabA).minHeight), fs: px(getComputedStyle(tabA).fontSize), pad: px(getComputedStyle(tabA).paddingInlineStart) };
  T.eq(outer.size, "sm", "sm by default");
  outer.size = "xs";
  await T.settle();
  const xs = getComputedStyle(tabA);
  T.eq(outer.getAttribute("size"), "xs", "reflected");
  T.ok(px(xs.minHeight) < sm.h && px(xs.fontSize) < sm.fs && px(xs.paddingInlineStart) < sm.pad, `smaller (${xs.minHeight}, ${xs.fontSize}, ${xs.paddingInlineStart})`);
  T.eq(px(getComputedStyle(tabX).minHeight), sm.h, "the nested bar stays sm");
  outer.size = "lg";
  await T.settle();
  T.ok(px(getComputedStyle(tabA).minHeight) > sm.h, "lg is taller");
  box.remove();
});

// --- segmented control ------------------------------------------------------

T.test("segmented control: form value, arrows, data, reset", async (T) => {
  const box = await mount(`<form><ray-segmented-control name="view" value="grid"><option value="list">List</option><option value="grid">Grid</option><option value="board" disabled>Board</option></ray-segmented-control></form>`);
  const form = box.querySelector("form");
  const sc = form.querySelector("ray-segmented-control");
  const buttons = () => [...sc.shadowRoot.querySelectorAll("button")];
  T.eq(new FormData(form).get("view"), "grid");
  T.eq(buttons().map((b) => b.getAttribute("aria-checked")).join(), "false,true,false");
  T.eq(sc.shadowRoot.querySelector(".root").getAttribute("role"), "radiogroup");
  let changes = 0;
  sc.addEventListener("change", () => changes++);
  key(buttons()[1], "ArrowRight");
  await T.settle();
  T.eq(sc.value, "list", "disabled skipped, wraps");
  buttons()[1].click();
  await T.settle();
  T.eq(sc.value, "grid");
  T.eq(changes, 2);
  form.reset();
  await T.settle();
  T.eq(sc.value, "grid", "reset to the value attribute");
  sc.data = ["1h", { value: "24h", label: "1 day" }];
  await T.settle();
  T.eq(buttons().map((b) => b.textContent).join(), "1h,1 day");
  T.eq(sc.value, "1h", "falls back to the first option");
  box.remove();
});

T.test("segmented control and select: an option's new text shows (a change of language)", async (T) => {
  const box = await mount(`<ray-segmented-control value="a"><option value="a">Uno</option><option value="b">Dos</option></ray-segmented-control>
    <ray-select value="a"><option value="a">Uno</option><option value="b">Dos</option></ray-select>`);
  const sc = box.querySelector("ray-segmented-control");
  const sel = box.querySelector("ray-select");
  const before = [...sc.shadowRoot.querySelectorAll("button")];
  sc.querySelector("option").textContent = "One";
  sel.querySelector("option").textContent = "One";
  await T.settle();
  const after = [...sc.shadowRoot.querySelectorAll("button")];
  T.eq(after.map((b) => b.textContent).join(), "One,Dos");
  T.eq(after[0], before[0], "the same buttons: focus and the indicator stay");
  T.eq(sel.shadowRoot.querySelector(".value").textContent, "One", "the select shows its chosen option's new text");
  sc.querySelectorAll("option")[1].disabled = true;
  await T.settle();
  T.ok(after[1].disabled, "disabled follows the option");
  sc.querySelector("option").value = "z";
  await T.settle();
  T.eq([...sc.shadowRoot.querySelectorAll("button")].map((b) => b.dataset.value).join(), "z,b", "a new value: a new row");
  box.remove();
});

// --- accordion --------------------------------------------------------------

T.test("accordion: description under the label, content spaced from the header", async (T) => {
  const box = await mount(`<ray-accordion variant="filled" value="a"><ray-accordion-item value="a" label="Account" description="Name and email">Body</ray-accordion-item></ray-accordion>`);
  const item = box.querySelector("ray-accordion-item");
  await T.settle();
  const sr = item.shadowRoot;
  T.eq(sr.querySelector(".label-text").textContent, "Account");
  T.eq(sr.querySelector(".description").textContent, "Name and email");
  const header = sr.querySelector(".control").getBoundingClientRect();
  const text = sr.querySelector(".content").getBoundingClientRect();
  T.eq(text.top - header.bottom, 0, "the content box starts under the header");
  T.ok(parseFloat(getComputedStyle(sr.querySelector(".content")).paddingTop) >= 8, "and keeps its text away from it");
  item.description = "";
  await T.settle();
  T.eq(getComputedStyle(sr.querySelector(".description")).display, "none", "no description, no line");
  box.remove();
});

T.test("accordion: single, multiple, ARIA, inert panels, keyboard", async (T) => {
  const box = await mount(`<ray-accordion value="a">
    <ray-accordion-item value="a" label="A">x</ray-accordion-item>
    <ray-accordion-item value="b" label="B">y</ray-accordion-item>
    <ray-accordion-item value="c" label="C" disabled>z</ray-accordion-item>
  </ray-accordion>`);
  const acc = box.querySelector("ray-accordion");
  const [a, b, c] = acc.items;
  const ctl = (i) => i.shadowRoot.querySelector(".control");
  const panel = (i) => i.shadowRoot.querySelector(".panel");
  T.eq(a.open, true);
  T.eq(ctl(a).getAttribute("aria-expanded"), "true");
  T.eq(panel(b).inert, true, "closed panel is inert");
  T.eq(panel(a).getAttribute("role"), "region");
  ctl(b).click();
  await T.settle();
  T.eq(acc.value, "b");
  T.eq([a.open, b.open].join(), "false,true", "single: the other closes");
  ctl(b).click();
  await T.settle();
  T.eq(acc.value, undefined, "click again closes");
  ctl(c).click();
  await T.settle();
  T.eq(c.open, false, "disabled");
  acc.multiple = true;
  acc.value = ["a"];
  await T.settle();
  ctl(b).click();
  await T.settle();
  T.eq(acc.value.join(), "a,b", "multiple keeps both");
  a.focus();
  key(ctl(a), "ArrowDown");
  T.eq(deepActive(), ctl(b), "ArrowDown moves to the next header");
  key(ctl(b), "ArrowDown");
  T.eq(deepActive(), ctl(a), "skips the disabled item, wraps");
  box.remove();
});

T.test("notify over an open modal dialog stays visible and clickable", async (T) => {
  clearNotifications();
  const box = await mount(`<ray-dialog label="Modal"><p>Body</p></ray-dialog>`);
  const d = box.querySelector("ray-dialog");
  d.show();
  await T.settle();
  notify({ id: "over-modal", message: "Above the dialog", autoClose: false });
  await T.settle();
  const el = document.querySelector('[data-notification-id="over-modal"]');
  const r = el.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  T.ok(hit === el || el.contains(hit), `hit-testable above the modal (got ${hit?.localName})`);
  clearNotifications();
  d.close();
  box.remove();
});

// --- drawer -------------------------------------------------------------------

T.test("drawer: modal, edge, size, focus, returnValue", async (T) => {
  await customElements.whenDefined("ray-drawer");
  const box = await mount(`<button id="drawer-opener">open</button><ray-drawer label="Settings" size="300px"><input id="drawer-first" autofocus><ray-button data-dialog-close="save">Save</ray-button></ray-drawer>`);
  const d = box.querySelector("ray-drawer");
  box.querySelector("#drawer-opener").focus();
  d.show();
  await T.settle();
  T.eq(d.dialog.matches(":modal"), true, "modal by default");
  T.eq(document.documentElement.style.overflow, "hidden", "scroll locked");
  T.eq(document.activeElement.id, "drawer-first", "focus moved in");
  // Computed position, not the rect: in a hidden window the slide-in animation does not advance.
  const cs = getComputedStyle(d.dialog);
  T.eq(cs.right, "0px", "on the right edge");
  T.eq(cs.width, "300px", "size as CSS length");
  let returned = null;
  d.addEventListener("ray-close", (e) => { returned = e.detail.returnValue; });
  box.querySelector("ray-button").click();
  await T.settle();
  T.eq(d.open, false);
  T.eq(returned, "save");
  T.eq(document.activeElement.id, "drawer-opener", "focus restored");
  d.position = "left";
  d.show();
  await T.settle();
  T.eq(getComputedStyle(d.dialog).left, "0px", "left edge");
  d.dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
  await T.settle();
  T.eq(d.open, false, "Escape closes");
  box.remove();
});

T.test("drawer: modeless keeps the page interactive; Escape still closes", async (T) => {
  const box = await mount(`<button id="behind" style="position: fixed; left: 10px; bottom: 10px">behind</button><ray-drawer label="Inspector" modeless size="200px"><p>x</p></ray-drawer>`);
  const d = box.querySelector("ray-drawer");
  d.show();
  await T.settle();
  T.eq(d.dialog.open, true);
  T.eq(d.dialog.matches(":modal"), false, "not modal");
  T.eq(document.documentElement.style.overflow, "", "no scroll lock");
  const behind = box.querySelector("#behind");
  const r = behind.getBoundingClientRect();
  T.eq(document.elementFromPoint(r.left + 5, r.top + 5), behind, "the page stays hit-testable");
  // Above a sticky header (z-index --ray-z-sticky): not in the top layer, so stacked by z-index.
  const header = document.createElement("header");
  header.style.cssText = "position: fixed; top: 0; left: 0; right: 0; height: 60px; z-index: var(--ray-z-sticky); background: red";
  box.append(header);
  d.dialog.style.animation = "none"; // the entry animation does not advance in the hidden test window
  const dr = d.dialog.getBoundingClientRect();
  T.eq(document.elementFromPoint(dr.left + 10, dr.top + 10), d, "the drawer covers the sticky header");
  d.dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await T.settle();
  T.eq(d.open, false, "Escape closes the modeless drawer");
  box.remove();
});

T.test("drawer: notifications move into a modal drawer", async (T) => {
  clearNotifications();
  const box = await mount(`<ray-drawer label="D"><p>x</p></ray-drawer>`);
  const d = box.querySelector("ray-drawer");
  d.show();
  await T.settle();
  notify({ id: "in-drawer", message: "Above the drawer", autoClose: false });
  await T.settle();
  T.eq(document.querySelector("ray-toaster").parentElement, d, "toaster hosted by the drawer");
  clearNotifications();
  d.close();
  await T.settle();
  T.eq(document.querySelector("ray-toaster").parentElement, document.body, "back to body");
  box.remove();
});

T.test("toaster: after a drawer, back in body and a tap outside still collapses; cards behind keep their edges", async (T) => {
  clearNotifications();
  for (const t of document.querySelectorAll("ray-toaster")) t.remove();
  const box = await mount(`<ray-toaster position="top-center"></ray-toaster><ray-drawer label="D" style="--ray-duration-base: 80ms; --ray-duration-fast: 80ms"><p>x</p></ray-drawer>`);
  const t = box.querySelector("ray-toaster");
  const d = box.querySelector("ray-drawer");
  const touch = (el) => el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true, pointerType: "touch" }));
  notify({ id: "tall", title: "Alarm", message: "A long message that wraps over several lines so that this card is clearly taller than the short one in front of it.", autoClose: false });
  notify({ id: "short", message: "Short", autoClose: false });
  await T.settle();
  T.eq(t.parentElement, box, "the page's own toaster");
  d.show();
  await T.settle();
  T.eq(t.parentElement, d, "hosted by the drawer");
  d.close();
  await wait(250);
  await T.settle();
  T.eq(t.parentElement === document.body || t.parentElement === box, true, `back out of the drawer (${t.parentElement?.localName})`);
  touch(t.toasts[0]);
  T.eq(t.expanded, true, "a tap expands");
  touch(document.body);
  T.eq(t.expanded, false, "a tap outside collapses, after the drawer too");
  t.layout();
  const [front, behind] = t.toasts;
  const card = behind.shadowRoot.querySelector(".card");
  T.eq(card.offsetHeight, behind.offsetHeight, "the card behind fits its clipped box: its bottom edge shows");
  t.expanded = true;
  await T.settle();
  t.layout();
  T.ok(card.offsetHeight > front.shadowRoot.querySelector(".card").offsetHeight, "expanded: the tall card has its own height again");
  clearNotifications();
  box.remove();
});

// --- light dismiss (core/dismiss.js) ---------------------------------------

T.test("light dismiss: outside press, nesting, Escape over a dialog, one open at a time", async (T) => {
  const box = await mount(`<button id="out">outside</button>
    <ray-popover id="p1"><ray-button slot="trigger">One</ray-button>
      <ray-select id="inner" aria-label="Inner"><option>a</option><option>b</option></ray-select>
    </ray-popover>
    <ray-popover id="p2"><ray-button slot="trigger">Two</ray-button><p>two</p></ray-popover>
    <ray-dialog label="D"><ray-menu id="m"><ray-button slot="trigger">Menu</ray-button><ray-menu-item>x</ray-menu-item></ray-menu></ray-dialog>`);
  const [p1, p2] = [box.querySelector("#p1"), box.querySelector("#p2")];
  const sel = box.querySelector("#inner");
  const press = (el) => el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  const esc = () => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

  p1.show();
  await T.settle();
  T.eq(p1.panel.getAttribute("popover"), "manual", "manual popovers");
  sel.toggle(true);
  await T.settle();
  T.eq(sel.open, true);
  press(sel.listbox.querySelector('[role="option"]'));
  await T.settle();
  T.eq(p1.open && sel.open, true, "a press inside the nested dropdown closes nothing");
  esc();
  await T.settle();
  T.eq(sel.open, false, "Escape closes the topmost (the dropdown)");
  T.eq(p1.open, true, "and only it");
  p2.show();
  await T.settle();
  T.eq(p1.open, false, "opening another panel closes the first");
  press(box.querySelector("#out"));
  await T.settle();
  T.eq(p2.open, false, "an outside press closes it");

  const d = box.querySelector("ray-dialog");
  const m = box.querySelector("#m");
  d.show();
  await T.settle();
  m.show();
  await T.settle();
  const ev = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  document.body.dispatchEvent(ev);
  await T.settle();
  T.eq(m.open, false, "Escape closes the menu");
  T.eq(ev.defaultPrevented, true, "and is consumed");
  T.eq(d.open, true, "the dialog underneath stays open");
  d.close();
  await T.settle();
  box.remove();
});

T.test("motion: off with zero durations (the test window), play resolves at once", async (T) => {
  const motion = await import("../../src/core/motion.js");
  const el = document.createElement("div");
  document.body.append(el);
  T.eq(motion.duration(el, "base"), 0, "the harness zeroes the duration tokens");
  T.eq(motion.motionAllowed(el), false);
  let done = false;
  motion.play(el, [{ opacity: 1 }, { opacity: 0 }]).finished.then(() => { done = true; });
  await Promise.resolve();
  T.eq(done, true, "resolved without animating");
  el.style.setProperty("--ray-duration-base", "250ms");
  T.eq(motion.duration(el, "base"), 250, "reads ms");
  el.style.setProperty("--ray-duration-base", "0.2s");
  T.eq(motion.duration(el, "base"), 200, "reads s");
  el.remove();
});

// --- stacked notifications --------------------------------------------------

T.test("notify: actions with an icon or a node, several actions, the action slot", async (T) => {
  clearNotifications();
  await T.settle();
  const ran = [];
  const pulse = document.createElement("span");
  pulse.className = "my-pulse";
  const id = notify({ title: "Time for your pill", autoClose: false, actions: [
    { label: "Taken", icon: pulse, onClick: () => ran.push("taken") },
    { label: "Snooze", icon: "info", onClick: () => ran.push("snooze") },
  ] });
  await T.settle();
  const el = document.querySelector(`[data-notification-id="${id}"]`);
  const buttons = [...el.shadowRoot.querySelectorAll('[part~="action"]')];
  T.eq(buttons.map((b) => b.textContent).join(), "Taken,Snooze");
  T.ok(buttons[0].querySelector(".my-pulse") === pulse, "a node goes in as is");
  T.ok(buttons[1].querySelector("[data-ray-icon='info'] svg"), "a name is painted");
  el.label = "Still time for your pill";
  await T.settle();
  T.ok(el.shadowRoot.querySelector('[part~="action"]') === buttons[0], "other changes keep the buttons (a pulse keeps running)");
  buttons[1].click();
  await T.settle();
  T.eq(ran.join(), "snooze", "the second runs its own onClick");
  T.eq(document.querySelector(`[data-notification-id="${id}"]`), null, "and closes it");
  const one = notify({ title: "Saved", autoClose: false, action: { label: "Undo", icon: "check" } });
  await T.settle();
  const single = document.querySelector(`[data-notification-id="${one}"]`).shadowRoot.querySelectorAll('[part~="action"]');
  T.eq(single.length, 1);
  T.ok(single[0].querySelector("[data-ray-icon='check']"), "action.icon");
  clearNotifications();
  const card = document.createElement("ray-notification");
  card.label = "Own";
  card.innerHTML = `<button slot="action">Mine</button>`;
  document.body.append(card);
  await T.settle();
  T.ok(card.shadowRoot.querySelector(".card").hasAttribute("data-actions"), "the action slot shows the actions row");
  card.remove();
});

T.test("notify: per-action variant, color and parts; message keeps slotted actions", async (T) => {
  clearNotifications();
  await T.settle();
  const id = notify({ title: "Time for your pill", autoClose: false, actions: [
    { label: "Taken", variant: "filled", name: "taken" },
    { label: "Snooze", variant: "light", color: "red" },
    { label: "Later" },
  ] });
  await T.settle();
  const el = document.querySelector(`[data-notification-id="${id}"]`);
  const [a, b, c] = el.shadowRoot.querySelectorAll("button.action");
  T.eq(a.getAttribute("part"), "action action-0 action-taken");
  T.eq(b.getAttribute("part"), "action action-1");
  T.eq([a, b, c].map((x) => x.dataset.variant).join(), "filled,light,default");
  T.ok(getComputedStyle(a).backgroundColor !== getComputedStyle(c).backgroundColor, "filled differs from default");
  T.ok(/--ray-red/.test(b.style.getPropertyValue("--_light")), "an action's own color");
  const style = document.createElement("style");
  style.textContent = "ray-notification::part(action-1) { outline: 3px solid rgb(1, 2, 3); }";
  document.head.append(style);
  T.eq(getComputedStyle(b).outlineColor, "rgb(1, 2, 3)", "::part(action-1) styles one alone");
  T.ok(getComputedStyle(a).outlineColor !== "rgb(1, 2, 3)");
  style.remove();
  const mine = document.createElement("button");
  mine.slot = "action";
  mine.textContent = "Mine";
  el.append(mine);
  updateNotification(id, { message: "Ten minutes late" });
  await T.settle();
  T.ok(mine.isConnected && mine.parentNode === el, "message keeps the action slot's nodes");
  T.ok(el.textContent.startsWith("Ten minutes late"));
  updateNotification(id, { message: "" });
  T.eq([...el.childNodes].filter((n) => n.nodeType === 3).length, 0, "an empty message leaves no text");
  const one = notify({ title: "Saved", autoClose: false, action: { label: "Undo", variant: "subtle" } });
  await T.settle();
  T.eq(document.querySelector(`[data-notification-id="${one}"]`).shadowRoot.querySelector("button.action").dataset.variant, "subtle", "action takes a variant too");
  clearNotifications();
});

T.test("toasts: stacked, expand on hover/focus/tap, action, swipe to dismiss", async (T) => {
  const inner = (el, sel) => el.shadowRoot.querySelector(sel);
  clearNotifications();
  await T.settle();
  let undone = 0;
  const a = notify({ title: "One", message: "first", autoClose: false });
  const b = notify({ title: "Two", message: "second", autoClose: false });
  const c = notify({ title: "Event created", message: "Sunday, December 3 at 9:00 AM", autoClose: false, action: { label: "Undo", onClick: () => undone++ } });
  await T.settle();
  const t = document.querySelector("ray-toaster");
  // The front card grows once its action button renders; a page re-places
  // the stack from a ResizeObserver, which a hidden test window may not run
  // in time (no frames), so place it explicitly before measuring.
  t.layout();
  const [front, mid, back] = t.toasts;
  T.eq(front.dataset.notificationId, c, "newest in front");
  T.ok(front.hasAttribute("data-front") && !front.hasAttribute("data-behind"));
  T.ok(mid.hasAttribute("data-behind") && back.hasAttribute("data-behind"), "older ones behind, content hidden");
  T.ok(/scale\(0\.95\)/.test(mid.style.transform) && /scale\(0\.9\)/.test(back.style.transform), `smaller behind (${mid.style.transform})`);
  T.eq(mid.style.height, `${inner(front, ".card").offsetHeight}px`, "behind ones take the front's height");
  const collapsed = t.getBoundingClientRect().height;

  t.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  await T.settle();
  T.eq(t.expanded, true, "focus inside expands");
  T.ok(!mid.hasAttribute("data-behind") && mid.style.height === "", "expanded: full toasts");
  T.ok(t.getBoundingClientRect().height > collapsed, "the region grows");
  t.expanded = false;
  await T.settle();

  // Touch: a tap on the collapsed stack expands it and is consumed.
  front.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true, pointerType: "touch" }));
  T.eq(t.expanded, true, "a tap expands");
  const click = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true });
  inner(front, '[part~="action"]').dispatchEvent(click);
  T.eq(undone, 0, "the expanding tap does not press the action");
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true, pointerType: "touch" }));
  T.eq(t.expanded, false, "a tap outside collapses");

  // The action runs and closes the toast.
  inner(front, '[part~="action"]').click();
  await T.settle();
  T.eq(undone, 1, "action ran");
  T.eq(document.querySelector(`[data-notification-id="${c}"]`), null, "and the toast closed");

  // Swipe: a horizontal drag beyond the threshold dismisses.
  const el = t.toasts[0];
  const down = { bubbles: true, composed: true, pointerType: "touch", clientX: 100, clientY: 100, pointerId: 7 };
  t.expanded = true;
  el.dispatchEvent(new PointerEvent("pointerdown", { ...down, button: 0 }));
  window.dispatchEvent(new PointerEvent("pointermove", { ...down, clientX: 140 }));
  window.dispatchEvent(new PointerEvent("pointermove", { ...down, clientX: 190 }));
  window.dispatchEvent(new PointerEvent("pointerup", { ...down, clientX: 190 }));
  await T.settle();
  T.eq(document.querySelector(`[data-notification-id="${el.dataset.notificationId}"]`), null, "swiped away");
  T.eq(t.toasts.length, 1);
  T.eq(t.expanded, false, "one toast left: no expanded stack");
  clearNotifications();
  await T.settle();
  void a; void b;
});

T.test("notifications: a color gets a status icon in place of the loader", async (T) => {
  const box = document.createElement("div");
  box.innerHTML = `
    <ray-notification color="green" label="ok">a</ray-notification>
    <ray-notification color="red" label="no">b</ray-notification>
    <ray-notification color="yellow" label="warn">c</ray-notification>
    <ray-notification color="blue" icon="star" label="custom">d</ray-notification>
    <ray-notification color="green" icon="none" label="bare">e</ray-notification>
    <ray-notification color="green" loading label="busy">f</ray-notification>
    <ray-notification label="plain">g</ray-notification>`;
  document.body.append(box);
  await T.settle();
  const els = [...box.children];
  const glyph = (el) => el.shadowRoot.querySelector(".glyph");
  const card = (el) => el.shadowRoot.querySelector(".card");
  T.eq(els.slice(0, 4).map((el) => glyph(el).getAttribute("data-ray-icon")).join(), "circle-check,circle-x,alert-triangle,star");
  T.ok(glyph(els[0]).querySelector("svg"), "painted from the registry");
  T.ok(getComputedStyle(glyph(els[0])).display !== "none", "shown");
  T.ok(!card(els[4]).hasAttribute("data-glyph"), "icon=none");
  T.eq(getComputedStyle(glyph(els[5])).display, "none", "the loader replaces it");
  T.ok(!card(els[6]).hasAttribute("data-glyph"), "no color, no icon");
  T.eq(getComputedStyle(card(els[0]), "::before").content, "none", "no accent bar");
  box.remove();
});

T.test("floating: a newer open value wins over the popover's late toggle event", async (T) => {
  const box = await mount(`<div style="position: fixed; top: 20px; left: 20px"><ray-menu context><div slot="trigger" style="width: 300px; height: 100px"></div><ray-menu-item>Copy</ray-menu-item></ray-menu></div>`);
  const menu = box.querySelector("ray-menu");
  const events = [];
  menu.addEventListener("ray-open", () => events.push("open"));
  menu.addEventListener("ray-close", () => events.push("close"));
  // open, then close before the `toggle` task of the showPopover() ran.
  menu.open = true;
  await Promise.resolve();
  menu.open = false;
  await T.settle();
  await new Promise((r) => setTimeout(r, 50));
  T.eq(menu.open, false, "stays closed");
  T.eq(menu.panel.matches(":popover-open"), false, "panel hidden");
  // With motion on, the stale open toggle still arrives (ray-open, then ray-close); in the test
  // window the hide is immediate and the popover coalesces both into one closed toggle.
  T.ok(events.join() === "open,close" || events.join() === "close", `ends closed (${events.join()})`);
  // the reverse: close, then reopen before the close's toggle ran.
  menu.open = true;
  await T.settle();
  menu.open = false;
  await Promise.resolve();
  menu.open = true;
  await T.settle();
  await new Promise((r) => setTimeout(r, 50));
  T.eq(menu.open, true, "stays open");
  T.eq(menu.panel.matches(":popover-open"), true, "panel shown");
  menu.open = false;
  await T.settle();
  // With an exit animation the hide is deferred: the stale open toggle arrives while the panel
  // animates out and must not re-commit open = true (what the app saw: the menu reappearing).
  menu.style.setProperty("--ray-duration-fast", "80ms");
  events.length = 0;
  menu.open = true;
  await Promise.resolve();
  menu.open = false;
  await new Promise((r) => setTimeout(r, 200));
  T.eq(menu.open, false, "animated: stays closed");
  T.eq(menu.panel.matches(":popover-open"), false, "animated: panel hidden");
  T.eq(events.join(), "open,close", "animated: both events, in order");
  box.remove();
});

T.test("menu: context mode closes on a press on its area, outside the panel", async (T) => {
  const box = await mount(`<div style="position: fixed; top: 20px; left: 20px"><ray-menu context><div slot="trigger" style="width: 300px; height: 100px"></div><ray-menu-item>Copy</ray-menu-item></ray-menu>
    <ray-menu><ray-button slot="trigger">Open</ray-button><ray-menu-item>A</ray-menu-item></ray-menu></div>`);
  const [ctx, drop] = box.querySelectorAll("ray-menu");
  const area = box.querySelector("[slot=trigger]");
  const r = area.getBoundingClientRect();
  area.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 50, clientY: r.top + 30 }));
  await T.settle();
  T.eq(ctx.open, true);
  area.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true, clientX: r.left + 200, clientY: r.top + 80 }));
  await T.settle();
  T.eq(ctx.open, false, "a press on the area closes a context menu");
  // A dropdown's trigger still does not: its click toggles.
  drop.querySelector("ray-button").click();
  await T.settle();
  T.eq(drop.open, true);
  drop.querySelector("ray-button").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  await T.settle();
  T.eq(drop.open, true, "a press on a dropdown's button is not outside");
  drop.open = false;
  await T.settle();
  box.remove();
});

T.test("popover: anchor places the panel against a rect, a function or an element instead of the trigger", async (T) => {
  const box = await mount(`<div style="position: fixed; top: 20px; left: 20px"><ray-popover><ray-button slot="trigger">Open</ray-button><p>Content</p></ray-popover><div id="mark" style="position: fixed; top: 150px; left: 300px; width: 40px; height: 10px"></div></div>`);
  const pop = box.querySelector("ray-popover");
  const assigned = () => [parseFloat(pop.panel.style.left), parseFloat(pop.panel.style.top)];
  pop.anchor = new DOMRect(200, 100, 20, 10);
  pop.open = true;
  await T.settle();
  let [left, top] = assigned();
  T.ok(Math.abs(top - (110 + 8)) <= 1, `below the rect (${top})`);
  T.ok(left < 200 + 20 && left + pop.panel.offsetWidth > 200, `centered on it (${left})`);
  let rect = new DOMRect(400, 100, 20, 10);
  pop.anchor = () => rect;
  pop.reposition();
  [left] = assigned();
  T.ok(left > 200, `a function is read on every reposition (${left})`);
  pop.anchor = box.querySelector("#mark");
  pop.reposition();
  [, top] = assigned();
  T.ok(Math.abs(top - (160 + 8)) <= 1, `an element (${top})`);
  pop.anchor = null;
  pop.reposition();
  const t = pop.trigger.getBoundingClientRect();
  [, top] = assigned();
  T.ok(Math.abs(top - (t.bottom + 8)) <= 1, `back to the trigger (${top})`);
  pop.open = false;
  await T.settle();
  box.remove();
});

T.test("drawer: clear of the safe areas (finding #516)", async (T) => {
  await customElements.whenDefined("ray-drawer");
  // env(safe-area-inset-*) is 0 outside a phone: stand in for it with the insets it feeds.
  const safe = "--_st: 40px; --_sr: 0px; --_sb: 30px; --_sl: 0px";
  const box = await mount(`<ray-drawer label="Sheet" position="bottom" size="content" style="${safe}"><div style="height: 5000px"></div></ray-drawer>
    <ray-drawer label="Side" style="${safe}"><p>x</p></ray-drawer>
    <ray-drawer label="Floating" position="bottom" floating style="${safe}"><p>x</p></ray-drawer>`);
  const [sheet, side, floating] = box.querySelectorAll("ray-drawer");
  const near = (got, want, msg) => T.ok(Math.abs(got - want) <= 1, `${msg}: ${got}, want ${want}`);
  sheet.show();
  await T.settle();
  let r = sheet.dialog.getBoundingClientRect();
  let cs = getComputedStyle(sheet.dialog);
  near(r.top, 40, "a tall bottom sheet stops under the status bar");
  near(r.bottom, window.innerHeight, "and sits on the bottom edge");
  T.eq(cs.paddingBottom, "30px", "its content clears the home indicator");
  T.eq(cs.paddingTop, "0px", "no padding at its top");
  sheet.open = false;
  await T.settle();
  side.show();
  await T.settle();
  r = side.dialog.getBoundingClientRect();
  cs = getComputedStyle(side.dialog);
  near(r.height, window.innerHeight, "a side drawer runs the full height");
  T.eq(`${cs.paddingTop} ${cs.paddingBottom}`, "40px 30px", "its content clears both bars");
  side.open = false;
  await T.settle();
  floating.show();
  await T.settle();
  r = floating.dialog.getBoundingClientRect();
  cs = getComputedStyle(floating.dialog);
  const gap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.75;
  near(window.innerHeight - r.bottom, gap + 30, "a floating drawer keeps its gap above the home indicator");
  T.eq(cs.paddingBottom, "0px", "and needs no padding");
  floating.open = false;
  await T.settle();
  box.remove();
});

T.test("drawer: rises with the on-screen keyboard (finding #570)", async (T) => {
  await customElements.whenDefined("ray-drawer");
  const { keyboardInset } = await import("../../src/core/keyboard.js");
  T.eq(keyboardInset({ height: 500, offsetTop: 0, scale: 1 }, 800), 300, "what the visual viewport leaves out at the bottom");
  T.eq(keyboardInset({ height: 500, offsetTop: 100, scale: 1 }, 800), 200, "less what it is scrolled down");
  T.eq(keyboardInset({ height: 400, offsetTop: 0, scale: 2 }, 800), 0, "a zoomed page is not a keyboard");
  T.eq(keyboardInset({ height: 780, offsetTop: 0, scale: 1 }, 800), 0, "nor a few px");
  T.eq(keyboardInset(null, 800), 0, "no visual viewport");
  T.eq(document.documentElement.style.getPropertyValue("--ray-keyboard-inset"), "", "unset without a keyboard");
  const safe = "--_st: 40px; --_sr: 0px; --_sb: 30px; --_sl: 0px";
  const box = await mount(`<ray-drawer label="Sheet" position="bottom" size="content" style="${safe}"><div style="height: 5000px"></div></ray-drawer>
    <ray-drawer label="Side" style="${safe}"><p>x</p></ray-drawer>
    <ray-drawer label="Floating" position="bottom" floating style="${safe}"><p>x</p></ray-drawer>`);
  const [sheet, side, floating] = box.querySelectorAll("ray-drawer");
  const near = (got, want, msg) => T.ok(Math.abs(got - want) <= 1, `${msg}: ${got}, want ${want}`);
  const kb = 300;
  document.documentElement.style.setProperty("--ray-keyboard-inset", `${kb}px`);
  try {
    sheet.show();
    await T.settle();
    let r = sheet.dialog.getBoundingClientRect();
    near(r.bottom, window.innerHeight - kb, "a bottom sheet sits on the keyboard");
    near(r.top, 40, "and stops under the status bar, shorter");
    T.eq(getComputedStyle(sheet.dialog).paddingBottom, "0px", "the home indicator is under the keyboard: no padding");
    document.documentElement.style.removeProperty("--ray-keyboard-inset");
    await T.settle();
    r = sheet.dialog.getBoundingClientRect();
    near(r.bottom, window.innerHeight, "back on the bottom edge when it goes");
    T.eq(getComputedStyle(sheet.dialog).paddingBottom, "30px");
    document.documentElement.style.setProperty("--ray-keyboard-inset", `${kb}px`);
    sheet.open = false;
    await T.settle();
    side.show();
    await T.settle();
    near(side.dialog.getBoundingClientRect().bottom, window.innerHeight - kb, "a side drawer ends above it");
    side.open = false;
    await T.settle();
    floating.show();
    await T.settle();
    const gap = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.75;
    near(window.innerHeight - floating.dialog.getBoundingClientRect().bottom, gap + kb, "a floating one keeps its gap above it");
    floating.open = false;
    await T.settle();
  } finally {
    document.documentElement.style.removeProperty("--ray-keyboard-inset");
    box.remove();
  }
});

T.test("drawer: size=content fits a bottom sheet to its content, up to the viewport", async (T) => {
  await customElements.whenDefined("ray-drawer");
  const box = await mount(`<ray-drawer label="Go to a date" position="bottom" size="content"><div style="height: 120px"></div></ray-drawer>
    <ray-drawer label="Tall" position="bottom" size="content"><div style="height: 5000px"></div></ray-drawer>
    <ray-drawer label="Side" size="content"><div style="width: 180px"></div></ray-drawer>`);
  const [short, tall, side] = box.querySelectorAll("ray-drawer");
  short.show();
  await T.settle();
  const h = short.dialog.getBoundingClientRect().height;
  T.ok(h > 120 && h < 400, `the sheet is the content's height plus its chrome (${h})`);
  T.eq(short.style.getPropertyValue("--_size"), "", "no size length set");
  short.open = false;
  await T.settle();
  tall.show();
  await T.settle();
  const th = tall.dialog.getBoundingClientRect().height;
  T.ok(th <= window.innerHeight && th > window.innerHeight / 2, `capped at the viewport (${th} of ${window.innerHeight})`);
  T.ok(tall.dialog.querySelector(".body").scrollHeight > tall.dialog.querySelector(".body").clientHeight, "the body scrolls");
  tall.open = false;
  await T.settle();
  side.show();
  await T.settle();
  const w = side.dialog.getBoundingClientRect().width;
  T.ok(w > 180 && w < 440, `a side drawer is as wide as its content (${w})`);
  side.open = false;
  await T.settle();
  box.remove();
});
