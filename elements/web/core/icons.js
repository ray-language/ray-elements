// Icon registry: every icon a ray-elements component draws comes from here, so an
// app can switch the whole set (Lucide, Tabler, its own…) in one call:
//
//   import { setIcons } from "@raylang/elements";
//   setIcons({ close: '<svg viewBox="0 0 24 24">…</svg>', "chevron-down": … });
//
// setIcons() also adds new names, for <ray-icon name="…">. Icons are SVG
// markup (or an SVGElement) drawn with currentColor; components size them.
//
// The components ask for roles, not glyphs: "ui.close" (a dialog's close
// button), "ui.remove" (a chip's ×), "ui.clear" (a field's ×)… Each role
// draws its glyph (ALIASES) unless the app registers the role itself, so
// setIcons({ close: … }) still changes every × and setIcons({ "ui.remove": … })
// only the chips'.
//
// The roles that point along the text (ui.next, ui.previous, ui.disclosure…;
// MIRRORED) are drawn mirrored in a right-to-left context, the glyph or the
// app's own icon alike: the next page is to the left there.
//
// An icon may have a filled version, "<name>:filled", for a state: the active
// tab, a favorite, unread. <ray-icon name="star" filled> draws it, and the
// outline one when there is none. setIcons({ "star:filled": … }) adds one.
// The markup is inserted as HTML: register icons from your own code only,
// never from user input.

const svg = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** The default set (24×24, 2px stroke). */
const DEFAULTS = {
  "close": svg(`<path d="M6 6l12 12M18 6 6 18"/>`),
  "check": svg(`<path d="M5 12.5l4.5 4.5L19 7.5"/>`),
  "minus": svg(`<path d="M6 12h12"/>`),
  "plus": svg(`<path d="M12 5v14M5 12h14"/>`),
  "chevron-down": svg(`<path d="m6 9 6 6 6-6"/>`),
  "chevron-up": svg(`<path d="m6 15 6-6 6 6"/>`),
  "chevron-right": svg(`<path d="m9 6 6 6-6 6"/>`),
  "chevron-left": svg(`<path d="m15 6-6 6 6 6"/>`),
  "chevrons-left": svg(`<path d="m11 6-6 6 6 6M18 6l-6 6 6 6"/>`),
  "chevrons-right": svg(`<path d="m13 6 6 6-6 6M6 6l6 6-6 6"/>`),
  "search": svg(`<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>`),
  "arrow-up-right": svg(`<path d="M7 17 17 7M8 7h9v9"/>`),
  "arrow-down-right": svg(`<path d="M7 7l10 10M17 8v9H8"/>`),
  "sun": svg(`<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`),
  "moon": svg(`<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>`),
  "monitor": svg(`<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>`),
  "user": svg(`<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>`),
  "info": svg(`<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>`),
  "circle-check": svg(`<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>`),
  "alert-triangle": svg(`<path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>`),
  "circle-x": svg(`<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>`),
  "menu": svg(`<path d="M4 6h16M4 12h16M4 18h16"/>`),
  "more-horizontal": svg(`<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>`),
  // Common in command palettes, menus and nav links.
  "file": svg(`<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>`),
  "folder": svg(`<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>`),
  "pause": svg(`<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>`),
  "play": svg(`<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/>`),
  "terminal": svg(`<path d="m5 7 5 5-5 5M12 17h7"/>`),
  "calendar": svg(`<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>`),
  "image": svg(`<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>`),
  "download": svg(`<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>`),
  eye: svg(`<path d="M2.1 12.3a1 1 0 0 1 0-.6 10.8 10.8 0 0 1 19.8 0 1 1 0 0 1 0 .6 10.8 10.8 0 0 1-19.8 0"/><circle cx="12" cy="12" r="3"/>`),
  "eye-off": svg(`<path d="M10.7 5.1a10.7 10.7 0 0 1 11.2 6.6 1 1 0 0 1 0 .7 10.8 10.8 0 0 1-1.4 2.5"/><path d="M14.1 14.2a3 3 0 0 1-4.2-4.2"/><path d="M17.5 17.5a10.7 10.7 0 0 1-15.4-5.1 1 1 0 0 1 0-.7 10.8 10.8 0 0 1 4.4-5.2"/><path d="m2 2 20 20"/>`),
  bell: svg(`<path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/><path d="M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.6 18 8A6 6 0 0 0 6 8c0 4.6-1.4 6-2.7 7.3"/>`),
  copy: svg(`<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2"/>`),
  quote: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 7.5C10 6 9 5 7.5 5 4.9 5 3 7.4 3 10.8V19h7v-7H6.1c.1-2.2 1.3-3.6 2.4-3.9.9-.3 1.5-.9 1.5-1.6zM21 7.5C21 6 20 5 18.5 5 15.9 5 14 7.4 14 10.8V19h7v-7h-3.9c.1-2.2 1.3-3.6 2.4-3.9.9-.3 1.5-.9 1.5-1.6z"/></svg>`,
  pipette: svg(`<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>`),
  "star": svg(`<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" stroke-linejoin="round"/>`),
  "upload": svg(`<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>`),
  "share": svg(`<path d="M12 15V3M8 7l4-4 4 4"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/>`),
  "paperclip": svg(`<path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L14.5 7"/>`),
  "panel-left": svg(`<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>`),
  "settings": svg(`<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>`),
  "home": svg(`<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>`),
  "arrow-left": svg(`<path d="M19 12H5M11 6l-6 6 6 6"/>`),
  "message-circle": svg(`<path d="M20 11.5a8 8 0 0 1-11.6 7.2L4 20l1.3-4.2A8 8 0 1 1 20 11.5z"/>`),
  "camera": svg(`<path d="M14.5 4h-5L7.5 6.5H4a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8.5a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>`),
  "trash": svg(`<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>`),
};

