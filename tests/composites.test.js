// page: docs/components/all.html
//
// Phase 4 in the real webview: progress, slider, stat, empty state, status
// bar, nav link, split, table, command palette.

const T = window.__rayTest;
const tags = ["ray-progress", "ray-slider", "ray-stat", "ray-empty-state", "ray-statusbar", "ray-statusbar-item", "ray-nav-link", "ray-split", "ray-table", "ray-command-palette"];
await Promise.all(tags.map((t) => customElements.whenDefined(t)));
const { score } = await import("../../src/components/command-palette/command-palette.js");

async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}
const key = (el, k, extra = {}) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, composed: true, cancelable: true, ...extra }));
const inner = (host, sel) => host.shadowRoot.querySelector(sel);

T.test("progress: progressbar values, indeterminate", async (T) => {
  const box = await mount(`<ray-progress value="25" max="50" label="Upload"></ray-progress><ray-progress></ray-progress>`);
  const [p, ind] = box.children;
  T.eq(p.internals.role, "progressbar");
  T.eq(p.internals.ariaValueNow, "25");
  T.eq(p.internals.ariaValueMax, "50");
  T.eq(p.internals.ariaValueText, "50%");
  T.eq(p.internals.ariaLabel, "Upload");
  T.eq(inner(ind, ".track").hasAttribute("data-indeterminate"), true);
  T.eq(ind.internals.ariaValueNow, null, "no value when indeterminate");
  box.remove();
});

T.test("slider vertical: stands up, the minimum at the bottom, marks on its left, steps up", async (T) => {
  const box = await mount(`<form><ray-slider name="gain" orientation="vertical" label="Gain" value="25" style="height: 240px"></ray-slider></form>`);
  const s = box.querySelector("ray-slider");
  s.marks = [{ value: 0, label: "-inf" }, { value: 100, label: "0" }];
  await T.settle();
  const input = s.shadowRoot.querySelector("input");
  const r = input.getBoundingClientRect();
  T.ok(r.height > 150 && r.height > r.width * 5, `the input is tall (${Math.round(r.width)}x${Math.round(r.height)})`);
  T.eq(getComputedStyle(input).writingMode, "vertical-lr");
  T.eq(input.getAttribute("aria-orientation"), "vertical");
  T.eq(Math.round(s.getBoundingClientRect().height), 240, "the length is the host's height");
  const [low, high] = s.shadowRoot.querySelectorAll(".mark");
  T.ok(low.getBoundingClientRect().top > high.getBoundingClientRect().top + 100, "the minimum's mark is at the bottom");
  T.ok(low.getBoundingClientRect().right <= r.left + 1, "the marks are before the track (on the left)");
  T.ok(Math.abs(low.getBoundingClientRect().right - high.getBoundingClientRect().right) < 1, "aligned against it: the numbers line up");
  input.focus();
  input.stepUp(); // what ArrowUp does to the native range
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await T.settle();
  T.eq(s.value, 26);
  T.eq(new FormData(box.querySelector("form")).get("gain"), "26");
  s.orientation = "horizontal";
  await T.settle();
  T.ok(input.getBoundingClientRect().width > input.getBoundingClientRect().height, "back to horizontal");
  box.remove();
});

T.test("slider thumbs: cap, the --ray-slider-thumb-* variables, no head without a label", async (T) => {
  const box = await mount(`<ray-slider orientation="vertical" thumb="cap" aria-label="Fader" style="height: 200px"></ray-slider>
    <ray-slider label="Own" style="--ray-slider-thumb-size: 30px; --ray-slider-thumb-length: 10px; width: 200px"></ray-slider>`);
  const [cap, own] = box.querySelectorAll("ray-slider");
  const input = cap.shadowRoot.querySelector("input");
  T.eq(Math.round(input.getBoundingClientRect().width), 24, "the cap is 1.5rem across the track");
  T.eq(cap.shadowRoot.querySelector(".head").hidden, true, "no label, no shown value: no head");
  T.ok(Math.abs(input.getBoundingClientRect().top - cap.getBoundingClientRect().top) < 1, "the track starts at the top");
  T.eq(input.getAttribute("aria-label"), "Fader");
  T.eq(Math.round(own.shadowRoot.querySelector("input").getBoundingClientRect().height), 30, "--ray-slider-thumb-size sets the room across the track");
  T.eq(own.shadowRoot.querySelector(".head").hidden, false);
  box.remove();
});

