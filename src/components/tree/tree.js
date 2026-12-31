// <ray-tree>: hierarchical data (files, symbols, results by file, changes):
// the WAI-ARIA tree view, from data.
//
//   tree.items = [
//     { key: "src", label: "src", icon: "folder", children: [
//       { key: "src/main.ray", label: "main.ray", icon: "file" },
//     ] },
//     { key: "docs", label: "docs", children: null },   // null: asked for on opening
//   ];
//
// The rows are plain elements in one shadow root (no component per row) and
// only the rows in view are rendered when the tree has a height of its own
// (core/rows.js). What is open, selected and the cursor are kept by `key`,
// so they survive new `items` (an app that redraws).
//
// One tab stop: the focus stays on the tree and the cursor row is its
// aria-activedescendant. Arrows move it (Right opens or goes to the first
// child, Left closes or goes to the parent), Home/End, Page Up/Down, typing
// jumps to a label, * opens the siblings, Enter activates (and opens or
// closes a parent), Space selects, Shift+F10 or the menu key asks for the
// row's menu.
//
// Events: ray-select ({ key, node, keys }), ray-activate ({ key, node },
// cancelable: the default opens or closes a parent), ray-toggle ({ key,
// node, open }), ray-load ({ key, node }: answer with setChildren), ray-row-menu
// ({ key, node, x, y }: menu.openAt({ x, y })), ray-row-action ({ key, node,
// action }).
//
// With `renamable`, F2 (or rename(key)) edits a label in its row: Enter or
// leaving the field fires ray-rename ({ key, node, value }), Escape gives
// up. With `reorderable`, rows drag onto, before or after others (a closed
// parent opens when held over): ray-move ({ keys, target, position }). The
// tree changes no data on its own: the app applies both and sets `items`.

import { RayElement, css, define, getIcon } from "../../core/core.js";
import { RowWindow } from "../../core/rows.js";
import { isRtl } from "../../core/direction.js";

const styles = css`
  :host {
    --_row-h: var(--ray-tree-row-height, 1.75rem);
    --_indent: var(--ray-tree-indent, 1rem);
    display: block;
    min-height: 0;
    font-size: var(--ray-font-size-sm);
    color: var(--ray-foreground);
  }
  :host([hidden]) { display: none; }
  .scroll { position: relative; height: 100%; max-height: inherit; overflow: auto; outline: none; border-radius: var(--ray-radius-sm); }
  .scroll:focus-visible { box-shadow: inset 0 0 0 2px var(--ray-ring); }
  .rows { position: relative; }
  .row {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: var(--ray-space-1);
    height: var(--_row-h);
    padding-inline: calc(var(--ray-space-1) + var(--_level, 0) * var(--_indent)) var(--ray-space-1);
    white-space: nowrap;
    border-radius: var(--ray-radius-sm);
    cursor: default;
    user-select: none;
  }
  .row:hover { background: var(--ray-accent); }
  .row[aria-selected="true"] { background: var(--ray-tree-selected-background, var(--ray-primary-light)); }
  .row[data-cursor] { box-shadow: inset 0 0 0 1px var(--ray-ring); }
  .scroll:not(:focus-visible) .row[data-cursor]:not([aria-selected="true"]) { box-shadow: none; }
  .row[aria-disabled="true"] { opacity: 0.5; }
  .twisty { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 1rem; height: 1rem; color: var(--ray-muted-foreground); transition: rotate var(--ray-duration-fast); }
  .twisty svg { width: 0.875rem; height: 0.875rem; }
  .row:not([aria-expanded]) .twisty { visibility: hidden; }
  .row[aria-expanded="true"] .twisty { rotate: 90deg; }
  :host(:dir(rtl)) .row[aria-expanded="false"] .twisty { rotate: 180deg; }
  .row[aria-busy="true"] .twisty { animation: ray-tree-busy 1s linear infinite; }
  @keyframes ray-tree-busy { to { rotate: 360deg; } }
  .icon { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 1rem; height: 1rem; color: var(--ray-muted-foreground); }
  .icon:empty { display: none; }
  .icon svg { width: 1rem; height: 1rem; }
  .content { display: flex; align-items: baseline; gap: var(--ray-space-2); flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .label { overflow: hidden; text-overflow: ellipsis; }
  .description { overflow: hidden; text-overflow: ellipsis; font-size: var(--ray-font-size-xs); color: var(--ray-muted-foreground); }
  .description:empty { display: none; }
  .actions { flex: none; display: none; gap: 0.125rem; }
  .row:hover .actions, .row[data-cursor] .actions { display: inline-flex; }
  .actions:empty { display: none !important; }
  .action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.25rem;
    height: 1.25rem;
    padding: 0;
    color: var(--ray-muted-foreground);
    background: transparent;
    border: 0;
    border-radius: var(--ray-radius-sm);
    cursor: pointer;
  }
  .action:hover { color: var(--ray-foreground); background: var(--ray-muted); }
  .action svg { width: 0.875rem; height: 0.875rem; }
  .rename {
    flex: 1;
    min-width: 0;
    height: calc(var(--_row-h) - 4px);
    padding: 0 var(--ray-space-1);
    font: inherit;
    color: var(--ray-foreground);
    background: var(--ray-background);
    border: 1px solid var(--ray-ring);
    border-radius: var(--ray-radius-sm);
    outline: none;
  }
  /* Where a dragged row would go. */
  .row[data-drop="inside"] { box-shadow: inset 0 0 0 2px var(--ray-primary); }
  .row[data-drop="before"] { box-shadow: inset 0 2px 0 var(--ray-primary); }
  .row[data-drop="after"] { box-shadow: inset 0 -2px 0 var(--ray-primary); }
  .row[data-dragging] { opacity: 0.5; }
  @media (prefers-reduced-motion: reduce) { .twisty { transition: none; } }
`;