// The filled versions: the outline's shapes filled (same silhouette: the
// stroke stays), or one even-odd path where a mark is cut out of a disc.
const solid = (body) =>
  `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const cut = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${d}"/></svg>`;

/** The filled versions of the default set (registered as "<name>:filled"). */
const FILLED = {
  "user": solid(`<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0z"/>`),
  "info": cut("M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z"),
  "circle-check": cut("M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4z"),
  "alert-triangle": cut("M10.3 3.2 1.6 18.1a2 2 0 0 0 1.7 3h17.4a2 2 0 0 0 1.7-3L13.7 3.2a2 2 0 0 0-3.4 0zM11 8.5h2v5.5h-2zM12 16a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z"),
  "circle-x": cut("M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM14.12 8.46 15.54 9.88 13.41 12 15.54 14.12 14.12 15.54 12 13.41 9.88 15.54 8.46 14.12 10.59 12 8.46 9.88 9.88 8.46 12 10.59z"),
  "folder": solid(`<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>`),
  bell: solid(`<path d="M10.3 21a1.9 1.9 0 0 0 3.4 0z"/><path d="M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.6 18 8A6 6 0 0 0 6 8c0 4.6-1.4 6-2.7 7.3"/>`),
  "star": solid(`<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>`),
  "settings": solid(`<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>`),
  "home": solid(`<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>`),
  "message-circle": solid(`<path d="M20 11.5a8 8 0 0 1-11.6 7.2L4 20l1.3-4.2A8 8 0 1 1 20 11.5z"/>`),
};

const FILLED_SUFFIX = ":filled";

/** Whether an icon (or the glyph of an unregistered role) has a filled version. */
export function hasFilled(name) {
  const glyph = ALIASES[name];
  return registry.has(name + FILLED_SUFFIX) || Boolean(glyph && !registry.has(name) && registry.has(glyph + FILLED_SUFFIX));
}

