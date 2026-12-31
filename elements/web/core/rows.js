// Long lists of rows of one height (ray-tree, ray-data-grid): only the rows
// in view are in the DOM, inside one scroller.
//
//   const rows = new RowWindow(scroller, content, {
//     create: () => document.createElement("div"),   // a row element
//     render: (el, index) => { el.textContent = …; }, // fill it for `index`
//   });
//   rows.count = 10_000;   // then rows.refresh() after the data changes
//
// `content` gets the full height (count × the row height) and the rows are
// placed in it absolutely, at index × the row height. The row height is
// measured from a rendered row (CSS gives the rows a fixed height). With
// no height of its own the scroller grows with the content and every row is
// rendered; given a height, it scrolls and only the rows in view (plus
// `overscan` on each side) are. `stickyTop()` is the height of what stays
// over the rows at the top of the scroller (a sticky header), for reveal().

export class RowWindow {
  #scroller;
  #content;
  #create;
  #render;
  #overscan;
  #count = 0;
  #rowHeight = 0;
  #frame = 0;
  /** @type {Map<number, HTMLElement>} */
  #shown = new Map();
  /** @type {HTMLElement[]} */
  #pool = [];
  #ro = null;
  #stickyTop;

  constructor(scroller, content, { create, render, overscan = 8, stickyTop = () => 0 }) {
    this.#stickyTop = stickyTop;
    this.#scroller = scroller;
    this.#content = content;
    this.#create = create;
    this.#render = render;
    this.#overscan = overscan;
    content.style.position = "relative";
    scroller.addEventListener("scroll", () => this.schedule(), { passive: true });
    if (typeof ResizeObserver === "function") {
      this.#ro = new ResizeObserver(() => this.schedule());
      this.#ro.observe(scroller);
    }
  }

  get count() {
    return this.#count;
  }

  set count(n) {
    this.#count = Math.max(0, n | 0);
    this.refresh();
  }

  /** The height of a row in px (measured; 0 until a row was laid out). */
  get rowHeight() {
    return this.#rowHeight;
  }

  /**
   * Drops every row element (made by create(): the next render makes new
   * ones), when what create() builds changed (a grid's columns).
   */
  reset() {
    for (const el of this.#shown.values()) el.remove();
    this.#shown.clear();
    this.#pool = [];
    this.#rowHeight = 0;
  }

  /** Renders the rows in view again, now. */
  refresh() {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#paint(true);
  }

  /** Renders on the next frame (scrolling, resizing). */
  schedule() {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#paint(false);
    });
  }

  /** The element of row `index` when it is rendered, else null. */
  element(index) {
    return this.#shown.get(index) ?? null;
  }

  /** Scrolls the least needed for row `index` to be in view, and renders it. */
  reveal(index) {
    if (index < 0 || index >= this.#count) return;
    const h = this.#measure();
    const top = index * h;
    const s = this.#scroller;
    const offset = this.#offset();
    const sticky = this.#stickyTop();
    if (top + offset < s.scrollTop + sticky) s.scrollTop = top + offset - sticky;
    else if (top + offset + h > s.scrollTop + s.clientHeight) s.scrollTop = top + offset + h - s.clientHeight;
    this.#paint(false);
  }

  /** How many rows fit in the view (Page Up / Page Down). */
  get pageSize() {
    const h = this.#measure();
    return Math.max(1, Math.floor((this.#scroller.clientHeight - this.#stickyTop()) / h) - 1);
  }

  disconnect() {
    this.#ro?.disconnect();
    cancelAnimationFrame(this.#frame);
  }

  // Where the content starts inside the scroller (a header above it).
  #offset() {
    return this.#content.offsetTop - (this.#content.offsetParent === this.#scroller ? 0 : this.#scroller.offsetTop);
  }

  #measure() {
    if (this.#rowHeight > 0) return this.#rowHeight;
    const probe = this.#pool[0] ?? this.#shown.values().next().value ?? this.#create();
    const added = !probe.isConnected;
    if (added) {
      probe.style.visibility = "hidden";
      this.#content.append(probe);
    }
    const h = probe.getBoundingClientRect().height;
    if (added) {
      probe.remove();
      probe.style.visibility = "";
      if (!this.#pool.includes(probe)) this.#pool.push(probe);
    }
    // Not laid out yet (hidden): a guess, measured again next time.
    if (h > 0) this.#rowHeight = h;
    return h > 0 ? h : 28;
  }

  #paint(all) {
    const n = this.#count;
    const h = this.#measure();
    this.#content.style.height = `${n * h}px`;
    const s = this.#scroller;
    const offset = this.#offset();
    const first = Math.max(0, Math.floor((s.scrollTop - offset) / h) - this.#overscan);
    const last = Math.min(n - 1, Math.ceil((s.scrollTop - offset + s.clientHeight) / h) + this.#overscan);
    // The rows that left the view go back to the pool.
    for (const [i, el] of this.#shown) {
      if (i < first || i > last || i >= n) {
        el.remove();
        this.#shown.delete(i);
        this.#pool.push(el);
      }
    }
    for (let i = first; i <= last; i++) {
      let el = this.#shown.get(i);
      const fresh = !el;
      if (fresh) {
        el = this.#pool.pop() ?? this.#create();
        el.style.position = "absolute";
        el.style.insetInline = "0";
        this.#shown.set(i, el);
      }
      el.style.top = `${i * h}px`;
      if (fresh || all) this.#render(el, i);
      if (fresh) this.#content.append(el);
    }
  }
}