T.test("slider: value, FormData, unit, marks, reset", async (T) => {
  const box = await mount(`<form><ray-slider name="vol" value="40" min="0" max="80" unit="%" show-value label="Volume"></ray-slider></form>`);
  const form = box.querySelector("form");
  const s = form.querySelector("ray-slider");
  T.eq(new FormData(form).get("vol"), "40");
  T.eq(s.control.getAttribute("aria-valuetext"), "40%");
  T.eq(s.control.labels[0].querySelector(".label-text").textContent, "Volume");
  let inputs = 0;
  s.addEventListener("input", () => inputs++);
  s.control.value = "60";
  s.control.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  T.eq(s.value, 60);
  T.eq(inputs, 1);
  T.eq(new FormData(form).get("vol"), "60");
  T.eq(inner(s, ".value").textContent, "60%");
  s.marks = [0, 40, { value: 80, label: "max" }];
  await T.settle();
  T.eq([...s.shadowRoot.querySelectorAll(".mark")].map((m) => m.textContent).join(), "0,40,max");
  form.reset();
  await T.settle();
  T.eq(s.value, 40, "reset");
  box.remove();
});

T.test("stat: trend, inverse, accessible diff", async (T) => {
  const box = await mount(`<ray-stat label="Users" value="10" diff="5"></ray-stat><ray-stat label="Errors" value="3" diff="-2" inverse></ray-stat>`);
  const [up, down] = box.children;
  T.eq(inner(up, ".diff").dataset.trend, "up");
  T.eq(inner(up, ".diff").getAttribute("aria-label"), "Up 5%");
  T.eq(inner(up, ".diff").textContent, "+5%");
  T.eq(inner(down, ".diff").dataset.trend, "down");
  T.eq(getComputedStyle(inner(down, ".diff")).color, getComputedStyle(inner(up, ".diff")).color, "inverse: down shown as good");
  box.remove();
});

T.test("empty state and status bar", async (T) => {
  const box = await mount(`<ray-empty-state label="Nothing"><button slot="actions">Add</button>Text</ray-empty-state>
    <ray-statusbar><ray-statusbar-item action label="2 errors">✕ 2</ray-statusbar-item><ray-statusbar-item slot="right">Ln 1</ray-statusbar-item></ray-statusbar>`);
  const es = box.querySelector("ray-empty-state");
  T.eq(inner(es, ".title").textContent, "Nothing");
  T.eq(inner(es, ".actions").hasAttribute("data-filled"), true);
  const [act, plain] = box.querySelectorAll("ray-statusbar-item");
  T.eq(inner(act, ".item").localName, "button");
  T.eq(inner(act, ".item").getAttribute("aria-label"), "2 errors");
  T.eq(inner(plain, ".item").localName, "span");
  T.eq(box.querySelector("ray-statusbar").getAttribute("aria-label"), "Status bar");
  box.remove();
});

