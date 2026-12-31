// page: docs/components/all.html
//
// ray-data-grid in the real webview: grid ARIA for a page of a total, the
// cell cursor and its keys, cell events, NULL, frozen columns, sorting and
// only the rows in view.

const T = window.__rayTest;
await customElements.whenDefined("ray-data-grid");

async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}
const key = (el, k, extra = {}) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, composed: true, cancelable: true, ...extra }));
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const columns = () => [
  { key: "id", label: "id", width: 60, align: "right", frozen: true, sortable: true },
  { key: "name", label: "name", width: 160, sortable: true },
  { key: "note", label: "note", width: 400 },
  { key: "extra", label: "extra", width: 400 },
];

T.test("data grid: grid ARIA for a page of a total, row numbers, NULL apart from empty", async (T) => {
  const box = await mount(`<ray-data-grid label="Result" row-numbers row-offset="200" style="height: 200px; width: 500px"></ray-data-grid>`);
  const grid = box.firstElementChild;
  grid.total = 12000;
  grid.columns = columns();
  grid.rows = [{ id: 201, name: "a", note: null, extra: "" }, { id: 202, name: "b", note: "x", extra: undefined }];
  await T.settle();
  const g = grid.scroller;
  T.eq(g.getAttribute("role"), "grid");
  T.eq(g.getAttribute("aria-label"), "Result");
  T.eq(g.getAttribute("aria-rowcount"), "12001", "the total, with the header row");
  T.eq(g.getAttribute("aria-colcount"), "5", "the number column counts");
  const rows = [...grid.shadowRoot.querySelectorAll(".rows .row")].sort((a, b) => a.dataset.index - b.dataset.index);
  T.eq(rows[0].getAttribute("aria-rowindex"), "202", "row 201 of the result (the header is 1)");
  T.eq(rows[0].querySelector(".number").textContent, "201", "row numbers from row-offset");
  T.eq(rows[0].querySelector(".number").getAttribute("role"), "rowheader");
  const cell = (r, c) => rows[r].querySelector(`.cell[data-col="${c}"]`);
  T.eq(cell(0, 2).textContent, "NULL");
  T.ok(cell(0, 2).hasAttribute("data-null"), "null is marked (dimmed)");
  T.eq(cell(0, 3).textContent, "", "the empty string stays empty");
  T.eq(cell(0, 3).hasAttribute("data-null"), false);
  T.ok(cell(1, 3).hasAttribute("data-null"), "undefined too");
  grid.nullLabel = "∅";
  await T.settle();
  T.eq(grid.shadowRoot.querySelector('.cell[data-null]').textContent, "∅", "null-label");
  T.eq(cell(0, 0).getAttribute("role"), "gridcell");
  T.eq(cell(0, 0).dataset.align, "right");
  box.remove();
});

T.test("data grid: the cell cursor, its keys, frozen columns and sideways scroll", async (T) => {
  const box = await mount(`<ray-data-grid style="height: 200px; width: 420px"></ray-data-grid>`);
  const grid = box.firstElementChild;
  grid.columns = columns();
  grid.rows = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, name: `n${i}`, note: `note ${i}`, extra: `x${i}` }));
  await T.settle();
  const g = grid.scroller;
  const moves = [];
  grid.addEventListener("ray-cursor", (e) => moves.push(`${e.detail.index}:${e.detail.column}`));
  g.focus();
  key(g, "ArrowDown");
  T.eq(JSON.stringify(grid.cursor), JSON.stringify({ row: 0, column: "id" }), "the first arrow: the first cell");
  const active = () => grid.shadowRoot.getElementById(g.getAttribute("aria-activedescendant"));
  T.eq(active()?.textContent, "1", "aria-activedescendant on the cell");
  key(g, "ArrowRight");
  key(g, "ArrowRight");
  key(g, "ArrowDown");
  T.eq(JSON.stringify(grid.cursor), JSON.stringify({ row: 1, column: "note" }));
  T.eq(moves.join(), "0:id,0:name,0:note,1:note", "ray-cursor on each move");
  key(g, "End");
  T.eq(grid.cursor.column, "extra", "End: the end of the row");
  await frame();
  const extra = active();
  const frozen = grid.shadowRoot.querySelector(".row .cell.frozen");
  T.ok(g.scrollLeft > 0, `scrolled sideways for it (${g.scrollLeft})`);
  T.ok(Math.abs(frozen.getBoundingClientRect().left - g.getBoundingClientRect().left) <= 1, "the frozen column stays on the left");
  T.ok(extra.getBoundingClientRect().right <= g.getBoundingClientRect().right + 1, "the cursor cell in view");
  key(g, "Home");
  T.eq(grid.cursor.column, "id", "Home: the start of the row");
  key(g, "End", { ctrlKey: true, metaKey: true });
  await frame();
  T.eq(JSON.stringify(grid.cursor), JSON.stringify({ row: 99, column: "extra" }), "⌘/Ctrl+End: the last cell");
  T.ok(active(), "rendered after the scroll");
  T.ok(grid.shadowRoot.querySelectorAll(".rows .row").length < 40, "only the rows in view");
  const head = grid.shadowRoot.querySelector(".head").getBoundingClientRect();
  T.ok(active().getBoundingClientRect().top >= head.bottom - 1, "not under the sticky header");
  key(g, "PageUp");
  T.ok(grid.cursor.row < 99 && grid.cursor.row > 85, `Page Up (${grid.cursor.row})`);
  key(g, "Home", { ctrlKey: true, metaKey: true });
  await frame();
  T.eq(JSON.stringify(grid.cursor), JSON.stringify({ row: 0, column: "id" }));
  T.ok(active().getBoundingClientRect().top >= head.bottom - 1, "back at the top, under the header");
  box.remove();
});

