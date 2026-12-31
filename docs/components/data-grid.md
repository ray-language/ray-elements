# Data grid

A data sheet (SQL results, a CSV, SQLite tables) as the WAI-ARIA grid, from columns and rows: a cell cursor (arrows, Home/End, ⌘/Ctrl+Home/End, Page Up/Down), ray-cell-activate and ray-cell-menu with the row and the column, ⌘/Ctrl+C copies the cell; a page of a total (row-offset, total: aria-rowcount, aria-rowindex), row numbers and frozen columns on the left, NULL apart from the empty string. Only the rows in view are rendered when it has a height. For a plain table of records, ray-table.

Import: `import "@raylang/elements/data-grid";` · Category: Data display

## `<ray-data-grid>` (RayDataGrid, extends RayElement)

Properties:

- `columns` (property only): `DataGridColumn[]`. The columns.
- `rows` (property only): `any[]`. The rows shown (objects): a whole result, or a page of one (row-offset, total).
- `rowOffset` (attribute `row-offset`): number, default `0`. The index of the first row in the whole result: aria-rowindex and the row numbers start after it.
- `total`: number. How many rows the whole result has (aria-rowcount), when rows is a page of it.
- `rowNumbers` (attribute `row-numbers`): boolean, reflects. A column of row numbers on the left (row-offset + 1…), frozen.
- `cursor` (property only): `{ row: number; column: string } | null`. The cursor cell: an index in the rows as shown and a column key; it follows the user.
- `sort` (property only): `{ key: string; direction: "asc" | "desc" } | null`. The sort; set it, or let a click on a sortable header change it.
- `manualSort` (attribute `manual-sort`): boolean. Do not sort here (a page of a larger result: sort in the query): listen to ray-sort and pass sorted rows.
- `nullLabel` (attribute `null-label`): string, default `NULL` (text `data-grid.null`). What a null or undefined value shows, dimmed (an empty string stays empty).
- `label`: string. Accessible name.
- `emptyLabel` (attribute `empty-label`): string. Text without rows.

Events:

- `ray-cursor` (detail `DataGridCell`): The cursor moved to another cell; detail: the cell.
- `ray-cell-activate` (detail `DataGridCell`): Enter, F2 or a double click on a cell (open an editor, show the value); detail: the cell.
- `ray-cell-menu` (detail `DataGridCell & { x: number; y: number }`): A right click, Shift+F10 or the menu key on a cell; detail: the cell and { x, y }, the point for menu.openAt({ x, y }).
- `ray-copy` (detail `DataGridCell & { text: string }`): ⌘/Ctrl+C copied the cursor cell; detail: the cell and { text } (null copies as empty).
- `ray-sort` (detail `{ key: string; direction: "asc" | "desc" | null }`): A header changed the sort; detail: { key, direction } (direction null: unsorted).

Parts (`::part()`):

- `grid`: The scroller (role grid): give the ray-data-grid a height, so only the rows in view are rendered.
- `head`: The header row.
- `th`: Every header cell (also named by its column's part).
- `row`: Every row; its height is --ray-data-grid-row-height (1.75rem).
- `td`: Every cell (also named by its column's part).
- `number`: A row number.

Methods and properties:

- `readonly displayRows: any[]`: The rows in display order (sorted unless manual-sort).

Types:

- `{ key: string; label?: string; width?: number | string; align?: "left" | "center" | "right"; frozen?: boolean; sortable?: boolean; part?: string; format?: (value: unknown, row: any) => string; render?: (row: any, rowIndex: number) => string | number | Node | null | undefined; sort?: (a: any, b: any) => number }`: A column of ray-data-grid. width: px or any CSS length (default 10rem). frozen: stays on the left while scrolling sideways (a leading run of frozen columns). format: the text of a value that is not null (render: the whole cell, any value).
- `{ row: any; index: number; rowIndex: number; column: string; value: unknown }`: A cell in the events of ray-data-grid: the row object, its index in rows, its index in the whole result (row-offset + index), the column's key and the value.

Texts (`setStrings`; English):

- `data-grid.null`: NULL
- `data-grid.row-number`: Row

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.49.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<ray-data-grid id="demo-grid" label="Query result" row-numbers style="height: 18rem; border: 1px solid var(--ray-border); border-radius: var(--ray-radius-md); overflow: hidden"></ray-data-grid>
<script type="module">
  const grid = document.getElementById("demo-grid");
  const cities = ["Lima", "Quito", "Bogotá", "Santiago", "Montevideo", null, ""];
  grid.columns = [
    { key: "id", label: "id", width: 72, align: "right", frozen: true, sortable: true },
    { key: "name", label: "name", width: 180, sortable: true },
    { key: "city", label: "city", width: 140, sortable: true },
    { key: "amount", label: "amount", width: 120, align: "right", format: (v) => v.toFixed(2) },
    { key: "created", label: "created_at", width: 200 },
    { key: "note", label: "note", width: 260 },
  ];
  grid.rows = Array.from({ length: 2000 }, (_, i) => ({
    id: i + 1,
    name: `customer ${i + 1}`,
    city: cities[i % cities.length],
    amount: (i * 37.5) % 1000,
    created: new Date(Date.UTC(2026, 0, 1 + (i % 365))).toISOString(),
    note: i % 5 ? null : "follow up",
  }));
</script>
```
