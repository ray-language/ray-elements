// page: docs/components/all.html
//
// System-wide features: the icon registry, theming (definePrimary, component
// defaults) and the variants.

const T = window.__rayTest;
const core = await import("../../src/core/core.js");
await Promise.all(["ray-icon", "ray-dialog", "ray-select", "ray-checkbox", "ray-button", "ray-search", "ray-attachment"].map((t) => customElements.whenDefined(t)));

async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}
const inner = (host, sel) => host.shadowRoot.querySelector(sel);

// --- icons --------------------------------------------------------------------

T.test("icons: default set, ray-icon, accessibility", async (T) => {
  for (const name of ["close", "check", "minus", "chevron-down", "search", "sun", "moon", "monitor", "user", "info"]) {
    T.ok(core.getIcon(name).startsWith("<svg"), `default icon ${name}`);
  }
  const box = await mount(`<ray-icon name="info" label="Information"></ray-icon><ray-icon name="search"></ray-icon>`);
  const [named, deco] = box.children;
  T.ok(inner(named, ".icon svg"), "drawn from the registry");
  T.eq(named.internals.role, "img");
  T.eq(named.internals.ariaLabel, "Information");
  T.eq(deco.internals.ariaHidden, "true", "decorative without a label");
  named.name = "check";
  await T.settle();
  T.eq(inner(named, ".icon path").getAttribute("d"), "M5 12.5l4.5 4.5L19 7.5", "name change repaints");
  box.remove();
});

T.test("icons: ray-icon follows --ray-icon-size; size= wins; an ancestor's --_size does not reach it", async (T) => {
  const box = await mount(`<div style="--ray-icon-size: 48px; --_size: 7px; font-size: 10px"><ray-icon name="check"></ray-icon><ray-icon name="check" size="20px"></ray-icon></div><div style="font-size: 10px"><ray-icon name="check"></ray-icon></div>`);
  const [a, b] = box.firstElementChild.children;
  const c = box.lastElementChild.firstElementChild;
  const w = (el) => el.shadowRoot.querySelector("svg").getBoundingClientRect().width;
  T.eq(w(a), 48, "--ray-icon-size");
  T.eq(w(b), 20, "size= wins");
  T.eq(w(c), 10, "else 1em");
  box.remove();
});

T.test("icons: setIcons repaints live components and adds names", async (T) => {
  const saved = { close: core.getIcon("close"), "chevron-down": core.getIcon("chevron-down"), check: core.getIcon("check") };
  const box = await mount(`<ray-dialog label="X"></ray-dialog><ray-select><option>a</option></ray-select><ray-checkbox checked label="c"></ray-checkbox><ray-icon name="brand-logo"></ray-icon>`);
  const [dialog, select, checkbox, logo] = box.children;
  const mark = (id) => `<svg data-test="${id}" viewBox="0 0 24 24" fill="currentColor"><rect width="24" height="24"/></svg>`;
  core.setIcons({ "close": mark("close"), "chevron-down": mark("chevron"), "check": mark("check"), "brand-logo": mark("logo") });
  T.ok(inner(dialog, '.close [data-test="close"]'), "dialog close icon replaced");
  T.ok(inner(select, '.chevron [data-test="chevron"]'), "select chevron replaced");
  T.ok(inner(checkbox, '.check [data-test="check"]'), "checkbox check replaced");
  T.ok(inner(logo, '[data-test="logo"]'), "a new name, available to ray-icon");
  T.ok(core.iconNames().includes("brand-logo"));
  const fill = getComputedStyle(inner(checkbox, '.check svg')).fill;
  T.ok(fill !== "none", `a filled icon keeps its fill (${fill})`);
  core.setIcons(saved);
  T.ok(!inner(dialog, '[data-test]'), "restored");
  box.remove();
});

