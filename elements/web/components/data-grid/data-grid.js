// <ray-data-grid>: a data sheet (SQL results, a CSV, SQLite tables): the
// WAI-ARIA grid with a cell cursor, from `columns` and `rows`.
//
//   grid.columns = [
//     { key: "id", label: "id", align: "right", width: 80, frozen: true },
//     { key: "name", label: "name", width: 200 },
//   ];
//   grid.rows = page;        // the page shown
//   grid.rowOffset = 200;    // its first row is row 201 of…
//   grid.total = 12000;      // …this many (aria-rowcount)
//
// One tab stop: the focus stays on the grid and the cursor cell is its
// aria-activedescendant. Arrows, Home/End (the row), ⌘/Ctrl+Home/End (the
// grid), Page Up/Down move it; Enter, F2 or a double click fire
// ray-cell-activate; Shift+F10, the menu key or a right click fire
// ray-cell-menu (with a point for menu.openAt); ⌘/Ctrl+C copies the cell.
// null and undefined show `null-label` ("NULL"), dimmed, apart from "".
// Only the rows in view are rendered when the grid has a height
// (core/rows.js); the header stays on top, frozen columns on the left.

import { RayElement, css, define, defineStrings } from "../../core/core.js";
import { RowWindow } from "../../core/rows.js";
import { isRtl } from "../../core/direction.js";

// The texts it writes, in English (setStrings translates them; one per line: the tools read them).
const STRINGS = {
  "data-grid.null": "NULL",
  "data-grid.row-number": "Row",
};
defineStrings(STRINGS);

const styles = css`
  :host {
    --_row-h: var(--ray-data-grid-row-height, 1.75rem);
    --_bg: var(--ray-data-grid-background, var(--ray-background));
    display: block;
    min-height: 0;
    font-size: var(--ray-font-size-sm);
    color: var(--ray-foreground);
  }
  :host([hidden]) { display: none; }
  .scroll { position: relative; height: 100%; max-height: inherit; overflow: auto; outline: none; background: var(--_bg); }
  .scroll:focus-visible { box-shadow: inset 0 0 0 2px var(--ray-ring); }
  .head, .row { display: grid; grid-template-columns: var(--_cols); width: var(--_width); min-width: 100%; }
  .head { position: sticky; top: 0; z-index: 2; background: var(--ray-subtle); border-bottom: 1px solid var(--ray-border); }
  .rows { width: var(--_width); min-width: 100%; }
  .row { box-sizing: border-box; height: var(--_row-h); }
  .cell, .th {
    box-sizing: border-box;
    min-width: 0;
    padding: 0 var(--ray-space-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: var(--_row-h);
    border-inline-end: 1px solid var(--ray-border);
  }
  .cell { background: var(--_bg); border-bottom: 1px solid color-mix(in srgb, var(--ray-border) 60%, transparent); }
  .th { position: relative; font-weight: var(--ray-font-weight-medium); background: var(--ray-subtle); user-select: none; }
  .th .sort { all: unset; display: inline-flex; align-items: center; gap: var(--ray-space-1); cursor: pointer; max-width: 100%; }
  .th .arrow { font-size: 0.75em; color: var(--ray-muted-foreground); visibility: hidden; }
  .th[aria-sort="ascending"] .arrow, .th[aria-sort="descending"] .arrow { visibility: visible; color: var(--ray-foreground); }
  .th[aria-sort="descending"] .arrow { rotate: 180deg; }
  [data-align="right"] { text-align: end; }
  [data-align="center"] { text-align: center; }
  .number { position: sticky; inset-inline-start: 0; z-index: 1; text-align: end; color: var(--ray-muted-foreground); background: var(--ray-subtle); font-variant-numeric: tabular-nums; }
  .th.number { z-index: 3; }
  .frozen { position: sticky; z-index: 1; }
  .th.frozen { z-index: 3; }
  .cell[data-null] { color: var(--ray-muted-foreground); font-style: italic; }
  .cell[data-cursor] { box-shadow: inset 0 0 0 2px var(--ray-primary); }
  .scroll:not(:focus-within) .cell[data-cursor] { box-shadow: inset 0 0 0 1px var(--ray-muted-foreground); }
  .row:hover .cell { background: color-mix(in srgb, var(--ray-accent) 50%, var(--_bg)); }
  .row:hover .number { background: var(--ray-subtle); }
  .empty { padding: var(--ray-space-6); text-align: center; color: var(--ray-muted-foreground); }
  .empty[hidden] { display: none; }
`;