T.test("status bar: when the items do not fit, short texts first, then a … menu by priority", async (T) => {
  const box = await mount(`<div style="width: 1400px"><ray-statusbar>
      <ray-statusbar-item action id="branch" priority="5">main ↑2 ↓1</ray-statusbar-item>
      <ray-statusbar-item action id="errors" priority="10" label="2 errors">✕ 2  ⚠ 5</ray-statusbar-item>
      <ray-statusbar-item id="task">Indexing the project files…</ray-statusbar-item>
      <ray-statusbar-item id="sel" short="12 sel">12 characters selected</ray-statusbar-item>
      <ray-statusbar-item slot="right" id="pos" priority="10" short="1:1">Line 1, Column 1</ray-statusbar-item>
      <ray-statusbar-item slot="right" id="spaces">Spaces: 4</ray-statusbar-item>
      <ray-statusbar-item slot="right" id="enc">UTF-8</ray-statusbar-item>
      <ray-statusbar-item slot="right" id="eol">LF</ray-statusbar-item>
      <ray-statusbar-item slot="right" id="lang" action>Plain Text</ray-statusbar-item>
      <ray-statusbar-item slot="right" id="bell" action label="Notifications">🔔</ray-statusbar-item>
    </ray-statusbar></div>`);
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const wrap = box.firstElementChild;
  const bar = box.querySelector("ray-statusbar");
  const $ = (id) => box.querySelector(`#${id}`);
  const more = bar.shadowRoot.querySelector(".more");
  let reported = null;
  bar.addEventListener("ray-overflow", (e) => { reported = e.detail.items.map((el) => el.id); });
  await frame();
  T.eq(bar.overflowItems.length, 0, "wide: everything shows");
  T.eq(more.hidden, true, "no … button");
  wrap.style.width = "400px";
  await frame();
  await frame();
  const aside = bar.overflowItems.map((el) => el.id);
  T.ok(aside.length > 0, `some go to the menu (${aside})`);
  T.eq(more.hidden, false, "the … button shows");
  T.eq($("sel").hasAttribute("data-short"), true, "a short text first");
  T.eq($("pos").hasAttribute("data-short"), true);
  T.eq(aside.includes("errors") || aside.includes("pos"), false, "the highest priority stays");
  T.eq(aside.slice(0, 3).join(), "sel,task,spaces", "on a tie, nearest the middle first, the sides in turn");
  T.eq(JSON.stringify(reported), JSON.stringify(aside), "ray-overflow reports them");
  // Nothing overlaps: the left side ends before the right one starts.
  const parts = (n) => bar.shadowRoot.querySelector(`[part="${n}"]`).getBoundingClientRect();
  T.ok(parts("left").right <= parts("right").left + 0.5, "no overlap");
  T.ok(bar.scrollWidth <= bar.clientWidth + 1, "it fits");
  // The menu: the items set aside, in the bar's order; an action one clicks it.
  const menu = bar.shadowRoot.querySelector("ray-menu");
  const entries = menu.items;
  T.eq(entries.map((mi) => mi._source.id).join(), bar.overflowItems.filter(() => true).sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1)).map((el) => el.id).join(), "in the bar's order");
  const lang = entries.find((mi) => mi._source.id === "lang");
  if (lang) {
    let clicked = 0;
    $("lang").addEventListener("click", () => clicked++);
    lang.click();
    T.eq(clicked, 1, "choosing an action item clicks it");
  }
  wrap.style.width = "1400px";
  await frame();
  await frame();
  T.eq(bar.overflowItems.length, 0, "wide again: all back");
  T.eq($("sel").hasAttribute("data-short"), false, "and the full texts");
  T.eq(JSON.stringify(reported), "[]");
  bar.overflow = "none";
  wrap.style.width = "400px";
  await frame();
  await frame();
  T.eq(bar.overflowItems.length, 0, "overflow=none: nothing set aside");
  box.remove();
});

T.test("status bar: size sets the height in small steps", async (T) => {
  const box = await mount(`<ray-statusbar><ray-statusbar-item>Ln 1</ray-statusbar-item></ray-statusbar>`);
  const bar = box.firstElementChild;
  const h = () => Math.round(bar.getBoundingClientRect().height);
  T.eq(bar.size, "sm", "sm by default");
  T.eq(h(), 24, "24px");
  for (const [size, px] of [["xs", 22], ["md", 28], ["lg", 32]]) {
    bar.size = size;
    await T.settle();
    T.eq(h(), px, size);
  }
  box.remove();
});

T.test("nav link: link, aria-current, nested toggle", async (T) => {
  const box = await mount(`<ray-nav-link label="Home" href="#home" active></ray-nav-link>
    <ray-nav-link label="Settings"><ray-nav-link label="General" href="#g"></ray-nav-link></ray-nav-link>`);
  const [home, settings] = box.querySelectorAll(":scope > ray-nav-link");
  const a = inner(home, ".link");
  T.eq(a.localName, "a");
  T.eq(a.getAttribute("aria-current"), "page");
  const b = inner(settings, ".link");
  T.eq(b.localName, "button", "a parent toggles");
  T.eq(b.getAttribute("aria-expanded"), "false");
  T.ok(inner(settings, ".chevron svg"), "a parent draws its chevron");
  const kids = inner(settings, ".children");
  T.eq(kids.getBoundingClientRect().height, 0, "collapsed: no height");
  T.eq(kids.inert, true, "collapsed children are inert");
  let toggled = null;
  settings.addEventListener("ray-toggle", (e) => { toggled = e.detail.opened; });
  b.click();
  await T.settle();
  T.eq(settings.opened, true);
  T.eq(toggled, true);
  T.eq(b.getAttribute("aria-expanded"), "true");
  T.ok(kids.getBoundingClientRect().height > 0, "expanded: its children's height");
  T.eq(kids.inert, false, "expanded children are reachable");
  box.remove();
});