T.test("icons: filled versions, ray-icon filled, the outline as fallback", async (T) => {
  const filledNames = core.iconNames({ filled: true });
  for (const name of ["star", "bell", "home", "user", "circle-check", "info"]) T.ok(filledNames.includes(name), `${name} has a filled version`);
  T.ok(!core.iconNames().some((n) => n.includes(":")), "iconNames() lists the base names");
  T.ok(core.getIcon("star", { filled: true }) !== core.getIcon("star"), "a different drawing");
  T.eq(core.getIcon("search", { filled: true }), core.getIcon("search"), "none: the outline one");
  const box = await mount(`<ray-icon name="star"></ray-icon><ray-icon name="search" filled></ray-icon>`);
  const [star, search] = box.children;
  const fill = (el) => inner(el, ".icon svg").getAttribute("fill");
  T.eq(fill(star), "none", "outline at rest");
  star.filled = true;
  await T.settle();
  T.eq(fill(star), "currentColor", "filled repaints");
  T.ok(star.hasAttribute("filled"), "reflected");
  T.eq(fill(search), "none", "no filled version: the outline");
  core.setIcons({ "search:filled": `<svg data-test="solid-search" viewBox="0 0 24 24"><rect width="24" height="24"/></svg>` });
  T.ok(inner(search, '[data-test="solid-search"]'), "setIcons adds a filled version, live");
  T.ok(core.iconNames({ filled: true }).includes("search"));
  star.filled = false;
  await T.settle();
  T.eq(fill(star), "none", "back to the outline");
  box.remove();
});

T.test("icons: roles draw their glyph; a registered role wins, only for it", async (T) => {
  await Promise.all(["ray-search", "ray-attachment"].map((t) => customElements.whenDefined(t)));
  const aliases = core.iconAliases();
  T.eq(aliases["ui.close"], "close");
  T.eq(aliases["ui.remove"], "close");
  T.eq(core.getIcon("ui.close"), core.getIcon("close"), "a role draws its glyph");
  T.ok(!core.iconNames().includes("ui.close"), "roles are not glyph names");
  const box = await mount(`<ray-dialog label="X"></ray-dialog><ray-search value="q"></ray-search><ray-attachment name="a.txt" removable></ray-attachment>`);
  const [dialog, search, attachment] = box.children;
  const drawn = (el, sel) => inner(el, `${sel} svg`)?.getAttribute("data-test") ?? "default";
  const saved = core.getIcon("close");
  const mark = (id) => `<svg data-test="${id}" viewBox="0 0 24 24"><rect width="24" height="24"/></svg>`;
  core.setIcons({ "ui.remove": mark("remove") });
  T.eq(drawn(attachment, ".remove"), "remove", "the role registered: the attachment's ×");
  T.eq(drawn(dialog, ".close"), "default", "the dialog's × keeps the glyph");
  T.eq(drawn(search, ".clear"), "default", "and the field's");
  core.setIcons({ close: mark("glyph") });
  T.eq(drawn(dialog, ".close"), "glyph", "a glyph registered: every role that uses it");
  T.eq(drawn(search, ".clear"), "glyph");
  T.eq(drawn(attachment, ".remove"), "remove", "except a role registered itself");
  core.setIcons({ close: saved, "ui.remove": saved });
  T.ok(core.getIcon("ui.close", { filled: true }).startsWith("<svg"), "filled on a role: its glyph's version or outline");
  box.remove();
});