/** The children of a node as the tree sees them: an array, null (to load) or none. */
function hasChildren(node, kids) {
  if (Array.isArray(kids)) return kids.length > 0;
  return kids === null || Boolean(node?.hasChildren);
}

let ids = 0;

export class RayTree extends RayElement {
  static properties = {
    items: { attribute: false },
    expanded: { attribute: false },
    selected: { attribute: false },
    active: { attribute: false },
    selection: { type: String, reflect: true, default: "single" },
    label: { type: String },
    render: { attribute: false },
    actions: { attribute: false },
    renamable: { type: Boolean, reflect: true },
    reorderable: { type: Boolean, reflect: true },
  };
  static styles = [styles];
  static template = `<div class="scroll" part="tree" role="tree" tabindex="0"><div class="rows" part="rows"></div></div>`;

  /** Open keys. */
  #open = new Set();
  /** Selected keys. */
  #sel = new Set();
  /** Children loaded with setChildren, by key. */
  #loaded = new Map();
  /** Keys asked for with ray-load and not answered yet. */
  #loading = new Set();
  /** The visible rows: { node, key, level, parent, pos, size, kids }. */
  #flat = [];
  /** Key -> its index in #flat. */
  #index = new Map();
  /** Key -> its parent key (every node seen, open or not). */
  #parents = new Map();
  /** Key -> node. */
  #nodes = new Map();
  #cursor = undefined;
  #anchor = undefined;
  #typed = "";
  #typedTimer = 0;
  #id = `ray-tree-${++ids}`;
  #rows;
  /** The key being renamed, and its field (kept across renders). */
  #editing = undefined;
  #field = null;
  /** The keys being dragged, and where they would drop. */
  #dragged = null;
  #drop = null;
  #holdTimer = 0;