T.test("split: keyboard, clamping, collapse, drag, autosave", async (T) => {
  try { localStorage.removeItem("ray-split:test"); localStorage.removeItem("ray-split:test:collapsed"); } catch {}
  const html = `<ray-split position="200" min="100" max="300" autosave="test" style="width: 600px; height: 200px"><div slot="start">a</div><div slot="end">b</div></ray-split>`;
  const box = await mount(html);
  const split = box.querySelector("ray-split");
  const d = split.divider;
  T.eq(Math.round(split.size), 200);
  T.eq(d.getAttribute("role"), "separator");
  T.eq(d.getAttribute("aria-orientation"), "vertical");
  T.eq(d.getAttribute("aria-valuenow"), "33");
  let resized = null;
  split.addEventListener("ray-resize", (e) => { resized = e.detail; });
  key(d, "ArrowRight");
  await T.settle();
  T.eq(Math.round(split.size), 210, "+10");
  key(d, "ArrowRight", { shiftKey: true });
  await T.settle();
  T.eq(Math.round(split.size), 260, "+50 with Shift");
  key(d, "End");
  await T.settle();
  T.eq(Math.round(split.size), 300, "End = max");
  key(d, "ArrowRight");
  await T.settle();
  T.eq(Math.round(split.size), 300, "clamped to max");
  key(d, "Home");
  await T.settle();
  T.eq(Math.round(split.size), 100, "Home = min");
  T.eq(resized.size, 100);
  key(d, "Enter");
  await T.settle();
  T.eq(split.collapsed, true);
  T.eq(Math.round(split.size), 0, "collapsed");
  key(d, "Enter");
  await T.settle();
  T.eq(Math.round(split.size), 100, "restored");
  // Drag with pointer events.
  const r = split.getBoundingClientRect();
  d.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 7, clientX: r.left + 100, clientY: r.top + 10 }));
  d.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 7, clientX: r.left + 180, clientY: r.top + 10 }));
  d.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7, clientX: r.left + 240, clientY: r.top + 10 }));
  await T.settle();
  T.eq(Math.round(split.size), 240, "dragged");
  T.eq(split.hasAttribute("data-dragging"), false);
  box.remove();
  // A new split with the same autosave key comes back at the saved size.
  const again = await mount(html);
  T.eq(Math.round(again.querySelector("ray-split").size), 240, "autosave restored");
  again.querySelector("ray-split").collapsed = true;
  await T.settle();
  again.remove();
  const third = await mount(html);
  const restored = third.querySelector("ray-split");
  T.eq(restored.collapsed, true, "collapsed by script, restored collapsed");
  key(restored.divider, "Enter");
  await T.settle();
  T.eq(Math.round(restored.size), 240, "and opens at the saved size");
  third.remove();
  const fourth = await mount(html.replace("<ray-split ", "<ray-split collapsed "));
  T.eq(fourth.querySelector("ray-split").collapsed, false, "the saved state wins over the attribute");
  fourth.remove();
  try { localStorage.removeItem("ray-split:test"); localStorage.removeItem("ray-split:test:collapsed"); } catch {}
});

T.test("split fixed=end: the end pane has the size, keeps it while the split grows; keys, drag, collapse, rtl", async (T) => {
  const box = await mount(`<ray-split fixed="end" position="200" min="100" max="300" style="width: 600px; height: 200px"><div slot="start">a</div><div slot="end">b</div></ray-split>`);
  const split = box.querySelector("ray-split");
  const d = split.divider;
  const end = split.shadowRoot.querySelector(".end");
  const start = split.shadowRoot.querySelector(".start");
  T.eq(Math.round(split.size), 200);
  T.eq(Math.round(end.getBoundingClientRect().width), 200, "the end pane is the sized one");
  T.eq(d.getAttribute("aria-controls"), "end");
  split.style.width = "800px";
  await T.settle();
  T.eq(Math.round(end.getBoundingClientRect().width), 200, "a wider split: the end pane keeps its width");
  T.ok(start.getBoundingClientRect().width > 550, "and the start pane stretches");
  key(d, "ArrowLeft");
  await T.settle();
  T.eq(Math.round(split.size), 210, "ArrowLeft moves the divider left: the end pane grows");
  key(d, "ArrowRight", { shiftKey: true });
  await T.settle();
  T.eq(Math.round(split.size), 160);
  key(d, "End");
  await T.settle();
  T.eq(Math.round(split.size), 300, "End = max");
  key(d, "Enter");
  await T.settle();
  T.eq(Math.round(end.getBoundingClientRect().width), 0, "collapsed: the end pane");
  T.eq(getComputedStyle(end).visibility, "hidden");
  T.eq(getComputedStyle(start).visibility, "visible");
  key(d, "Enter");
  await T.settle();
  const r = split.getBoundingClientRect();
  d.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 8, clientX: r.right - 300, clientY: r.top + 10 }));
  d.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 8, clientX: r.right - 250, clientY: r.top + 10 }));
  await T.settle();
  T.eq(Math.round(split.size), 250, "dragged: measured from the end edge");
  split.setAttribute("dir", "rtl");
  await T.settle();
  T.ok(end.getBoundingClientRect().right <= start.getBoundingClientRect().left + 1, "rtl: the end pane is on the left");
  key(d, "ArrowRight");
  await T.settle();
  T.eq(Math.round(split.size), 260, "rtl: ArrowRight moves the divider right, the end pane grows");
  d.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 9, clientX: r.left + 260, clientY: r.top + 10 }));
  d.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 9, clientX: r.left + 220, clientY: r.top + 10 }));
  await T.settle();
  T.eq(Math.round(split.size), 220, "rtl drag: from the left edge");
  split.removeAttribute("dir");
  split.orientation = "vertical";
  split.style.height = "500px";
  await T.settle();
  T.ok(Math.abs(end.getBoundingClientRect().bottom - split.getBoundingClientRect().bottom) < 1, "vertical: the end pane is at the bottom");
  T.eq(Math.round(end.getBoundingClientRect().height), 220, "with the size");
  key(d, "ArrowUp");
  await T.settle();
  T.eq(Math.round(split.size), 230, "ArrowUp: the bottom pane grows");
  box.remove();
});