T.test("icons: right to left, the roles that point along the text mirror", async (T) => {
  await Promise.all(["ray-pagination", "ray-carousel", "ray-nav-link"].map((t) => customElements.whenDefined(t)));
  const box = await mount(`
    <div dir="rtl">
      <ray-icon name="ui.next"></ray-icon><ray-icon name="arrow-left" mirror></ray-icon><ray-icon name="arrow-left"></ray-icon>
      <ray-pagination total="5" value="2"></ray-pagination>
      <ray-carousel><div>1</div><div>2</div></ray-carousel>
      <ray-nav-link label="Parent" opened><ray-nav-link label="Child" href="#"></ray-nav-link></ray-nav-link>
    </div>
    <div dir="ltr"><ray-icon name="ui.next"></ray-icon><ray-icon name="arrow-left" mirror></ray-icon></div>`);
  await T.settle();
  const [rtl, ltr] = box.children;
  const MIRRORED = "matrix(-1, 0, 0, 1, 0, 0)";
  const transform = (el) => (el ? getComputedStyle(el).transform : "missing");
  const [role, asked, plain] = rtl.querySelectorAll("ray-icon");
  T.eq(transform(inner(role, ".icon svg")), MIRRORED, "a role with a direction");
  T.eq(transform(inner(asked, ".icon svg")), MIRRORED, "ray-icon mirror");
  T.eq(transform(inner(plain, ".icon svg")), "none", "a plain glyph keeps its drawing");
  for (const icon of ltr.querySelectorAll("ray-icon")) T.eq(transform(inner(icon, ".icon svg")), "none", `left to right: ${icon.name}`);
  role.name = "star";
  await T.settle();
  T.eq(transform(inner(role, ".icon svg")), "none", "renamed to a glyph without a direction");
  const pagination = rtl.querySelector("ray-pagination");
  T.eq(transform(pagination.shadowRoot.querySelector('[data-ray-icon="ui.next"] svg')), MIRRORED, "pagination's next arrow");
  const carousel = rtl.querySelector("ray-carousel");
  T.eq(transform(carousel.shadowRoot.querySelector('[data-ray-icon="ui.next"] svg')), MIRRORED, "the carousel's next arrow");
  const chevron = inner(rtl.querySelector("ray-nav-link"), ".chevron");
  const [a, b] = new DOMMatrix(transform(chevron)).toFloat32Array();
  T.ok(Math.abs(a) < 1e-6 && b < 0, `an open nav-link turns its mirrored chevron the other way (${transform(chevron)})`);
  T.eq(transform(chevron.querySelector("svg")), MIRRORED, "its chevron is mirrored");
  box.remove();
});

T.test("icons: invalid input and unknown names", (T) => {
  let threw = false;
  try { core.setIcons({ bad: "<div>not svg</div>" }); } catch (e) { threw = e instanceof TypeError; }
  T.eq(threw, true, "non-SVG markup is rejected");
  T.eq(core.getIcon("does-not-exist"), "", "unknown name: empty");
});

// --- variants -----------------------------------------------------------------

T.test("variants: gradient from tokens and from the gradient attribute", async (T) => {
  await Promise.all(["ray-badge", "ray-alert", "ray-card", "ray-radio-group"].map((t) => customElements.whenDefined(t)));
  const box = await mount(`<ray-button variant="gradient">A</ray-button><ray-button variant="gradient" gradient="teal #123456 90">B</ray-button><ray-badge variant="gradient">C</ray-badge>`);
  const [a, b, c] = box.children;
  const bg = (el) => getComputedStyle(inner(el, "[data-variant]")).backgroundImage;
  T.ok(bg(a).startsWith("linear-gradient"), `tokens gradient (${bg(a)})`);
  T.ok(bg(b).includes("90deg") && bg(b).includes("rgb(18, 52, 86)"), `attribute gradient (${bg(b)})`);
  T.ok(bg(c).startsWith("linear-gradient"), "badge too");
  T.eq(getComputedStyle(inner(a, "[data-variant]")).color, "rgb(255, 255, 255)", "white text");
  box.remove();
});

