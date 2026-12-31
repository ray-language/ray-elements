In a `std/ui` window opened as `full_content` (the page under a transparent title bar, macOS), with [the native bridge](RAYLANG.md#using-the-bridge), the header becomes the title bar: at least as tall, with room for the window buttons, and dragging it moves the window (buttons in it stay buttons). A `ray-app-bar` in the header takes the title bar's height (`--ray-app-bar-height`), so its title lines up with the window buttons. With `layout="alt"` (the sidebar the full height, as in Finder or Notes) a `ray-sidebar` in the navbar reaches the top of the window and keeps the title bar's strip inside its own panel, in its color and dragging the window; other navbar content starts below the title bar, and without a header so does the main content.

```ray
var o = ui.options(1100, 720);
o.kind = "full_content";
let h = ui.open_with("Builds", "ray://app/index.html", o)?;
```

The bridge also keeps the window's background and title bar in the theme's background, so switching to dark, resizing or reopening never flashes the other theme.
