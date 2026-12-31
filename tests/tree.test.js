// page: docs/components/all.html
//
// ray-tree in the real webview: ARIA, keyboard, lazy children, state kept
// by key, reveal, only the rows in view, selection, menu and row actions.

const T = window.__rayTest;
await customElements.whenDefined("ray-tree");

async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}
const key = (el, k, extra = {}) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, composed: true, cancelable: true, ...extra }));
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const files = () => [
  { key: "src", label: "src", icon: "folder", children: [
    { key: "src/main.ray", label: "main.ray", icon: "file" },
    { key: "src/ui", label: "ui", children: [{ key: "src/ui/app.ray", label: "app.ray" }] },
  ] },
  { key: "deps", label: "deps", children: null },
  { key: "ray.toml", label: "ray.toml" },
];

T.test("tree: roles, levels, one tab stop, the keyboard", async (T) => {
  const box = await mount(`<ray-tree label="Files"></ray-tree>`);
  const tree = box.firstElementChild;
  tree.items = files();
  await T.settle();
  const s = tree.scroller;
  const rows = () => [...tree.shadowRoot.querySelectorAll(".row")].sort((a, b) => a.dataset.index - b.dataset.index);
  T.eq(s.getAttribute("role"), "tree");
  T.eq(s.getAttribute("aria-label"), "Files");
  T.eq(s.tabIndex, 0, "one tab stop: the tree");
  T.eq(rows().length, 3, "closed: the top level");
  T.eq(rows().map((r) => r.getAttribute("aria-expanded")).join(), "false,false,", "parents say they are closed, a leaf nothing");
  T.eq(rows()[0].getAttribute("role"), "treeitem");
  T.eq(`${rows()[2].getAttribute("aria-posinset")}/${rows()[2].getAttribute("aria-setsize")}`, "3/3");
  s.focus();
  key(s, "ArrowDown");
  T.eq(tree.active, "src", "the first arrow puts the cursor on the first row");
  T.eq(s.getAttribute("aria-activedescendant"), rows()[0].id);
  T.eq(tree.selected, "src", "single: the cursor selects");
  key(s, "ArrowRight");
  await T.settle();
  T.eq(tree.expanded.join(), "src", "Right opens");
  T.eq(rows().length, 5);
  T.eq(rows()[1].getAttribute("aria-level"), "2");
  key(s, "ArrowRight");
  T.eq(tree.active, "src/main.ray", "Right again: the first child");
  key(s, "ArrowLeft");
  T.eq(tree.active, "src", "Left on a leaf: the parent");
  key(s, "ArrowLeft");
  await T.settle();
  T.eq(tree.expanded.length, 0, "Left on an open parent closes it");
  key(s, "End");
  T.eq(tree.active, "ray.toml");
  key(s, "Home");
  T.eq(tree.active, "src");
  key(s, "r");
  T.eq(tree.active, "ray.toml", "typeahead");
  key(s, "*");
  await T.settle();
  T.eq(tree.expanded.sort().join(), "deps,src", "* opens the siblings");
  box.remove();
});

T.test("tree: children asked for on opening, state kept across new items, reveal", async (T) => {
  const box = await mount(`<ray-tree style="height: 200px"></ray-tree>`);
  const tree = box.firstElementChild;
  tree.items = files();
  const asked = [];
  tree.addEventListener("ray-load", (e) => asked.push(e.detail.key));
  const toggles = [];
  tree.addEventListener("ray-toggle", (e) => toggles.push(`${e.detail.key}:${e.detail.open}`));
  await T.settle();
  const row = (k) => [...tree.shadowRoot.querySelectorAll(".row")].find((r) => r.getAttribute("aria-label") === k);
  row("deps").querySelector(".twisty").click();
  await T.settle();
  T.eq(asked.join(), "deps", "ray-load once");
  T.eq(toggles.join(), "deps:true");
  T.eq(row("deps").getAttribute("aria-busy"), "true", "busy until the answer");
  tree.setChildren("deps", [{ key: "deps/net", label: "net" }]);
  await T.settle();
  T.eq(row("deps").getAttribute("aria-busy"), "false");
  T.ok(row("net"), "the answer shows");
  // The app redraws: new objects, same keys.
  tree.reveal("src/ui/app.ray");
  await T.settle();
  T.eq(tree.active, "src/ui/app.ray", "reveal: the cursor");
  T.eq(tree.expanded.sort().join(), "deps,src,src/ui", "and its parents open");
  tree.items = files();
  await T.settle();
  T.eq(tree.active, "src/ui/app.ray", "new items: the cursor stays");
  T.eq(tree.expanded.sort().join(), "deps,src,src/ui", "and what is open");
  T.ok(row("net"), "loaded children stay too");
  T.eq(asked.length, 1, "not asked again");
  box.remove();
});