T.test("table: rows, text-only cells, nodes, sorting with aria-sort", async (T) => {
  const box = await mount(`<ray-table label="Apps"></ray-table>`);
  const t = box.firstElementChild;
  t.columns = [
    { key: "name", label: "Name", sortable: true },
    { key: "size", label: "Size", sortable: true, align: "right" },
    { key: "tag", label: "Tag", render: (r) => { const b = document.createElement("b"); b.textContent = r.name; return b; } },
  ];
  t.data = [
    { id: "a", name: "beta", size: 10 },
    { id: "b", name: "<i>alpha</i>", size: 2 },
    { id: "c", name: "gamma", size: 100 },
  ];
  await T.settle();
  const cells = (col) => [...t.shadowRoot.querySelectorAll("tbody tr")].map((tr) => tr.children[col].textContent);
  T.eq(cells(0).join(), "beta,<i>alpha</i>,gamma", "text, never HTML");
  T.eq(t.shadowRoot.querySelector("tbody i"), null, "no <i> element created");
  T.eq(t.shadowRoot.querySelector("tbody td b").textContent, "beta", "render() may return a node");
  T.eq(t.shadowRoot.querySelector("caption").textContent, "Apps");
  const sortBtn = (k) => [...t.shadowRoot.querySelectorAll(".sort")].find((b) => b.dataset.key === k);
  const th = (k) => sortBtn(k).closest("th");
  let sorted = null;
  t.addEventListener("ray-sort", (e) => { sorted = e.detail; });
  sortBtn("size").click();
  await T.settle();
  T.eq(cells(1).join(), "2,10,100", "numeric ascending");
  T.eq(th("size").getAttribute("aria-sort"), "ascending");
  T.eq(sorted.direction, "asc");
  sortBtn("size").focus();
  sortBtn("size").click();
  await T.settle();
  T.eq(cells(1).join(), "100,10,2", "descending");
  T.eq(document.activeElement === t && t.shadowRoot.activeElement === sortBtn("size"), true, "focus kept on the sort button");
  sortBtn("size").click();
  await T.settle();
  T.eq(cells(1).join(), "10,2,100", "third click: original order");
  T.eq(th("size").getAttribute("aria-sort"), "none");
  box.remove();
});

T.test("table: selection, select all, row click and keyboard, empty slot", async (T) => {
  const box = await mount(`<ray-table selectable clickable-rows></ray-table><ray-table><span slot="empty">Nothing here</span></ray-table>`);
  const [t, empty] = box.children;
  t.columns = [{ key: "n", label: "N" }];
  t.data = [{ id: 1, n: "one" }, { id: 2, n: "two" }, { id: 3, n: "three" }];
  await T.settle();
  const rowBoxes = () => [...t.shadowRoot.querySelectorAll("tbody input")];
  const all = () => t.shadowRoot.querySelector('thead input[data-role="all"]');
  let sel = null;
  t.addEventListener("ray-selection-change", (e) => { sel = e.detail.selection; });
  rowBoxes()[1].focus();
  rowBoxes()[1].click();
  await T.settle();
  T.eq(sel.join(), "2");
  T.eq(all().indeterminate, true, "some selected");
  T.eq(t.shadowRoot.activeElement, rowBoxes()[1], "focus restored to the same checkbox");
  T.eq(t.shadowRoot.querySelectorAll('tbody tr[aria-selected="true"]').length, 1);
  all().click();
  await T.settle();
  T.eq(sel.join(), "1,2,3", "select all");
  all().click();
  await T.settle();
  T.eq(sel.join(), "", "none");
  let clicked = null;
  t.addEventListener("ray-row-click", (e) => { clicked = e.detail.row.n; });
  t.shadowRoot.querySelectorAll("tbody tr")[2].children[1].click();
  T.eq(clicked, "three", "row click");
  clicked = null;
  rowBoxes()[0].click();
  T.eq(clicked, null, "a click on the checkbox is not a row click");
  const tr0 = t.shadowRoot.querySelector("tbody tr");
  tr0.focus();
  key(tr0, "ArrowDown");
  T.eq(t.shadowRoot.activeElement, t.shadowRoot.querySelectorAll("tbody tr")[1], "ArrowDown moves between rows");
  key(t.shadowRoot.activeElement, "Enter");
  T.eq(clicked, "two", "Enter activates the row");
  empty.columns = [{ key: "x", label: "X" }];
  empty.data = [];
  await T.settle();
  const slot = empty.shadowRoot.querySelector("tbody slot");
  T.ok(slot && slot.assignedElements()[0]?.textContent === "Nothing here", "slotted empty state in the body");
  box.remove();
});