T.test("variants: checkbox and radio outline, card variants", async (T) => {
  const box = await mount(`<ray-checkbox variant="outline" checked></ray-checkbox>
    <ray-radio-group variant="outline" value="a"><ray-radio value="a">A</ray-radio><ray-radio value="b" variant="filled">B</ray-radio></ray-radio-group>
    <ray-card variant="filled">x</ray-card><ray-card variant="outline">y</ray-card>`);
  const cb = box.querySelector("ray-checkbox");
  const bgOf = (el) => getComputedStyle(el).backgroundColor;
  T.eq(bgOf(inner(cb, ".indicator")), T.computed("background: var(--ray-background)"), "outline checkbox: background fill");
  const [ra, rb] = box.querySelectorAll("ray-radio");
  T.eq(ra.hasAttribute("data-outline"), true, "group variant reaches the radios");
  T.eq(rb.hasAttribute("data-outline"), false, "a radio's own variant wins");
  const [filled, outline] = box.querySelectorAll("ray-card");
  T.eq(bgOf(inner(filled, ".card")), T.computed("background: var(--ray-subtle)"), "filled card");
  T.eq(bgOf(inner(outline, ".card")), "rgba(0, 0, 0, 0)", "outline card: no fill");
  T.eq(getComputedStyle(inner(outline, ".card")).borderTopColor, T.computed("color: var(--ray-border)", "color"), "outline card: border");
  box.remove();
});

T.test("alert: role, icon by color, closable", async (T) => {
  const box = await mount(`<ray-alert label="Saved" color="green" closable>Done.</ray-alert><ray-alert color="red" icon="none">x</ray-alert>`);
  const [ok, plain] = box.children;
  T.eq(ok.internals.role, "alert");
  T.eq(ok.internals.ariaLabel, "Saved");
  T.eq(inner(ok, ".default-icon").getAttribute("data-ray-icon"), "circle-check", "icon follows the color");
  T.eq(inner(plain, ".icon").hidden, true, "icon=none");
  const veto = (e) => e.preventDefault();
  ok.addEventListener("ray-close", veto);
  inner(ok, ".close").click();
  T.eq(ok.hidden, false, "canceled ray-close keeps it");
  ok.removeEventListener("ray-close", veto);
  inner(ok, ".close").click();
  T.eq(ok.hidden, true, "closed");
  T.eq(inner(ok, ".close").getAttribute("aria-label"), "Dismiss");
  box.remove();
});

// --- theming: definePrimary ---------------------------------------------------

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

T.test("parseColor: hex, rgb(), names, and the color(srgb) of a computed color-mix()", async (T) => {
  const { parseColor, toHex } = await import("../../src/core/color.js");
  const hex = (c) => { const rgb = parseColor(c); return rgb ? toHex(rgb) : null; };
  T.eq(hex("#2e7d32"), "#2e7d32");
  T.eq(hex("rgb(46, 125, 50)"), "#2e7d32");
  T.eq(hex("rebeccapurple"), "#663399");
  T.eq(hex("color(srgb 0.18 0.49 0.196)"), "#2e7d32", "color(srgb r g b)");
  T.eq(hex("color(srgb 1 0 0 / 0.5)"), "#ff0000", "with alpha");
  const probe = document.createElement("span");
  probe.style.color = "color-mix(in srgb, #000000 50%, #ffffff)";
  document.body.append(probe);
  T.eq(hex(getComputedStyle(probe).color), "#808080", "a computed color-mix()");
  probe.remove();
  T.eq(parseColor("not a color"), null);
  T.eq(parseColor(""), null);
});