/** A column width as CSS. */
function width(w) {
  if (typeof w === "number") return `${w}px`;
  if (typeof w === "string" && w.trim()) return w;
  return "10rem";
}

function compare(a, b) {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

let ids = 0;

export class RayDataGrid extends RayElement {
  static properties = {
    columns: { attribute: false },
    rows: { attribute: false },
    rowOffset: { type: Number, attribute: "row-offset", default: 0 },
    total: { type: Number },
    rowNumbers: { type: Boolean, attribute: "row-numbers", reflect: true },
    cursor: { attribute: false },
    sort: { attribute: false },
    manualSort: { type: Boolean, attribute: "manual-sort" },
    nullLabel: { type: String, attribute: "null-label", string: "data-grid.null" },
    label: { type: String },
    emptyLabel: { type: String, attribute: "empty-label" },
  };
  static styles = [styles];
  static template = `<div class="scroll" part="grid" role="grid" tabindex="0"><div class="head" part="head" role="row"></div><div class="rows" part="rows" role="rowgroup"></div><div class="empty" part="empty" hidden></div></div>`;

  #id = `ray-data-grid-${++ids}`;
  #rows;
  /** The rows in display order (sorted here unless manual-sort). */
  #view = [];
  /** The cursor: an index in #view and a column index. */
  #r = -1;
  #c = 0;
  #cols = [];
  /** The inline start of each frozen column, as CSS. */
  #lefts = [];

  constructor() {
    super();
    this.scroller = this.$(".scroll");
    this.head = this.$(".head");
    const body = this.$(".rows");
    this.#rows = new RowWindow(this.scroller, body, {
      create: () => this.#createRow(),
      render: (el, i) => this.#fillRow(el, i),
      stickyTop: () => this.head.offsetHeight,
    });
    this.scroller.addEventListener("keydown", (e) => this.#key(e));
    body.addEventListener("click", (e) => {
      const at = this.#cellOf(e);
      if (at) this.#move(at.r, at.c, { reveal: false });
    });
    body.addEventListener("dblclick", (e) => {
      const at = this.#cellOf(e);
      if (at) this.#emitCell("ray-cell-activate", at.r, at.c);
    });
    body.addEventListener("contextmenu", (e) => {
      const at = this.#cellOf(e);
      if (!at) return;
      e.preventDefault();
      this.#move(at.r, at.c, { reveal: false });
      this.#emitCell("ray-cell-menu", at.r, at.c, { x: e.clientX, y: e.clientY });
    });
    body.addEventListener("pointerdown", () => this.scroller.focus({ preventScroll: true }));
    this.head.addEventListener("click", (e) => {
      const b = e.target.closest?.(".sort");
      if (b) this.#sortBy(b.dataset.key);
    });
  }

  /** The rows in display order (sorted unless manual-sort). */
  get displayRows() {
    return this.#view;
  }

  update(changed) {
    this.#cols = Array.isArray(this.columns) ? this.columns : [];
    const data = Array.isArray(this.rows) ? this.rows : [];
    const s = this.sort;
    if (s?.key && s.direction && !this.manualSort) {
      const col = this.#cols.find((c) => c.key === s.key);
      const cmp = col?.sort ?? ((a, b) => compare(a?.[s.key], b?.[s.key]));
      const sorted = [...data].sort(cmp);
      this.#view = s.direction === "desc" ? sorted.reverse() : sorted;
    } else {
      this.#view = data;
    }
    if (changed.has("cursor") && this.cursor) {
      const c = this.#cols.findIndex((col) => col.key === this.cursor.column);
      this.#r = Math.min(this.#view.length - 1, Math.max(0, Number(this.cursor.row) || 0));
      this.#c = Math.max(0, c);
    }
    if (this.#r >= this.#view.length) this.#r = this.#view.length - 1;
    if (this.#c >= this.#cols.length) this.#c = Math.max(0, this.#cols.length - 1);
    this.#layout();
    this.#header();
    const g = this.scroller;
    const total = Number.isFinite(this.total) && this.total > 0 ? this.total : this.#view.length;
    g.setAttribute("aria-rowcount", String(total + 1));
    g.setAttribute("aria-colcount", String(this.#cols.length + (this.rowNumbers ? 1 : 0)));
    if (this.label) g.setAttribute("aria-label", this.label);
    else g.removeAttribute("aria-label");
    const empty = this.$(".empty");
    empty.hidden = this.#view.length > 0;
    empty.textContent = this.emptyLabel ?? "";
    if (!empty.textContent) empty.hidden = true;
    // Columns changed: the pooled rows have the wrong cells.
    if (changed.has("columns") || changed.has("rowNumbers")) this.#rows.reset();
    this.#rows.count = this.#view.length;
    this.#rows.refresh();
    this.#paintCursor();
  }

  // The grid template, the total width and the left of the frozen columns.
  #layout() {
    const widths = this.#cols.map((c) => width(c.width));
    const digits = String((this.rowOffset ?? 0) + Math.max(this.#view.length, 1)).length;
    const num = this.rowNumbers ? `calc(${digits}ch + 1.25rem)` : null;
    const all = num ? [num, ...widths] : widths;
    this.style.setProperty("--_cols", all.join(" ") || "1fr");
    this.style.setProperty("--_width", all.length ? `calc(${all.join(" + ")})` : "100%");
    this.#lefts = [];
    let acc = num ? [num] : [];
    this.#cols.forEach((c, i) => {
      this.#lefts[i] = acc.length ? `calc(${acc.join(" + ")})` : "0px";
      acc = [...acc, widths[i]];
    });
  }

  #frozen(i) {
    // Only a leading run of frozen columns stays on the left.
    for (let j = 0; j <= i; j++) if (!this.#cols[j]?.frozen) return false;
    return true;
  }

  #header() {
    const cells = [];
    if (this.rowNumbers) {
      const th = document.createElement("div");
      th.className = "th number";
      th.setAttribute("role", "columnheader");
      th.setAttribute("aria-colindex", "1");
      th.setAttribute("aria-label", this.t("data-grid.row-number"));
      th.textContent = "#";
      cells.push(th);
    }
    const s = this.sort;
    this.#cols.forEach((col, i) => {
      const th = document.createElement("div");
      th.className = "th";
      th.setAttribute("role", "columnheader");
      th.setAttribute("part", `th${col.part ? ` ${col.part}` : ""}`);
      th.setAttribute("aria-colindex", String(i + 1 + (this.rowNumbers ? 1 : 0)));
      if (col.align) th.dataset.align = col.align;
      this.#place(th, i);
      const text = String(col.label ?? col.key);
      if (col.sortable) {
        const dir = s && s.key === col.key ? s.direction : null;
        th.setAttribute("aria-sort", dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none");
        const b = document.createElement("button");
        b.className = "sort";
        b.type = "button";
        b.tabIndex = -1;
        b.dataset.key = col.key;
        b.append(text);
        const arrow = document.createElement("span");
        arrow.className = "arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "▲";
        b.append(arrow);
        th.append(b);
      } else {
        th.textContent = text;
      }
      th.title = text;
      cells.push(th);
    });
    this.head.replaceChildren(...cells);
    this.head.setAttribute("aria-rowindex", "1");
  }

  #place(el, i) {
    if (this.#frozen(i)) {
      el.classList.add("frozen");
      el.style.insetInlineStart = this.#lefts[i];
    } else {
      el.classList.remove("frozen");
      el.style.insetInlineStart = "";
    }
  }

  #createRow() {
    const row = document.createElement("div");
    row.className = "row";
    row.setAttribute("role", "row");
    row.setAttribute("part", "row");
    if (this.rowNumbers) {
      const n = document.createElement("div");
      n.className = "cell number";
      n.setAttribute("role", "rowheader");
      n.setAttribute("part", "number");
      row.append(n);
    }
    this.#cols.forEach((col, i) => {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.setAttribute("role", "gridcell");
      cell.setAttribute("part", `td${col.part ? ` ${col.part}` : ""}`);
      cell.dataset.col = String(i);
      if (col.align) cell.dataset.align = col.align;
      this.#place(cell, i);
      row.append(cell);
    });
    return row;
  }

  #fillRow(el, i) {
    const data = this.#view[i];
    const abs = (this.rowOffset ?? 0) + i;
    el.dataset.index = String(i);
    el.setAttribute("aria-rowindex", String(abs + 2));
    const shift = this.rowNumbers ? 1 : 0;
    if (this.rowNumbers) {
      el.firstChild.textContent = String(abs + 1);
      el.firstChild.setAttribute("aria-colindex", "1");
    }
    this.#cols.forEach((col, j) => {
      const cell = el.children[j + shift];
      if (!cell) return;
      cell.id = `${this.#id}-${i}-${j}`;
      cell.setAttribute("aria-colindex", String(j + 1 + shift));
      cell.toggleAttribute("data-cursor", i === this.#r && j === this.#c);
      const value = data?.[col.key];
      const own = typeof col.render === "function" ? col.render(data, abs) : undefined;
      if (own instanceof Node) {
        cell.removeAttribute("data-null");
        cell.replaceChildren(own);
      } else if (own !== undefined && own !== null) {
        cell.removeAttribute("data-null");
        cell.textContent = String(own);
      } else if (value === null || value === undefined) {
        cell.setAttribute("data-null", "");
        cell.textContent = this.nullLabel ?? "NULL";
      } else {
        cell.removeAttribute("data-null");
        cell.textContent = typeof col.format === "function" ? String(col.format(value, data)) : String(value);
      }
    });
  }

  #cellOf(e) {
    const cell = e.target.closest?.(".cell[data-col]");
    const row = cell?.closest(".row");
    if (!cell || !row) return null;
    return { r: Number(row.dataset.index), c: Number(cell.dataset.col) };
  }

  #paintCursor() {
    for (const cell of this.$(".rows").querySelectorAll(".cell[data-cursor]")) cell.removeAttribute("data-cursor");
    const row = this.#rows.element(this.#r);
    const cell = row?.querySelector(`.cell[data-col="${this.#c}"]`);
    if (cell) {
      cell.setAttribute("data-cursor", "");
      this.scroller.setAttribute("aria-activedescendant", cell.id);
    } else {
      this.scroller.removeAttribute("aria-activedescendant");
    }
  }

  #move(r, c, { reveal = true } = {}) {
    const n = this.#view.length;
    if (!n || !this.#cols.length) return;
    r = Math.max(0, Math.min(n - 1, r));
    c = Math.max(0, Math.min(this.#cols.length - 1, c));
    const moved = r !== this.#r || c !== this.#c;
    this.#r = r;
    this.#c = c;
    if (reveal) this.#rows.reveal(r);
    this.#paintCursor();
    if (reveal) this.#revealColumn();
    if (!moved) return;
    const column = this.#cols[c].key;
    this.commitProperty("cursor", { row: r, column });
    this.emit("ray-cursor", this.#detail(r, c));
  }

  // Scrolls sideways for the cursor cell, past the frozen columns.
  #revealColumn() {
    const cell = this.#rows.element(this.#r)?.querySelector(`.cell[data-col="${this.#c}"]`);
    if (!cell || cell.classList.contains("frozen")) return;
    const s = this.scroller;
    const rtl = isRtl(this);
    let frozen = 0;
    for (const el of cell.parentElement.querySelectorAll(".frozen, .number")) frozen += el.offsetWidth;
    const start = rtl ? s.scrollWidth - cell.offsetLeft - cell.offsetWidth : cell.offsetLeft;
    const left = Math.abs(s.scrollLeft);
    let next = left;
    if (start - frozen < left) next = start - frozen;
    else if (start + cell.offsetWidth > left + s.clientWidth) next = start + cell.offsetWidth - s.clientWidth;
    if (next !== left) s.scrollLeft = rtl ? -next : next;
  }

  #detail(r, c) {
    const row = this.#view[r];
    const column = this.#cols[c]?.key;
    return { row, index: r, rowIndex: (this.rowOffset ?? 0) + r, column, value: row?.[column] };
  }

  #emitCell(type, r, c, extra = {}) {
    if (!this.#view[r] || !this.#cols[c]) return;
    this.emit(type, { ...this.#detail(r, c), ...extra });
  }

  #sortBy(key) {
    const s = this.sort;
    const dir = s && s.key === key ? s.direction : null;
    const next = dir === null ? "asc" : dir === "asc" ? "desc" : null;
    this.sort = next ? { key, direction: next } : null;
    this.emit("ray-sort", { key, direction: next });
  }

  async #copy() {
    const d = this.#detail(this.#r, this.#c);
    if (!d.row) return;
    const col = this.#cols[this.#c];
    const v = d.value;
    const text = v === null || v === undefined ? "" : typeof col.format === "function" ? String(col.format(v, d.row)) : String(v);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      this.shadowRoot.append(area);
      area.select();
      try {
        document.execCommand("copy");
      } catch {
        // No clipboard here: nothing to do.
      }
      area.remove();
      this.scroller.focus({ preventScroll: true });
    }
    this.emit("ray-copy", { text, ...d });
  }

  #key(e) {
    const n = this.#view.length;
    if (!n || !this.#cols.length) return;
    const r = Math.max(0, this.#r);
    const c = this.#c;
    const mod = e.metaKey || e.ctrlKey;
    const rtl = isRtl(this);
    const right = rtl ? -1 : 1;
    const page = this.#rows.pageSize;
    const go = (row, col) => {
      e.preventDefault();
      this.#move(row, col);
    };
    switch (e.key) {
      case "ArrowDown": return go(this.#r < 0 ? 0 : r + 1, c);
      case "ArrowUp": return go(r - 1, c);
      case "ArrowRight": return go(r, c + right);
      case "ArrowLeft": return go(r, c - right);
      case "Home": return go(mod ? 0 : r, 0);
      case "End": return go(mod ? n - 1 : r, this.#cols.length - 1);
      case "PageDown": return go(r + page, c);
      case "PageUp": return go(r - page, c);
      case "Enter":
      case "F2":
        e.preventDefault();
        if (this.#r < 0) this.#move(0, c);
        this.#emitCell("ray-cell-activate", this.#r, this.#c);
        return;
      case "ContextMenu":
      case "F10": {
        if (e.key === "F10" && !e.shiftKey) return;
        e.preventDefault();
        if (this.#r < 0) this.#move(0, c);
        const cell = this.#rows.element(this.#r)?.querySelector(`.cell[data-col="${this.#c}"]`);
        const box = (cell ?? this.scroller).getBoundingClientRect();
        this.#emitCell("ray-cell-menu", this.#r, this.#c, { x: rtl ? box.right : box.left + 8, y: box.bottom });
        return;
      }
      default:
        if (mod && e.key.toLowerCase() === "c" && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          this.#copy();
        }
    }
  }
}

define("ray-data-grid", RayDataGrid);