T.test("data grid: activate, the cell's menu, copy, sort", async (T) => {
  const box = await mount(`<ray-data-grid style="height: 200px"></ray-data-grid>`);
  const grid = box.firstElementChild;
  grid.columns = columns();
  grid.rows = [{ id: 2, name: "beta", note: null }, { id: 1, name: "alpha", note: "n" }, { id: 3, name: "gamma", note: "m" }];
  await T.settle();
  const g = grid.scroller;
  const cellEl = (r, c) => [...grid.shadowRoot.querySelectorAll(".rows .row")].find((x) => x.dataset.index === String(r)).querySelector(`.cell[data-col="${c}"]`);
  let act = null;
  grid.addEventListener("ray-cell-activate", (e) => { act = `${e.detail.rowIndex}:${e.detail.column}=${e.detail.value}`; });
  cellEl(1, 1).dispatchEvent(new MouseEvent("dblclick", { bubbles: true, composed: true }));
  T.eq(act, "1:name=alpha", "double click");
  cellEl(0, 2).click();
  T.eq(JSON.stringify(grid.cursor), JSON.stringify({ row: 0, column: "note" }), "a click moves the cursor");
  key(g, "Enter");
  T.eq(act, "0:note=null", "Enter, with a null value");
  let menu = null;
  grid.addEventListener("ray-cell-menu", (e) => { menu = e.detail; });
  const ev = new MouseEvent("contextmenu", { bubbles: true, composed: true, cancelable: true, clientX: 50, clientY: 60 });
  cellEl(2, 1).dispatchEvent(ev);
  T.eq(ev.defaultPrevented, true);
  T.eq(`${menu.row.name}:${menu.column}@${menu.x},${menu.y}`, "gamma:name@50,60", "ray-cell-menu with the row, the column and the point");
  key(g, "F10", { shiftKey: true });
  T.ok(menu.x > 0 && menu.y > 0 && menu.column === "name", "Shift+F10 too, at the cell");
  let copied = null;
  grid.addEventListener("ray-copy", (e) => { copied = e.detail.text; });
  key(g, "c", { ctrlKey: true, metaKey: true });
  T.ok(await new Promise((r) => { const end = performance.now() + 2000; (function w() { if (copied !== null) r(true); else if (performance.now() > end) r(false); else setTimeout(w, 20); })(); }), "copied");
  T.eq(copied, "gamma");
  const sorts = [];
  grid.addEventListener("ray-sort", (e) => sorts.push(`${e.detail.key}:${e.detail.direction}`));
  grid.shadowRoot.querySelector('.sort[data-key="id"]').click();
  await T.settle();
  T.eq(grid.displayRows.map((r) => r.id).join(), "1,2,3", "sorted here");
  T.eq(grid.shadowRoot.querySelector(".th[aria-sort=ascending]")?.textContent.startsWith("id"), true, "aria-sort");
  grid.shadowRoot.querySelector('.sort[data-key="id"]').click();
  await T.settle();
  T.eq(grid.displayRows.map((r) => r.id).join(), "3,2,1");
  grid.manualSort = true;
  grid.shadowRoot.querySelector('.sort[data-key="id"]').click();
  await T.settle();
  T.eq(sorts.join(), "id:asc,id:desc,id:null", "ray-sort each time");
  grid.sort = { key: "id", direction: "asc" };
  await T.settle();
  T.eq(grid.displayRows.map((r) => r.id).join(), "2,1,3", "manual-sort: as given");
  box.remove();
});