T.test("palette: scoring", (T) => {
  const open = { label: "Open file…", keywords: ["load"] };
  const fmt = { label: "Format document", description: "ray fmt" };
  T.ok(score(open, "open") > score(open, "file"), "prefix beats word start");
  T.ok(score(open, "load") > 0, "keywords");
  T.ok(score(open, "opf") > 0, "close subsequence");
  T.eq(score(fmt, "run"), 0, "scattered letters do not match");
  T.eq(score(fmt, "zzz"), 0);
  T.ok(score(fmt, "fmt") > 0, "description");
});

// The page's own palettes (the site search, the docs example) lose their
// hotkey while a test mounts its own; the returned function gives it back.
function silencePagePalettes() {
  const saved = [...document.querySelectorAll("ray-command-palette")].map((p) => [p, p.hotkey]);
  for (const [p] of saved) p.hotkey = "";
  return () => { for (const [p, hotkey] of saved) p.hotkey = hotkey; };
}

T.test("palette: the keyboard hint and the accessible name translate", async (T) => {
  const box = await mount(`<ray-command-palette hotkey="" label="Paleta de comandos" navigate-label="moverse" run-label="ejecutar"></ray-command-palette>`);
  const p = box.querySelector("ray-command-palette");
  const hint = () => p.shadowRoot.querySelector('[part="hint"]').textContent.replace(/\s+/g, " ").trim();
  T.eq(hint(), "↑↓ moverse↵ ejecutaresc close", "attributes, and the default where none is given");
  p.closeLabel = "cerrar";
  await T.settle();
  T.eq(hint(), "↑↓ moverse↵ ejecutaresc cerrar", "the property");
  T.eq(p.input.getAttribute("aria-label"), "Paleta de comandos");
  box.remove();
});

T.test("palette: prefix, text or a node, before the label; not searched", async (T) => {
  const box = await mount(`<ray-command-palette hotkey=""></ray-command-palette>`);
  const p = box.querySelector("ray-command-palette");
  const tag = document.createElement("b");
  tag.textContent = "POST";
  p.actions = [
    { id: "get", label: "List users", prefix: "GET" },
    { id: "post", label: "Create user", prefix: tag, icon: "file" },
    { id: "plain", label: "Settings" },
  ];
  await T.settle();
  const options = () => [...p.shadowRoot.querySelectorAll('[role="option"]')];
  const prefixes = () => options().map((o) => o.querySelector(".prefix")?.textContent ?? "-").join();
  T.eq(prefixes(), "GET,POST,-");
  const post = options()[1];
  T.eq([...post.children].map((c) => c.className).slice(0, 3).join(), "icon,prefix,text", "after the icon, before the text");
  T.ok(post.querySelector(".prefix").firstElementChild === tag, "the node itself");
  p.query = "post";
  await T.settle();
  T.eq(options().length, 0, "the prefix is not searched");
  box.remove();
});

T.test("palette: the arrows and Enter work right after opening, before typing", async (T) => {
  const restore = silencePagePalettes();
  const box = await mount(`<ray-command-palette></ray-command-palette>`);
  const p = box.querySelector("ray-command-palette");
  const ran = [];
  p.actions = [{ id: "a", label: "Alpha", onSelect: (a) => ran.push(a.id) }, { id: "b", label: "Beta", onSelect: (a) => ran.push(a.id) }];
  await T.settle();
  p.show();
  await T.settle();
  key(p.input, "ArrowDown");
  T.eq(p.input.getAttribute("aria-activedescendant"), "option-1", "ArrowDown moves at once");
  key(p.input, "Enter");
  await T.settle();
  T.eq(ran.join(), "b", "Enter runs the active one");
  box.remove();
  restore();
});