  constructor() {
    super();
    this.scroller = this.$(".scroll");
    const content = this.$(".rows");
    this.#rows = new RowWindow(this.scroller, content, {
      create: () => this.#createRow(),
      render: (el, i) => this.#fillRow(el, i),
    });
    this.scroller.addEventListener("keydown", (e) => this.#key(e));
    content.addEventListener("click", (e) => this.#click(e));
    content.addEventListener("dblclick", (e) => {
      const row = this.#rowOf(e);
      if (row && !e.target.closest(".twisty, .action")) this.#activate(row.key);
    });
    content.addEventListener("contextmenu", (e) => {
      const row = this.#rowOf(e);
      if (!row) return;
      e.preventDefault();
      this.#moveCursor(row.key, { reveal: false });
      if (!this.#sel.has(row.key)) this.#select(row.key, e);
      this.emit("ray-row-menu", { key: row.key, node: row.node, x: e.clientX, y: e.clientY });
    });
    // A press anywhere focuses the tree (rows are not focusable themselves).
    content.addEventListener("pointerdown", (e) => {
      if (!e.target.closest(".action, .rename")) this.scroller.focus({ preventScroll: true });
    });
    content.addEventListener("dragstart", (e) => this.#dragStart(e));
    content.addEventListener("dragover", (e) => this.#dragOver(e));
    content.addEventListener("dragleave", (e) => {
      if (!e.relatedTarget || !content.contains(e.relatedTarget)) this.#setDrop(null);
    });
    content.addEventListener("drop", (e) => this.#dropped(e));
    content.addEventListener("dragend", () => this.#dragEnd());
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.#typedTimer);
  }

  update(changed) {
    if (changed.has("expanded")) this.#open = new Set(Array.isArray(this.expanded) ? this.expanded : []);
    if (changed.has("selected")) {
      const s = this.selected;
      this.#sel = new Set(s === undefined || s === null ? [] : Array.isArray(s) ? s : [s]);
    }
    if (changed.has("active") && this.active !== this.#cursor) this.#cursor = this.active;
    this.scroller.setAttribute("aria-multiselectable", String(this.selection === "multiple"));
    if (this.label) this.scroller.setAttribute("aria-label", this.label);
    else this.scroller.removeAttribute("aria-label");
    this.#flatten();
    this.#rows.count = this.#flat.length;
    this.#paintCursor();
  }

  /** Renders the rows again (after changing nodes in place). */
  refresh() {
    this.requestUpdate();
  }

  /** The node of `key`, if the tree has seen it. */
  node(key) {
    return this.#nodes.get(key);
  }

  /** Opens `key` (asking for its children with ray-load when they are null). */
  expand(key) {
    this.#setOpen(key, true, false);
  }

  /** Closes `key`. */
  collapse(key) {
    this.#setOpen(key, false, false);
  }

  /** Opens or closes `key`. */
  toggle(key) {
    this.#setOpen(key, !this.#open.has(key), false);
  }

  /**
   * Opens the parents of `key`, moves the cursor to it and scrolls it into
   * view (a file opened elsewhere, a search result).
   */
  reveal(key) {
    let changed = false;
    for (let p = this.#parents.get(key); p !== undefined; p = this.#parents.get(p)) {
      if (!this.#open.has(p)) {
        this.#open.add(p);
        changed = true;
      }
    }
    if (changed) this.#commitOpen();
    this.#flatten();
    this.#rows.count = this.#flat.length;
    this.#moveCursor(key);
  }

  /**
   * The children of `key`, the answer to ray-load (or to replace them); null
   * forgets them, so the next opening asks again.
   */
  setChildren(key, children) {
    this.#loading.delete(key);
    if (children === null) this.#loaded.delete(key);
    else this.#loaded.set(key, Array.isArray(children) ? children : []);
    this.requestUpdate();
  }

  /**
   * Edits the label of `key` in its row (renamable or not): Enter or leaving
   * the field fires ray-rename, Escape gives up.
   */
  rename(key) {
    const node = this.#nodes.get(key);
    if (!node || node.disabled) return;
    this.reveal(key);
    this.#editing = key;
    this.#field = null;
    this.#rows.refresh();
    const f = this.#field;
    if (f) {
      f.focus();
      const v = f.value;
      // The name without its extension, as a file manager does.
      const dot = v.lastIndexOf(".");
      f.setSelectionRange(0, dot > 0 ? dot : v.length);
    }
  }

  #endRename(commit) {
    const key = this.#editing;
    if (key === undefined) return;
    const value = this.#field?.value ?? "";
    this.#editing = undefined;
    this.#field = null;
    this.#rows.refresh();
    this.scroller.focus({ preventScroll: true });
    const node = this.#nodes.get(key);
    if (commit && node && value.trim() && value !== String(node.label ?? "")) this.emit("ray-rename", { key, node, value });
  }

  #renameField(node) {
    if (this.#field) return this.#field;
    const f = document.createElement("input");
    f.className = "rename";
    f.setAttribute("part", "rename");
    f.setAttribute("aria-label", String(node.label ?? ""));
    f.value = String(node.label ?? "");
    f.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        this.#endRename(true);
      } else if (e.key === "Escape") {
        e.preventDefault();
        this.#endRename(false);
      }
    });
    f.addEventListener("blur", () => { if (this.#field === f) this.#endRename(true); });
    for (const type of ["click", "dblclick", "pointerdown"]) f.addEventListener(type, (e) => e.stopPropagation());
    this.#field = f;
    return f;
  }

  // --- drag and drop ----------------------------------------------------

  #dragStart(e) {
    const row = this.#rowOf(e);
    if (!row || !this.reorderable || this.#editing !== undefined || row.node.disabled) {
      if (row) e.preventDefault();
      return;
    }
    // The selection when the row is in it, else the row.
    const keys = this.#sel.has(row.key) ? this.#flat.filter((r) => this.#sel.has(r.key)).map((r) => r.key) : [row.key];
    this.#dragged = keys;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", keys.map((k) => String(this.#nodes.get(k)?.label ?? k)).join("\n"));
    for (const el of this.$(".rows").children) el.toggleAttribute("data-dragging", keys.includes(this.#flat[Number(el.dataset.index)]?.key));
  }

  // Whether `key` is one of the dragged keys or under one of them.
  #underDragged(key) {
    for (let k = key; k !== undefined; k = this.#parents.get(k)) if (this.#dragged.includes(k)) return true;
    return false;
  }

  #dragOver(e) {
    if (!this.#dragged) return;
    const row = this.#rowOf(e);
    if (!row || this.#underDragged(row.key)) {
      this.#setDrop(null);
      return;
    }
    const el = e.target.closest(".row");
    const r = el.getBoundingClientRect();
    const y = (e.clientY - r.top) / r.height;
    const parent = hasChildren(row.node, row.kids) || Array.isArray(row.kids);
    const position = parent ? (y < 0.25 ? "before" : y > 0.75 ? "after" : "inside") : (y < 0.5 ? "before" : "after");
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    this.#setDrop({ key: row.key, position });
  }

  #setDrop(drop) {
    const same = drop && this.#drop && drop.key === this.#drop.key && drop.position === this.#drop.position;
    if (same) return;
    if (!drop || drop.key !== this.#drop?.key) clearTimeout(this.#holdTimer);
    this.#drop = drop;
    for (const el of this.$(".rows").children) {
      const k = this.#flat[Number(el.dataset.index)]?.key;
      if (drop && k === drop.key) el.setAttribute("data-drop", drop.position);
      else el.removeAttribute("data-drop");
    }
    // Held over a closed parent: it opens.
    if (drop?.position === "inside" && !this.#open.has(drop.key)) {
      clearTimeout(this.#holdTimer);
      const key = drop.key;
      this.#holdTimer = setTimeout(() => { if (this.#drop?.key === key) this.#setOpen(key, true, true); }, 700);
    }
  }

  #dropped(e) {
    if (!this.#dragged || !this.#drop) return;
    e.preventDefault();
    const { key, position } = this.#drop;
    const keys = this.#dragged;
    this.#dragEnd();
    this.emit("ray-move", { keys, target: key, position });
  }

  #dragEnd() {
    clearTimeout(this.#holdTimer);
    this.#dragged = null;
    this.#setDrop(null);
    for (const el of this.$(".rows").children) el.removeAttribute("data-dragging");
  }

  /** The keys of the visible rows, in order. */
  get visibleKeys() {
    return this.#flat.map((r) => r.key);
  }

  // --- data -------------------------------------------------------------

  #kids(node) {
    const key = node?.key;
    if (this.#loaded.has(key)) return this.#loaded.get(key);
    return node?.children;
  }

  #flatten() {
    const flat = [];
    this.#index = new Map();
    this.#parents = new Map();
    this.#nodes = new Map();
    const walk = (list, level, parent, shown) => {
      const nodes = Array.isArray(list) ? list : [];
      nodes.forEach((node, i) => {
        const key = node?.key;
        this.#parents.set(key, parent);
        this.#nodes.set(key, node);
        const kids = this.#kids(node);
        if (shown) {
          this.#index.set(key, flat.length);
          flat.push({ node, key, level, parent, pos: i + 1, size: nodes.length, kids });
        }
        // Closed parents too, so reveal() finds the way down to a key.
        if (Array.isArray(kids)) walk(kids, level + 1, key, shown && this.#open.has(key));
      });
    };
    walk(this.items, 0, undefined, true);
    this.#flat = flat;
    if (this.#cursor !== undefined && !this.#index.has(this.#cursor)) {
      // The cursor's row went (closed or removed): to its nearest visible parent.
      let p = this.#parents.get(this.#cursor);
      while (p !== undefined && !this.#index.has(p)) p = this.#parents.get(p);
      this.#cursor = p !== undefined ? p : flat[0]?.key;
    }
  }

  #setOpen(key, open, byUser) {
    const row = this.#flat[this.#index.get(key)];
    const node = row?.node ?? this.#nodes.get(key);
    if (!node || !hasChildren(node, this.#kids(node)) || this.#open.has(key) === open) return;
    if (open) this.#open.add(key);
    else this.#open.delete(key);
    this.#commitOpen();
    if (open && this.#kids(node) === null && !this.#loading.has(key)) {
      this.#loading.add(key);
      this.emit("ray-load", { key, node });
    }
    if (byUser) this.emit("ray-toggle", { key, node, open });
    this.#flatten();
    this.#rows.count = this.#flat.length;
    this.#paintCursor();
  }

  #commitOpen() {
    this.commitProperty("expanded", [...this.#open]);
  }

  // --- rows -------------------------------------------------------------

  #createRow() {
    const row = document.createElement("div");
    row.className = "row";
    row.setAttribute("role", "treeitem");
    row.setAttribute("part", "row");
    row.innerHTML = `<span class="twisty" part="twisty" aria-hidden="true"></span><span class="icon" part="icon" aria-hidden="true"></span><span class="content" part="content"></span><span class="actions" part="actions"></span>`;
    row.querySelector(".twisty").innerHTML = getIcon("ui.disclosure");
    return row;
  }

  #fillRow(el, i) {
    const r = this.#flat[i];
    if (!r) return;
    const { node, key, level, pos, size, kids } = r;
    el.id = `${this.#id}-${i}`;
    el.dataset.index = String(i);
    el.style.setProperty("--_level", String(level));
    el.setAttribute("aria-level", String(level + 1));
    el.setAttribute("aria-posinset", String(pos));
    el.setAttribute("aria-setsize", String(size));
    if (hasChildren(node, kids)) el.setAttribute("aria-expanded", String(this.#open.has(key)));
    else el.removeAttribute("aria-expanded");
    el.setAttribute("aria-busy", String(this.#loading.has(key) && this.#open.has(key)));
    if (this.selection === "none") el.removeAttribute("aria-selected");
    else el.setAttribute("aria-selected", String(this.#sel.has(key)));
    if (node.disabled) el.setAttribute("aria-disabled", "true");
    else el.removeAttribute("aria-disabled");
    el.toggleAttribute("data-cursor", key === this.#cursor);
    el.draggable = Boolean(this.reorderable) && !node.disabled;
    el.toggleAttribute("data-dragging", Boolean(this.#dragged?.includes(key)));
    if (this.#drop?.key === key) el.setAttribute("data-drop", this.#drop.position);
    else el.removeAttribute("data-drop");
    const icon = el.querySelector(".icon");
    const name = node.icon;
    if (name instanceof Node) icon.replaceChildren(name.cloneNode(true));
    else if (name) {
      const svg = getIcon(String(name));
      if (svg) icon.innerHTML = svg;
      else icon.textContent = String(name);
    } else icon.textContent = "";
    const content = el.querySelector(".content");
    if (key === this.#editing) {
      const f = this.#renameField(node);
      if (f.parentNode !== content) content.replaceChildren(f);
      el.querySelector(".actions").replaceChildren();
      el.setAttribute("aria-label", String(node.label ?? key ?? ""));
      return;
    }
    const own = typeof this.render === "function" ? this.render(node, { key, level, open: this.#open.has(key) }) : undefined;
    if (own instanceof Node) content.replaceChildren(own);
    else if (own !== undefined && own !== null) content.textContent = String(own);
    else {
      content.innerHTML = `<span class="label" part="label"></span><span class="description" part="description"></span>`;
      content.firstChild.textContent = String(node.label ?? key ?? "");
      content.lastChild.textContent = node.description ? String(node.description) : "";
    }
    el.setAttribute("aria-label", String(node.label ?? key ?? ""));
    const actions = el.querySelector(".actions");
    const list = typeof this.actions === "function" ? this.actions(node) ?? [] : [];
    actions.replaceChildren(...list.map((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "action";
      b.tabIndex = -1;
      b.setAttribute("part", "action");
      b.dataset.action = String(a.id ?? "");
      b.setAttribute("aria-label", String(a.label ?? a.id ?? ""));
      b.title = String(a.label ?? a.id ?? "");
      const svg = a.icon ? getIcon(String(a.icon)) : "";
      if (svg) b.innerHTML = svg;
      else b.textContent = String(a.icon ?? a.label ?? "");
      return b;
    }));
  }

  #rowOf(e) {
    const el = e.target.closest?.(".row");
    if (!el) return null;
    return this.#flat[Number(el.dataset.index)] ?? null;
  }

  #paintCursor() {
    const i = this.#index.get(this.#cursor);
    for (const el of this.$(".rows").children) el.toggleAttribute("data-cursor", Number(el.dataset.index) === i && i !== undefined);
    const el = i === undefined ? null : this.#rows.element(i);
    if (el) this.scroller.setAttribute("aria-activedescendant", el.id);
    else this.scroller.removeAttribute("aria-activedescendant");
  }

  #moveCursor(key, { reveal = true } = {}) {
    if (key === undefined || !this.#index.has(key)) return;
    this.#cursor = key;
    this.commitProperty("active", key);
    if (reveal) this.#rows.reveal(this.#index.get(key));
    this.#paintCursor();
  }

  // --- selection --------------------------------------------------------

  #select(key, e = {}) {
    if (this.selection === "none") return;
    const node = this.#nodes.get(key);
    if (!node || node.disabled) return;
    const before = [...this.#sel].join("\u0000");
    if (this.selection === "multiple" && e.shiftKey && this.#anchor !== undefined && this.#index.has(this.#anchor)) {
      const a = this.#index.get(this.#anchor);
      const b = this.#index.get(key);
      const range = this.#flat.slice(Math.min(a, b), Math.max(a, b) + 1).filter((r) => !r.node.disabled).map((r) => r.key);
      this.#sel = new Set((e.metaKey || e.ctrlKey) ? [...this.#sel, ...range] : range);
    } else if (this.selection === "multiple" && (e.metaKey || e.ctrlKey || e.toggle)) {
      if (this.#sel.has(key)) this.#sel.delete(key);
      else this.#sel.add(key);
      this.#anchor = key;
    } else {
      this.#sel = new Set([key]);
      this.#anchor = key;
    }
    if ([...this.#sel].join("\u0000") === before) return;
    const keys = [...this.#sel];
    this.commitProperty("selected", this.selection === "multiple" ? keys : keys[0]);
    this.#rows.refresh();
    this.#paintCursor();
    this.emit("ray-select", { key, node, keys });
  }

  #activate(key) {
    const node = this.#nodes.get(key);
    if (!node || node.disabled) return;
    if (this.emit("ray-activate", { key, node }, { cancelable: true }) && hasChildren(node, this.#kids(node))) {
      this.#setOpen(key, !this.#open.has(key), true);
    }
  }

  #click(e) {
    const row = this.#rowOf(e);
    if (!row) return;
    const action = e.target.closest(".action");
    if (action) {
      this.emit("ray-row-action", { key: row.key, node: row.node, action: action.dataset.action });
      return;
    }
    this.#moveCursor(row.key, { reveal: false });
    if (e.target.closest(".twisty")) {
      this.#setOpen(row.key, !this.#open.has(row.key), true);
      return;
    }
    this.#select(row.key, e);
  }

  // --- keyboard ---------------------------------------------------------

  #key(e) {
    const flat = this.#flat;
    if (!flat.length) return;
    let i = this.#index.get(this.#cursor);
    if (i === undefined) i = -1;
    const row = flat[i];
    const rtl = isRtl(this);
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const go = (j) => {
      const k = flat[Math.max(0, Math.min(flat.length - 1, j))]?.key;
      this.#moveCursor(k);
      if (this.selection === "multiple" && e.shiftKey) this.#select(k, { shiftKey: true });
      else if (this.selection === "single") this.#select(k);
    };
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); go(i + 1); return;
      case "ArrowUp": e.preventDefault(); go(i < 0 ? 0 : i - 1); return;
      case "Home": e.preventDefault(); go(0); return;
      case "End": e.preventDefault(); go(flat.length - 1); return;
      case "PageDown": e.preventDefault(); go(i + this.#rows.pageSize); return;
      case "PageUp": e.preventDefault(); go(i - this.#rows.pageSize); return;
      case forward:
        e.preventDefault();
        if (!row) return go(0);
        if (hasChildren(row.node, row.kids) && !this.#open.has(row.key)) this.#setOpen(row.key, true, true);
        else if (flat[i + 1]?.parent === row.key) go(i + 1);
        return;
      case back:
        e.preventDefault();
        if (!row) return go(0);
        if (this.#open.has(row.key) && hasChildren(row.node, row.kids)) this.#setOpen(row.key, false, true);
        else if (row.parent !== undefined) go(this.#index.get(row.parent));
        return;
      case "Enter":
        e.preventDefault();
        if (row) {
          if (this.selection !== "none") this.#select(row.key);
          this.#activate(row.key);
        }
        return;
      case " ":
        e.preventDefault();
        if (row) this.#select(row.key, { toggle: this.selection === "multiple" });
        return;
      case "*":
        e.preventDefault();
        if (row) {
          for (const r of flat.filter((x) => x.parent === row.parent)) {
            if (hasChildren(r.node, r.kids)) this.#setOpen(r.key, true, true);
          }
        }
        return;
      case "F2":
        if (row && this.renamable) {
          e.preventDefault();
          this.rename(row.key);
        }
        return;
      case "ContextMenu":
      case "F10":
        if (e.key === "F10" && !e.shiftKey) return;
        e.preventDefault();
        if (row) {
          const el = this.#rows.element(i);
          const r = (el ?? this.scroller).getBoundingClientRect();
          this.emit("ray-row-menu", { key: row.key, node: row.node, x: rtl ? r.right : r.left + 24, y: r.bottom });
        }
        return;
      default:
        this.#typeahead(e, i);
    }
  }

  // Typing letters jumps to the next visible row whose label starts with them.
  #typeahead(e, i) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    clearTimeout(this.#typedTimer);
    this.#typed += e.key.toLowerCase();
    this.#typedTimer = setTimeout(() => { this.#typed = ""; }, 500);
    const flat = this.#flat;
    const start = this.#typed.length === 1 ? i + 1 : Math.max(0, i);
    for (let n = 0; n < flat.length; n++) {
      const r = flat[(start + n) % flat.length];
      if (String(r.node.label ?? r.key ?? "").toLowerCase().startsWith(this.#typed)) {
        this.#moveCursor(r.key);
        if (this.selection === "single") this.#select(r.key);
        return;
      }
    }
  }
}

define("ray-tree", RayTree);