T.test("parseColor: modern colors (oklch, lab, display-p3, color-mix, light-dark, alpha)", async (T) => {
  const { parseColor, toHex } = await import("../../src/core/color.js");
  // Within a step of rounding per channel: each browser converts on its own.
  const near = (c, want, label, el) => {
    const rgb = parseColor(c, el);
    const n = parseInt(want.slice(1), 16);
    const ok = rgb && [(n >> 16) & 255, (n >> 8) & 255, n & 255].every((x, i) => Math.abs(Math.round([rgb.r, rgb.g, rgb.b][i] * 255) - x) <= 2);
    T.ok(ok, `${label}: ${c} -> ${rgb ? toHex(rgb) : null}, want ${want}`);
  };
  near("oklch(62.8% 0.2577 29.23)", "#ff0000", "oklch");
  near("oklab(0.628 0.2249 0.1258)", "#ff0000", "oklab");
  near("lab(54.29% 80.8 69.89)", "#ff0000", "lab (D50)");
  near("lch(54.29% 106.84 40.85)", "#ff0000", "lch (D50)");
  near("color(display-p3 0.9175 0.2003 0.1386)", "#ff0000", "display-p3");
  near("color-mix(in oklch, white 100%, black)", "#ffffff", "color-mix in oklch");
  near("hwb(120 0% 50%)", "#008000", "hwb");
  const p3 = parseColor("color(display-p3 0 1 0)");
  T.ok(p3 && p3.g === 1 && p3.r <= 0.01, "out of sRGB: clipped");
  T.eq(parseColor("#2e7d32").a, 1, "opaque");
  const half = parseColor("#2e7d3280");
  T.ok(Math.abs(half.a - 0.5) < 0.01 && toHex(half) === "#2e7d32", `alpha kept, channels exact: ${toHex(half)} ${half.a}`);
  T.eq(parseColor("transparent").a, 0, "transparent");
  const box = document.createElement("div");
  box.style.cssText = "color: #c62828; color-scheme: dark; --brand: oklch(62.8% 0.2577 29.23)";
  document.body.append(box);
  near("currentcolor", "#c62828", "currentcolor, against the element", box);
  near("light-dark(#ffffff, #000000)", "#000000", "light-dark, the element's scheme", box);
  near("var(--brand)", "#ff0000", "var()", box);
  box.style.colorScheme = "light";
  near("light-dark(#ffffff, #000000)", "#ffffff", "light-dark, light", box);
  box.remove();
  T.eq(parseColor("oklch(nonsense)"), null, "invalid");
});

