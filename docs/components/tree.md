# Tree

Hierarchical data (files, symbols, results by file) as the WAI-ARIA tree view, from data: rows in one shadow root, only those in view rendered when the tree has a height; children asked for on opening (ray-load); what is open, selected and the cursor kept by key across new items. One tab stop; arrows, Home/End, Page Up/Down, typeahead, *, Enter, Space, Shift+F10 for the row's menu. renamable: F2 edits a label in its row (ray-rename); reorderable: rows drag onto, before or after others (ray-move); the app applies both.

Import: `import "@raylang/elements/tree";` · Category: Data display

## `<ray-tree>` (RayTree, extends RayElement)

Properties:

- `items` (property only): `TreeNode[]`. The top-level nodes. Assign a new array when the data changes (what is open, selected and the cursor are kept by key), or change nodes in place and call refresh().
- `expanded` (property only): `Array<string | number>`. The keys of the open nodes; it follows the user.
- `selected` (property only): `string | number | Array<string | number> | null`. The selected key (selection=single) or keys (multiple); it follows the user.
- `active` (property only): `string | number | undefined`. The key of the cursor row (the tree's aria-activedescendant); it follows the user.
- `selection`: `single` | `multiple` | `none`, default `single`, reflects. single: the cursor selects as it moves; multiple: Space and ⌘/Ctrl+click toggle, Shift extends; none: no selection, only the cursor and ray-activate.
- `label`: string. Accessible name.
- `render` (property only): `((node: TreeNode, row: { key: string | number; level: number; open: boolean }) => string | Node | null | undefined) | null`. The content of a row instead of label and description: text or a Node (return null for the default). Called for the rows in view, again when they come back into view.
- `actions` (property only): `((node: TreeNode) => TreeAction[]) | null`. The buttons of a row (new file, delete…), shown on hover and on the cursor row.
- `renamable`: boolean, reflects. F2 edits the cursor row's label in place (the name without its extension selected): Enter or leaving the field fires ray-rename, Escape gives up. rename(key) does it from code either way.
- `reorderable`: boolean, reflects. Rows drag (the selection when the row is in it): onto a parent, before or after a row, never under themselves; a closed parent held over opens. Drops fire ray-move.

Events:

- `ray-rename` (detail `{ key: string | number; node: TreeNode; value: string }`): A label was edited; detail: { key, node, value } (not when unchanged or empty). Apply it to the data and set items.
- `ray-move` (detail `{ keys: Array<string | number>; target: string | number; position: "inside" | "before" | "after" }`): Rows were dropped; detail: { keys, target, position }: inside the target, or before or after it. Apply it to the data and set items.
- `ray-select` (detail `{ key: string | number; node: TreeNode; keys: Array<string | number> }`): The user changed the selection; detail: { key, node, keys }.
- `ray-activate` (detail `{ key: string | number; node: TreeNode }`): Enter or a double click on a row; detail: { key, node }. Cancelable: the default opens or closes a parent.
- `ray-toggle` (detail `{ key: string | number; node: TreeNode; open: boolean }`): The user opened or closed a node; detail: { key, node, open }.
- `ray-load` (detail `{ key: string | number; node: TreeNode }`): A node with children: null was opened: answer with setChildren(key, children), now or later (the row shows it is busy until then).
- `ray-row-menu` (detail `{ key: string | number; node: TreeNode; x: number; y: number }`): A right click, Shift+F10 or the menu key on a row; detail: { key, node, x, y }, the point for menu.openAt({ x, y }).
- `ray-row-action` (detail `{ key: string | number; node: TreeNode; action: string }`): A row's button was pressed; detail: { key, node, action } (the action's id).

Parts (`::part()`):

- `rename`: The field of a label being edited.
- `tree`: The scroller (role tree): give the ray-tree a height for a long tree, so only the rows in view are rendered.
- `row`: Every row (treeitem); its height is --ray-tree-row-height (1.75rem), the indent per level --ray-tree-indent (1rem), a selected row --ray-tree-selected-background.
- `twisty`: The open/closed arrow.
- `icon`: The node's icon.
- `label`: The label.
- `description`: The description.
- `action`: A row's button.

Methods and properties:

- `rename(key: string | number): void`: Edits a node's label in its row (it reveals it first).
- `expand(key: string | number): void`: Opens a node (ray-load when its children are null).
- `collapse(key: string | number): void`: Closes a node.
- `toggle(key: string | number): void`: Opens or closes a node.
- `reveal(key: string | number): void`: Opens the parents of a node, puts the cursor on it and scrolls it into view.
- `setChildren(key: string | number, children: TreeNode[] | null): void`: The children of a node: the answer to ray-load, or new ones; null forgets them, so the next opening asks again.
- `refresh(): void`: Renders the rows again, after changing nodes in place.
- `node(key: string | number): TreeNode | undefined`: The node of a key, if the tree has seen it.
- `readonly visibleKeys: Array<string | number>`: The keys of the visible rows (under open parents), in order.

Types:

- `{ key: string | number; label?: string; description?: string; icon?: string | Node; children?: TreeNode[] | null; hasChildren?: boolean; disabled?: boolean; [field: string]: unknown }`: A node of ray-tree. children: an array, or null to ask for them with ray-load on opening (hasChildren: true does the same when children is left out). icon: a registered icon name, text or a Node. Other fields are the app's.
- `{ id: string; label: string; icon?: string }`: A button of a row, shown on hover and on the cursor row (ray-row-action).

Shared rules (loading, slots, forms, events, theme, React and Vue): https://elements.raylang.dev/llms.txt. This page describes ray-elements 0.48.0.

## Example

The markup of the site's live example (the `demo-*` classes are the site's, not ray-elements's).

```html
<ray-tree id="demo-tree" label="Files" renamable reorderable style="height: 16rem; max-width: 22rem; border: 1px solid var(--ray-border); border-radius: var(--ray-radius-md); padding: var(--ray-space-1)"></ray-tree>
<script type="module">
  const tree = document.getElementById("demo-tree");
  tree.items = [
    { key: "src", label: "src", icon: "folder", children: [
      { key: "src/main.ray", label: "main.ray", icon: "file", description: "entry" },
      { key: "src/ui", label: "ui", icon: "folder", children: [
        { key: "src/ui/app.ray", label: "app.ray", icon: "file" },
        { key: "src/ui/theme.ray", label: "theme.ray", icon: "file" },
      ] },
    ] },
    { key: "deps", label: "deps (loaded on opening)", icon: "folder", children: null },
    { key: "ray.toml", label: "ray.toml", icon: "file" },
  ];
  tree.expanded = ["src"];
  tree.actions = (node) => (node.children !== undefined ? [{ id: "new", label: "New file", icon: "plus" }] : []);
  // The tree changes no data: the page applies a rename (a move would be the same).
  tree.addEventListener("ray-rename", (e) => {
    e.detail.node.label = e.detail.value;
    tree.refresh();
  });
  tree.addEventListener("ray-load", (e) => {
    setTimeout(() => tree.setChildren(e.detail.key, Array.from({ length: 200 }, (_, i) => ({ key: `deps/${i}`, label: `package-${i}`, icon: "file" }))), 400);
  });
</script>
```