T.test("tree: 5000 rows, only those in view are rendered", async (T) => {
  const box = await mount(`<ray-tree style="height: 240px"></ray-tree>`);
  const tree = box.firstElementChild;
  const t0 = performance.now();
  tree.items = Array.from({ length: 5000 }, (_, i) => ({ key: i, label: `row ${i}`, icon: "file" }));
  await T.settle();
  const ms = performance.now() - t0;
  const rendered = tree.shadowRoot.querySelectorAll(".row").length;
  T.ok(rendered > 0 && rendered < 60, `${rendered} rows in the DOM`);
  T.ok(ms < 200, `${Math.round(ms)} ms`);
  tree.scroller.focus();
  key(tree.scroller, "End");
  await frame();
  T.eq(tree.active, 4999, "End reaches the last");
  const last = tree.shadowRoot.getElementById(tree.scroller.getAttribute("aria-activedescendant"));
  T.ok(last && last.getAttribute("aria-label") === "row 4999", "rendered and the activedescendant");
  T.eq(last.getAttribute("aria-setsize"), "5000");
  key(tree.scroller, "PageUp");
  T.ok(tree.active < 4999 && tree.active > 4980, `Page Up (${tree.active})`);
  box.remove();
});

T.test("tree: multiple selection, activation, the row's menu and actions", async (T) => {
  const box = await mount(`<ray-tree selection="multiple"></ray-tree>`);
  const tree = box.firstElementChild;
  tree.items = files();
  tree.actions = (node) => (node.key === "ray.toml" ? [{ id: "delete", label: "Delete", icon: "close" }] : []);
  await T.settle();
  const row = (k) => [...tree.shadowRoot.querySelectorAll(".row")].find((r) => r.getAttribute("aria-label") === k);
  const sel = [];
  tree.addEventListener("ray-select", (e) => sel.push(e.detail.keys.join("+")));
  T.eq(tree.scroller.getAttribute("aria-multiselectable"), "true");
  row("src").click();
  row("ray.toml").dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, metaKey: true, ctrlKey: true }));
  T.eq(tree.selected.join(), "src,ray.toml", "⌘/Ctrl+click adds");
  row("src").dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, shiftKey: true }));
  T.eq(tree.selected.join(), "src,deps,ray.toml", "Shift: a range");
  key(tree.scroller, " ");
  T.eq(tree.selected.join(), "deps,ray.toml", "Space toggles the cursor row");
  T.ok(sel.length >= 3, "ray-select each time");
  let activated = null;
  tree.addEventListener("ray-activate", (e) => { activated = e.detail.key; });
  row("src").dispatchEvent(new MouseEvent("dblclick", { bubbles: true, composed: true }));
  await T.settle();
  T.eq(activated, "src");
  T.eq(tree.expanded.join(), "src", "activating a parent opens it");
  let menu = null;
  tree.addEventListener("ray-row-menu", (e) => { menu = e.detail; });
  const ev = new MouseEvent("contextmenu", { bubbles: true, composed: true, cancelable: true, clientX: 40, clientY: 30 });
  row("ray.toml").dispatchEvent(ev);
  T.eq(ev.defaultPrevented, true);
  T.eq(`${menu.key}@${menu.x},${menu.y}`, "ray.toml@40,30", "ray-row-menu with the point");
  let action = null;
  tree.addEventListener("ray-row-action", (e) => { action = `${e.detail.key}:${e.detail.action}`; });
  row("ray.toml").querySelector(".action").click();
  T.eq(action, "ray.toml:delete");
  T.eq(row("src").querySelector(".action"), null, "only the rows given actions");
  box.remove();
});