T.test("definePrimary: shades, primary and text color on the document", async (T) => {
  const r = core.definePrimary("#7c3aed", { persist: false });
  T.eq(r.shades.length, 10);
  T.ok(r.shades.every((s) => /^#[0-9a-f]{6}$/.test(s)), "hex shades");
  T.ok(r.shades.includes("#7c3aed"), "the base color is one of them");
  T.eq(document.documentElement.dataset.primary, "custom");
  T.eq(r.contrast, "white");
  T.eq(r.aa, true, `AA (${r.ratio.toFixed(2)}:1)`);
  T.eq(r.filled, "#7c3aed", "AA with white text: fills with the color itself");
  T.eq(T.computed("background: var(--ray-primary)"), hexToRgb("#7c3aed"), "primary = the picked color");
  T.eq(T.computed("color: var(--ray-primary-foreground)", "color"), "rgb(255, 255, 255)");
  T.eq(T.computed("background: var(--ray-primary)", "background-color", 'data-theme="dark"'), hexToRgb("#7c3aed"), "dark scheme too");
  // Lightness decreases from shade 0 to 9.
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };
  T.ok(r.shades.every((s, i) => i === 0 || lum(s) <= lum(r.shades[i - 1]) + 1), "monotonic lightness");
  // White fails on this orange (3.6:1) and it is not bright: the closest darker shade that reaches AA.
  const { contrastRatio } = await import("../../src/core/color.js");
  const o = core.definePrimary("#e8590c", { persist: false });
  const i = o.shades.indexOf(o.filled);
  T.ok(i > o.shades.indexOf("#e8590c"), "a darker shade");
  T.ok(contrastRatio(o.filled, "#ffffff") >= 4.5, `AA with white (${o.ratio.toFixed(2)}:1)`);
  T.ok(contrastRatio(o.shades[i - 1], "#ffffff") < 4.5, "the closest one that passes");
  core.setPrimary(null, { persist: false });
  T.eq(T.computed("background: var(--ray-primary)"), "rgb(25, 113, 194)", "back to blue");
});

T.test("definePrimary: an oklch() or display-p3 brand color", async (T) => {
  const r = core.definePrimary("oklch(52% 0.13 145)", { persist: false });
  T.eq(r.shades.length, 10, "ten shades");
  T.ok(r.shades.every((h) => /^#[0-9a-f]{6}$/.test(h)), "in sRGB hex");
  T.eq(core.getPrimary(), "custom");
  T.ok(core.definePrimary("color(display-p3 0.2 0.5 0.9)", { persist: false }).shades.length === 10, "display-p3");
  core.setPrimary(null, { persist: false });
});

T.test("definePrimary: persisted worked out, restored on load without color math", async (T) => {
  const root = document.documentElement;
  const keys = ["ray-elements:primary", "ray-elements:primary-color"];
  const saved = keys.map((k) => localStorage.getItem(k));
  try {
    const r = core.definePrimary("oklch(52% 0.13 145)");
    const stored = JSON.parse(localStorage.getItem("ray-elements:primary-color"));
    T.eq(stored.hex, core.getCustomPrimary(), "the hex is stored");
    T.eq([...Array(10).keys()].map((i) => stored.vars[i]).join(), r.shades.join(), "the shades are stored");
    T.eq(stored.vars.filled, r.filled, "the filled shade is stored");
    const shade = root.style.getPropertyValue("--ray-custom-src-5");
    // A fresh copy of core.js runs the restore, as on a reload.
    core.setPrimary(null, { persist: false });
    for (let i = 0; i < 10; i++) root.style.removeProperty(`--ray-custom-src-${i}`);
    const fresh = await import(`../../src/core/core.js?restore=${Date.now()}`);
    T.eq(root.getAttribute("data-primary"), "custom", "restored as custom");
    T.eq(root.style.getPropertyValue("--ray-custom-src-5"), shade, "with its shades");
    T.eq(fresh.getCustomPrimary(), stored.hex, "getCustomPrimary after a reload");
    // An entry stored by an older version (the color as given) is skipped.
    core.setPrimary(null, { persist: false });
    localStorage.setItem("ray-elements:primary-color", "#7c3aed");
    await import(`../../src/core/core.js?legacy=${Date.now()}`);
    T.eq(root.getAttribute("data-primary"), null, "an old entry leaves the default");
  } finally {
    keys.forEach((k, i) => (saved[i] === null ? localStorage.removeItem(k) : localStorage.setItem(k, saved[i])));
    core.setPrimary(null, { persist: false });
  }
});

T.test("definePrimary: light colors get black text; subtrees; invalid input", async (T) => {
  const y = core.definePrimary("#facc15", { persist: false });
  T.eq(core.getCustomPrimary(), "#facc15", "getCustomPrimary: the color given");
  T.eq(y.contrast, "black", "black text on yellow");
  T.eq(y.filled, "#facc15", "a bright color fills with itself");
  T.eq(T.computed("background: var(--ray-primary)"), hexToRgb("#facc15"));
  T.eq(T.computed("color: var(--ray-primary-foreground)", "color"), "rgb(0, 0, 0)");
  core.setPrimary(null, { persist: false });
  // Buttons rendered after the color is set: in a hidden window a running
  // background transition would not advance past its first frame.
  const box = await mount(`<div id="brand-zone"></div>`);
  const zone = box.querySelector("#brand-zone");
  const z = core.definePrimary("rgb(225, 29, 72)", { el: zone });
  zone.innerHTML = `<ray-button>In</ray-button>`;
  box.insertAdjacentHTML("beforeend", `<ray-button>Out</ray-button>`);
  await T.settle();
  const [inBtn, outBtn] = box.querySelectorAll("ray-button");
  T.eq(getComputedStyle(inner(inBtn, '[part="button"]')).backgroundColor, hexToRgb(z.filled), "inside the subtree");
  T.eq(getComputedStyle(inner(outBtn, '[part="button"]')).backgroundColor, "rgb(25, 113, 194)", "outside unchanged");
  T.eq(document.documentElement.dataset.primary, undefined, "the document is untouched");
  let threw = false;
  try { core.definePrimary("not-a-color"); } catch (e) { threw = e instanceof TypeError; }
  T.eq(threw, true, "invalid color");
  const warned = [];
  const orig = console.warn;
  console.warn = (m) => warned.push(String(m));
  try { core.definePrimary("#999999", { el: zone }); } finally { console.warn = orig; }
  T.ok(warned.some((m) => m.includes("below WCAG AA")) || core.definePrimary("#999999", { el: zone }).aa, "warns below AA");
  box.remove();
});

// --- charts: palette and chartTheme ---------------------------------------------

T.test("chartTheme: resolved colors per theme, withAlpha, change events", async (T) => {
  const charts = await import("../../src/core/charts.js");
  core.setTheme("light", { persist: false });
  const light = charts.chartTheme();
  T.eq(light.series.length, charts.CHART_SERIES);
  T.ok(light.series.every((c) => /^#[0-9a-f]{6}$/.test(c)), "concrete hex colors (color-mix resolved)");
  T.eq(new Set(light.series).size, light.series.length, "all different");
  T.eq(light.scheme, "light");
  T.eq(light.background, "#ffffff");
  T.ok(light.font.size > 0 && light.font.family.length > 0, "font");
  const box = await mount(`<div data-theme="dark"><span>x</span></div>`);
  const dark = charts.chartTheme(box.firstElementChild);
  T.eq(dark.scheme, "dark", "a dark subtree");
  T.ok(dark.series[0] !== light.series[0], "dark series differ");
  T.eq(charts.withAlpha("#1c7ed6", 0.2), "rgba(28, 126, 214, 0.2)");
  T.eq(charts.withAlpha("oklch(62.8% 0.2577 29.23)", 0.5), "rgba(255, 0, 0, 0.5)", "oklch");
  T.eq(charts.withAlpha("rgb(28 126 214 / 40%)", 0.2), "rgba(28, 126, 214, 0.2)", "the alpha is replaced");
  T.ok(/^rgba\(\d+, \d+, \d+, 0.3\)$/.test(charts.withAlpha("color(display-p3 0.2 0.5 0.9)", 0.3)), "display-p3");
  let threw = null;
  try { charts.withAlpha("not a color", 0.2); } catch (e) { threw = e; }
  T.ok(threw instanceof TypeError, "not a color: a TypeError, not a wrong color");
  // A token overridden with a modern color reaches the library as hex.
  box.firstElementChild.style.setProperty("--ray-chart-1", "oklch(62.8% 0.2577 29.23)");
  box.firstElementChild.style.setProperty("--ray-chart-2", "color-mix(in oklch, #ff0000 50%, transparent)");
  const custom = charts.chartTheme(box.firstElementChild);
  T.eq(custom.series[0], "#ff0000", "an oklch() token as #rrggbb");
  T.ok(/^rgba\(\d+, \d+, \d+, 0.5\)$/.test(custom.series[1]), `a translucent one as rgba(): ${custom.series[1]}`);
  box.firstElementChild.style.removeProperty("--ray-chart-1");
  box.firstElementChild.style.removeProperty("--ray-chart-2");
  let got = null;
  const stop = charts.onChartThemeChange((t) => { got = t; });
  core.setTheme("dark", { persist: false });
  await T.settle();
  T.eq(got?.scheme, "dark", "redraw callback with the new theme");
  T.eq(got.series[0], dark.series[0]);
  stop();
  core.setTheme("system", { persist: false });
  box.remove();
});

// --- form values --------------------------------------------------------------

T.test("text form controls: value is \"\" before any input, created by code or in markup", async (T) => {
  const tags = ["ray-input", "ray-search", "ray-password-input", "ray-path-input", "ray-mode-input", "ray-textarea", "ray-select", "ray-date-picker", "ray-color-input", "ray-color-picker", "ray-radio-group", "ray-segmented-control"];
  await Promise.all(tags.map((t) => customElements.whenDefined(t)));
  for (const t of tags) {
    T.eq(document.createElement(t).value, "", `${t}: loose`);
    const el = document.createElement(t);
    document.body.append(el);
    await el.updateComplete;
    T.eq(el.value, "", `${t}: in the document`);
    el.remove();
  }
  // The unset value still means "unset": the markup's choice is taken.
  const box = await mount(`<form>
    <ray-radio-group name="r"><ray-radio value="a"></ray-radio><ray-radio value="b" checked></ray-radio></ray-radio-group>
    <ray-segmented-control name="s"><option value="x">X</option><option value="y">Y</option></ray-segmented-control>
    <ray-select name="l"><option value="p">P</option><option value="q" selected>Q</option></ray-select>
    <ray-textarea name="t">Text</ray-textarea>
  </form>`);
  await T.settle();
  const f = new FormData(box.querySelector("form"));
  T.eq([f.get("r"), f.get("s"), f.get("l"), f.get("t")].join(), "b,x,q,Text", "checked radio, first segment, selected option, text content");
  const empty = await mount(`<form><ray-radio-group name="r"><ray-radio value="a"></ray-radio></ray-radio-group></form>`);
  T.eq(new FormData(empty.querySelector("form")).has("r"), false, "a radio group with none checked submits nothing");
  box.remove();
  empty.remove();
});

T.test("touch targets: on a touch screen small controls take taps in 44px around them, without growing", async (T) => {
  await Promise.all(["ray-button", "ray-icon-button", "ray-checkbox", "ray-switch", "ray-radio"].map((t) => customElements.whenDefined(t)));
  // The page has a mouse: apply the components' (pointer: coarse) rules by hand.
  const coarse = (el) => {
    const rules = el.shadowRoot.adoptedStyleSheets.flatMap((s) => [...s.cssRules]).filter((r) => r instanceof CSSMediaRule && r.conditionText.includes("pointer: coarse"));
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(rules.flatMap((r) => [...r.cssRules].map((c) => c.cssText)).join("\n"));
    el.shadowRoot.adoptedStyleSheets = [...el.shadowRoot.adoptedStyleSheets, sheet];
  };
  const cases = [
    ["ray-button", `<ray-button size="xs">Go</ray-button>`, ".button"],
    ["ray-icon-button", `<ray-icon-button size="xs" label="Close"><ray-icon name="x"></ray-icon></ray-icon-button>`, ".button"],
    ["ray-checkbox", `<ray-checkbox></ray-checkbox>`, ".inner"],
    ["ray-switch", `<ray-switch></ray-switch>`, ".inner"],
    ["ray-radio", `<ray-radio value="a"></ray-radio>`, ".indicator"],
  ];
  for (const [tag, html, part] of cases) {
    const box = await mount(`<div style="display: inline-block; padding: 40px">${html}</div>`);
    const el = box.querySelector(tag);
    await el.updateComplete;
    el.scrollIntoView({ block: "center", inline: "center" });
    const r = inner(el, part).getBoundingClientRect();
    // Just inside the area: (44 - size) / 2 around it, less a pixel.
    const reach = (size) => Math.max(2, (44 - size) / 2 - 1);
    const above = [r.left + r.width / 2, r.top - reach(r.height)];
    const before = [r.left - reach(r.width), r.top + r.height / 2];
    T.ok(r.height < 44, `${tag}: smaller than the target (${r.height}px)`);
    T.ok(document.elementFromPoint(...above) !== el, `${tag}: with a mouse, a tap just above misses it`);
    coarse(el);
    T.eq(document.elementFromPoint(...above), el, `${tag}: on a touch screen, just above`);
    // Wider than the target (a labeled button): no wider area.
    T.eq(document.elementFromPoint(...before) === el, r.width < 44, `${tag}: on a touch screen, just before (width ${r.width}px)`);
    const after = inner(el, part).getBoundingClientRect();
    T.eq([after.width, after.height].join(), [r.width, r.height].join(), `${tag}: same size`);
    box.remove();
  }
});