/** The roles the components draw, and the glyph each one uses by default. */
const ALIASES = {
  "ui.close": "close",
  "ui.clear": "close",
  "ui.remove": "close",
  "ui.add": "plus",
  "ui.expand": "chevron-down",
  "ui.disclosure": "chevron-right",
  "ui.previous": "chevron-left",
  "ui.next": "chevron-right",
  "ui.first": "chevrons-left",
  "ui.last": "chevrons-right",
  "ui.separator": "chevron-right",
  "ui.increment": "chevron-up",
  "ui.decrement": "chevron-down",
  "ui.sort": "chevron-up",
  "ui.checked": "check",
  "ui.indeterminate": "minus",
  "ui.copy": "copy",
  "ui.copied": "check",
  "ui.show-password": "eye",
  "ui.hide-password": "eye-off",
  "ui.play": "play",
  "ui.pause": "pause",
  "ui.search": "search",
  "ui.calendar": "calendar",
  "ui.eyedropper": "pipette",
  "ui.upload": "upload",
  "ui.share": "share",
  "ui.photo": "camera",
  "ui.more": "more-horizontal",
  "ui.delete": "trash",
  "ui.confirm": "check",
  "ui.avatar": "user",
  "ui.theme-light": "sun",
  "ui.theme-dark": "moon",
  "ui.theme-system": "monitor",
  "ui.trend-up": "arrow-up-right",
  "ui.trend-down": "arrow-down-right",
  "ui.trend-flat": "minus",
};

/** The roles that point along the text: mirrored in a right-to-left context. */
const MIRRORED = new Set(["ui.disclosure", "ui.previous", "ui.next", "ui.first", "ui.last", "ui.separator"]);

/** Whether an icon is drawn mirrored right to left (a role that points along the text). */
export function mirrorsInRtl(name) {
  return MIRRORED.has(name);
}

const registry = new Map([...Object.entries(DEFAULTS), ...Object.entries(FILLED).map(([name, markup]) => [name + FILLED_SUFFIX, markup])]);
const listeners = new Set();
const warned = new Set();

/**
 * Replaces or adds icons. Values are SVG markup or an SVGElement; a name
 * ending in ":filled" is the filled version of an icon.
 * @param {Record<string, string | SVGElement>} icons
 */
export function setIcons(icons) {
  for (const [name, value] of Object.entries(icons)) {
    const markup = typeof value === "string" ? value.trim() : value?.outerHTML;
    if (typeof markup !== "string" || !/^<svg[\s>]/i.test(markup)) {
      throw new TypeError(`setIcons: "${name}" is not SVG markup or an SVGElement`);
    }
    registry.set(name, markup);
  }
  for (const cb of listeners) cb();
}

/**
 * The SVG markup of an icon or a role ("" and one warning when it is not
 * registered). With `filled`, its filled version, or the outline one when it
 * has none.
 */
export function getIcon(name, { filled = false } = {}) {
  // A role the app has not registered draws its glyph.
  const glyph = ALIASES[name];
  if (filled) {
    const solidMarkup = registry.get(name + FILLED_SUFFIX) ?? (glyph && !registry.has(name) ? registry.get(glyph + FILLED_SUFFIX) : undefined);
    if (solidMarkup !== undefined) return solidMarkup;
  }
  const markup = registry.get(name) ?? (glyph ? registry.get(glyph) : undefined);
  if (markup !== undefined) return markup;
  if (!warned.has(name)) {
    warned.add(name);
    console.warn(`ray-elements: no icon named "${name}" (setIcons to add it)`);
  }
  return "";
}

/** The roles the components draw ("ui.close"…) and the glyph each one uses unless registered. */
export function iconAliases() {
  return { ...ALIASES };
}

/** The registered icon names; with `filled`, those that have a filled version. */
export function iconNames({ filled = false } = {}) {
  const names = [...registry.keys()];
  if (filled) return names.filter((n) => n.endsWith(FILLED_SUFFIX)).map((n) => n.slice(0, -FILLED_SUFFIX.length));
  return names.filter((n) => !n.endsWith(FILLED_SUFFIX));
}

/** @internal Called by the core runtime to repaint components after setIcons. */
export function onIconsChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