T.test("palette as a picker: filter, checked, trailing, ray-active, header/footer, limit note, close reason", async (T) => {
  const restore = silencePagePalettes();
  const box = await mount(`<ray-command-palette><span slot="header" id="note">Pick a theme</span><button slot="footer" id="browse">Browse…</button></ray-command-palette>`);
  const p = box.querySelector("ray-command-palette");
  const themes = ["Light", "Monokai", "Solarized", "Dracula", "Nord"].map((label, i) => ({ id: label, label, checked: i === 1, trailing: i % 2 ? "Dark" : "Light" }));
  const active = [];
  const closed = [];
  p.addEventListener("ray-active", (e) => active.push(e.detail.action?.id ?? null));
  p.addEventListener("ray-close", (e) => closed.push(e.detail.reason));
  p.actions = themes;
  p.filter = false;
  await T.settle();
  p.show();
  await T.settle();
  const opts = () => [...p.list.querySelectorAll(".option")];
  T.eq(p.input.getAttribute("aria-activedescendant"), "option-1", "it opens on the checked row");
  T.eq(opts()[1].getAttribute("aria-current"), "true", "marked as in use");
  T.eq(getComputedStyle(opts()[1].querySelector(".mark")).visibility, "visible");
  T.eq(getComputedStyle(opts()[0].querySelector(".mark")).visibility, "hidden", "the others keep the column");
  T.eq(opts()[0].querySelector(".trailing").textContent, "Light", "trailing text");
  T.eq(opts()[0].querySelector(".shortcut"), null, "not split into keys");
  T.eq(active.join(), "Monokai", "ray-active on open");
  key(p.input, "ArrowDown");
  T.eq(active.join(), "Monokai,Solarized", "and on every move");
  p.input.value = "zzz";
  p.input.dispatchEvent(new Event("input"));
  await T.settle();
  T.eq(opts().length, 5, "filter=false: listed as given, whatever is typed");
  p.filter = (a, q) => (a.label.toLowerCase().endsWith(q) ? 1 : 0);
  p.input.value = "rd";
  p.input.dispatchEvent(new Event("input"));
  await T.settle();
  T.eq(p.results.map((a) => a.id).join(), "Nord", "a filter of its own");
  T.ok(getComputedStyle(p.shadowRoot.querySelector(".header")).display !== "none" && getComputedStyle(p.shadowRoot.querySelector(".footer")).display !== "none", "header and footer slots");
  p.filter = undefined;
  p.query = "";
  p.limit = 3;
  await T.settle();
  T.eq(p.shadowRoot.querySelector(".more").textContent, "3 of 5", "limit says so");
  p.limit = 0;
  await T.settle();
  T.eq(opts().length, 5, "limit 0: no limit");
  T.eq(p.shadowRoot.querySelector(".more").hidden, true);
  key(p.input, "Enter");
  await T.settle();
  T.ok(await new Promise((r) => { const end = performance.now() + 2000; (function w() { if (closed.length) r(true); else if (performance.now() > end) r(false); else setTimeout(w, 20); })(); }), "closed");
  T.eq(closed.join(), "select", "reason: select");
  p.show();
  await T.settle();
  p.dialog.close(); // Escape: the dialog closes natively
  await T.settle();
  T.eq(closed.join(), "select,cancel", "reason: cancel");
  p.show();
  await T.settle();
  p.hide();
  await new Promise((r) => setTimeout(r, 400));
  T.eq(closed.join(), "select,cancel,code", "reason: code");
  box.remove();
  restore();
});

T.test("palette: hotkey, filter, combobox ARIA, run, close", async (T) => {
  // The docs page has its own palettes (the site search takes ⌘K): silence them here.
  const restore = silencePagePalettes();
  const box = await mount(`<button id="before">x</button><ray-command-palette></ray-command-palette>`);
  const p = box.querySelector("ray-command-palette");
  let ran = [];
  p.actions = [
    { id: "new", label: "New file", group: "File", shortcut: "⌘ N", onSelect: (a) => ran.push(a.id) },
    { id: "save", label: "Save", group: "File", disabled: true, onSelect: (a) => ran.push(a.id) },
    { id: "run", label: "Run program", group: "Raylang", onSelect: (a) => ran.push(a.id) },
    { id: "test", label: "Run tests", group: "Raylang", onSelect: (a) => ran.push(a.id) },
  ];
  const before = box.querySelector("#before");
  before.focus();
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: mac, ctrlKey: !mac, bubbles: true, cancelable: true }));
  await T.settle();
  T.eq(p.open, true, "hotkey opens");
  T.eq(p.dialog.matches(":modal"), true);
  T.eq(p.shadowRoot.activeElement, p.input, "focus in the search field");
  T.eq(p.input.getAttribute("role"), "combobox");
  T.eq(p.shadowRoot.querySelectorAll('[role="option"]').length, 4);
  p.input.value = "run";
  p.input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  await T.settle();
  const options = () => [...p.shadowRoot.querySelectorAll('[role="option"]')];
  T.eq(options().map((o) => o.querySelector(".label").textContent).join(), "Run program,Run tests");
  T.eq(p.input.getAttribute("aria-activedescendant"), options()[0].id);
  T.eq(options()[0].querySelector("mark").textContent, "Run", "match highlighted");
  key(p.input, "ArrowDown");
  T.eq(p.input.getAttribute("aria-activedescendant"), options()[1].id);
  T.eq(options()[1].getAttribute("aria-selected"), "true");
  let selected = null;
  p.addEventListener("ray-select", (e) => { selected = e.detail.action.id; });
  key(p.input, "Enter");
  await T.settle();
  T.eq(ran.join(), "test", "onSelect called");
  T.eq(selected, "test", "ray-select fired");
  T.eq(p.open, false, "closes after running");
  T.eq(document.activeElement, before, "focus returned");
  p.show();
  await T.settle();
  T.eq(p.input.value, "run", "query kept, selected for retyping");
  p.query = "save";
  await T.settle();
  key(p.input, "Enter");
  await T.settle();
  T.eq(ran.join(), "test", "disabled action does not run");
  p.hide();
  await T.settle();
  p.hotkey = "";
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: mac, ctrlKey: !mac, bubbles: true }));
  await T.settle();
  T.eq(p.open, false, "empty hotkey disables it");
  box.remove();
  restore();
});

T.test("palette: results from the query (ray-query, always), the active one kept", async (T) => {
  const restore = silencePagePalettes();
  const box = await mount(`<ray-command-palette hotkey=""></ray-command-palette>`);
  const p = box.querySelector("ray-command-palette");
  const base = [
    { id: "new", label: "New file", group: "File" },
    { id: "run", label: "Run program", group: "Raylang" },
    { id: "test", label: "Run tests", group: "Raylang" },
  ];
  p.actions = base;
  const queries = [];
  p.addEventListener("ray-query", (e) => {
    queries.push(e.detail.query);
    // A computed result: it matches no word of the query, but is listed first.
    if (e.detail.query === "2*3") p.actions = [{ id: "calc", label: "= 6", group: "Calculator", always: true }, ...base];
  });
  p.show();
  await T.settle();
  const labels = () => [...p.shadowRoot.querySelectorAll('[role="option"]')].map((o) => o.querySelector(".label").textContent).join();
  const type = async (text) => {
    p.input.value = text;
    p.input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    await T.settle();
  };
  await type("2*3");
  T.eq(queries.join(), "2*3", "ray-query with what was typed");
  T.eq(labels(), "= 6", "an always action is listed whatever the query");
  p.query = "x";
  await T.settle();
  T.eq(queries.join(), "2*3", "not fired when the query is set by code");
  await type("run");
  T.eq(labels(), "= 6,Run program,Run tests", "always first, then the matches");
  key(p.input, "ArrowDown");
  key(p.input, "ArrowDown");
  const active = () => p.shadowRoot.getElementById(p.input.getAttribute("aria-activedescendant"))?.querySelector(".label").textContent;
  T.eq(active(), "Run tests");
  // Results that arrive later for the same query: new objects, same ids.
  p.actions = [{ id: "note", label: "Run notes", group: "Notes", always: true }, ...base.map((a) => ({ ...a }))];
  await T.settle();
  T.eq(labels(), "Run notes,Run program,Run tests");
  T.eq(active(), "Run tests", "the active action stays active");
  await type("run p");
  T.eq(active(), "Run notes", "typing starts from the top again");
  p.hide();
  box.remove();
  restore();
});

T.test("palette: two palettes, one hotkey: only one opens", async (T) => {
  const restore = silencePagePalettes();
  const box = await mount(`<ray-command-palette></ray-command-palette><ray-command-palette></ray-command-palette>`);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: mac, ctrlKey: !mac, bubbles: true, cancelable: true }));
  await T.settle();
  T.eq([...box.children].filter((p) => p.open).length, 1);
  for (const p of box.children) p.hide();
  await T.settle();
  box.remove();
  restore();
});
