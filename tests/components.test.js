// page: docs/components/all.html
//
// Behavior of the phase-1 components in the real webview: form association
// (FormData, validity, reset, fieldset), events, keyboard and ARIA.

const T = window.__rayTest;
const tags = ["ray-button", "ray-icon-button", "ray-input", "ray-number-input", "ray-search", "ray-textarea", "ray-select", "ray-checkbox", "ray-switch", "ray-radio-group", "ray-radio", "ray-radio-card", "ray-badge", "ray-avatar", "ray-card", "ray-kbd", "ray-separator", "ray-spinner"];
await Promise.all(tags.map((t) => customElements.whenDefined(t)));
const { COLORS, VARIANT_TOKENS } = await import("../../src/core/styles.js");
const { initials } = await import("../../src/components/avatar/avatar.js");

/** Mounts markup in a fresh container; returns the container. */
async function mount(html) {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  await T.settle();
  return box;
}

const inner = (el, sel) => el.shadowRoot.querySelector(sel);
const typeInto = (el, value) => {
  const c = el.control;
  c.value = value;
  c.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
};

T.test("styles.js colors match tokens.json", async (T) => {
  const tokens = await (await fetch("../../dist/tokens.json")).json();
  T.eq(COLORS.join(","), tokens.colors.join(","), "COLORS");
  T.eq(VARIANT_TOKENS.join(","), tokens.variants.join(","), "VARIANT_TOKENS");
});

T.test("button: the label box is taller than the font, so descenders are not cut; the height stays (finding #632)", async (T) => {
  const box = await mount(`<ray-button size="xs">Try Again</ray-button><ray-button size="sm">Try Again</ray-button><ray-button size="lg">Try Again</ray-button>`);
  const heights = { xs: "--ray-control-height-xs", sm: "--ray-control-height-sm", lg: "--ray-control-height-lg" };
  for (const el of box.children) {
    const slot = inner(el, ".label > slot");
    const fs = parseFloat(getComputedStyle(slot).fontSize);
    T.ok(slot.getBoundingClientRect().height >= fs * 1.2, `${el.size}: the clipping box (${slot.getBoundingClientRect().height}px) holds the descenders of ${fs}px text`);
    const want = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(heights[el.size])) * 16;
    T.ok(Math.abs(inner(el, ".button").getBoundingClientRect().height - want) < 1, `${el.size}: the button keeps its height`);
  }
  box.remove();
});

T.test("button: submit sends the form with name=value", async (T) => {
  const box = await mount(`<form><ray-input name="q" value="hi"></ray-input><ray-button type="submit" name="action" value="save">Save</ray-button></form>`);
  const form = box.querySelector("form");
  let data = null;
  form.addEventListener("submit", (e) => { e.preventDefault(); data = new FormData(form); });
  inner(box.querySelector("ray-button"), "button").click();
  T.ok(data, "submit fired");
  T.eq(data.get("q"), "hi");
  T.eq(data.get("action"), "save");
  T.eq(form.querySelectorAll("input[type=hidden]").length, 0, "temporary field removed");
  data = null;
  box.querySelector("ray-button").click();
  T.ok(data, "host.click() submits too");
  box.remove();
});

const enter = (el, opts = {}) => {
  const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, composed: true, cancelable: true, ...opts });
  el.control.dispatchEvent(e);
  return e;
};

T.test("input: Enter submits the form through its submit button, as a native field", async (T) => {
  const box = await mount(`<form><ray-input name="q" value="hi"></ray-input><ray-input name="r"></ray-input><ray-number-input name="n" value="3"></ray-number-input><ray-button type="submit" name="action" value="add">Add</ray-button></form>`);
  const form = box.querySelector("form");
  const [q] = form.querySelectorAll("ray-input");
  let data = null;
  form.addEventListener("submit", (e) => { e.preventDefault(); data = new FormData(form); });
  const e = enter(q);
  T.ok(data, "Enter in a ray-input submits");
  T.eq(data.get("q"), "hi");
  T.eq(data.get("action"), "add", "through the submit button: its name=value travels");
  T.eq(e.defaultPrevented, true, "the key is consumed");
  data = null;
  enter(form.querySelector("ray-number-input"));
  T.ok(data, "Enter in a ray-number-input submits too");
  data = null;
  enter(q, { isComposing: true });
  T.eq(data, null, "not while an IME is composing");
  const btn = form.querySelector("ray-button");
  btn.disabled = true;
  await T.settle();
  enter(q);
  T.eq(data, null, "a disabled submit button blocks it, as in HTML");
  box.remove();
});

T.test("input: without a submit button, Enter submits only a single-field form", async (T) => {
  const one = await mount(`<form><ray-input name="q"></ray-input></form>`);
  let n = 0;
  one.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); n++; });
  enter(one.querySelector("ray-input"));
  T.eq(n, 1, "one field: submits");
  one.remove();
  const two = await mount(`<form><ray-input name="a"></ray-input><ray-input name="b"></ray-input></form>`);
  two.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); n++; });
  enter(two.querySelector("ray-input"));
  T.eq(n, 1, "two fields and no button: nothing, as in HTML");
  two.remove();
  const loose = await mount(`<ray-input name="q"></ray-input>`);
  const e = enter(loose.firstElementChild);
  T.eq(e.defaultPrevented, false, "outside a form Enter is left alone");
  loose.remove();
});

T.test("button: disabled, loading and fieldset block submit", async (T) => {
  const box = await mount(`<form><fieldset><ray-button type="submit">Go</ray-button></fieldset></form>`);
  const form = box.querySelector("form");
  const btn = box.querySelector("ray-button");
  let n = 0;
  form.addEventListener("submit", (e) => { e.preventDefault(); n++; });
  btn.loading = true;
  await T.settle();
  inner(btn, "button").click();
  T.eq(n, 0, "loading");
  T.eq(inner(btn, "button").getAttribute("aria-busy"), "", "aria-busy");
  btn.loading = false;
  box.querySelector("fieldset").disabled = true;
  await T.settle();
  T.eq(inner(btn, "button").disabled, true, "disabled by fieldset");
  box.querySelector("fieldset").disabled = false;
  await T.settle();
  inner(btn, "button").click();
  T.eq(n, 1, "enabled again");
  box.remove();
});

T.test("button: href renders a link; raw CSS color", async (T) => {
  const box = await mount(`<ray-button href="#x" color="#8e44ad">Go</ray-button>`);
  const a = inner(box.firstElementChild, ".button");
  T.eq(a.localName, "a");
  T.eq(a.getAttribute("href"), "#x");
  T.eq(getComputedStyle(a).backgroundColor, "rgb(142, 68, 173)");
  box.firstElementChild.disabled = true;
  await T.settle();
  T.eq(a.hasAttribute("href"), false, "disabled link has no href");
  box.remove();
});

T.test("icon-button: label names the button", async (T) => {
  const box = await mount(`<ray-icon-button label="Close"><svg></svg></ray-icon-button>`);
  T.eq(inner(box.firstElementChild, "button").getAttribute("aria-label"), "Close");
  box.remove();
});

T.test("icon-button: size takes a CSS length; the icon scales with it", async (T) => {
  const box = await mount(`<ray-icon-button label="Start" radius="full"><svg></svg></ray-icon-button><ray-icon-button label="Add" size="xl"><svg></svg></ray-icon-button>`);
  const [big, xl] = box.children;
  const width = (el) => inner(el, "button").getBoundingClientRect().width;
  const icon = (el) => el.querySelector("svg").getBoundingClientRect().width;
  const small = width(big);
  big.size = "88px";
  await T.settle();
  T.eq(Math.round(width(big)), 88, "88px wide");
  T.eq(Math.round(inner(big, "button").getBoundingClientRect().height), 88, "and high");
  T.ok(icon(big) > 35, `the icon follows (${icon(big)}px)`);
  T.ok(width(big) > width(xl), "bigger than xl");
  big.size = "md";
  await T.settle();
  T.eq(big.style.getPropertyValue("--_h"), "", "a scale size clears the inline length");
  T.ok(width(big) > small && width(big) < 88, "md again");
  box.remove();
});

T.test("icon-button: the host is its square; a width from outside wins", async (T) => {
  const box = await mount(`<div style="display:grid;grid-template-columns:1fr auto;width:300px"><input><ray-icon-button size="sm" label="Remove"><svg></svg></ray-icon-button></div><ray-icon-button size="xs" label="Small" style="width:1.25rem"><svg></svg></ray-icon-button>`);
  const [btn, narrow] = box.querySelectorAll("ray-icon-button");
  const side = inner(btn, "button").getBoundingClientRect().height;
  T.ok(side > 0, `drawn (${side}px)`);
  T.eq(Math.round(btn.getBoundingClientRect().width), Math.round(side), "an auto track takes the square");
  T.eq(Math.round(inner(narrow, "button").getBoundingClientRect().width), 20, "the inner button fills a narrower host");
  box.remove();
});

T.test("icon-button, toggle square: an icon alone sits at the center, a ray-icon as big as an <svg>", async (T) => {
  await Promise.all(["ray-toggle", "ray-icon"].map((t) => customElements.whenDefined(t)));
  const box = await mount(["sm", "md", "xl"].map((s) => `
    <ray-icon-button size="${s}" label="Play"><ray-icon name="play"></ray-icon></ray-icon-button>
    <ray-icon-button size="${s}" label="Play"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg></ray-icon-button>
    <ray-toggle square size="${s}" label="Loop"><ray-icon name="star"></ray-icon></ray-toggle>
    <ray-toggle square size="${s}" label="Loop"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg></ray-toggle>`).join(""));
  const els = [...box.children];
  for (const el of els) {
    const b = inner(el, "button").getBoundingClientRect();
    const i = el.firstElementChild.getBoundingClientRect();
    const what = `${el.localName} ${el.getAttribute("size")} ${el.firstElementChild.localName}`;
    T.ok(i.height > 0, `${what}: drawn`);
    T.ok(Math.abs(i.top + i.height / 2 - (b.top + b.height / 2)) < 0.1, `${what}: centered vertically (${(i.top + i.height / 2 - (b.top + b.height / 2)).toFixed(2)}px)`);
    T.ok(Math.abs(i.left + i.width / 2 - (b.left + b.width / 2)) < 0.1, `${what}: centered horizontally`);
  }
  for (let n = 0; n < els.length; n += 2) {
    const [a, b] = [els[n], els[n + 1]].map((el) => el.firstElementChild.getBoundingClientRect().height);
    T.ok(Math.abs(a - b) < 0.1, `${els[n].localName} ${els[n].getAttribute("size")}: ray-icon ${a.toFixed(1)}px, <svg> ${b.toFixed(1)}px`);
  }
  box.remove();
});

T.test("button: size takes a CSS length; the font follows", async (T) => {
  const box = await mount(`<ray-button size="4rem">Start</ray-button><ray-button size="xl">Start</ray-button>`);
  const [big, xl] = box.children;
  const b = inner(big, "button");
  T.eq(Math.round(b.getBoundingClientRect().height), 64, "4rem high");
  T.ok(parseFloat(getComputedStyle(b).fontSize) > parseFloat(getComputedStyle(inner(xl, "button")).fontSize), "a bigger font than xl");
  box.remove();
});

T.test("input: label, description, error wiring", async (T) => {
  const box = await mount(`<ray-input label="Email" description="Help" error="Bad"></ray-input>`);
  const el = box.firstElementChild;
  T.eq(el.control.labels[0].querySelector(".label-text").textContent, "Email", "label for the inner input");
  T.eq(el.control.getAttribute("aria-describedby"), "description error");
  T.eq(el.control.getAttribute("aria-invalid"), "true");
  el.error = "";
  await T.settle();
  T.eq(el.control.getAttribute("aria-describedby"), "description");
  T.eq(el.control.hasAttribute("aria-invalid"), false);
  box.remove();
});

T.test("input: value, events, FormData, validity and reset", async (T) => {
  const box = await mount(`<form><ray-input name="email" type="email" value="a@b.c" required></ray-input></form>`);
  const form = box.querySelector("form");
  const el = form.querySelector("ray-input");
  T.eq(new FormData(form).get("email"), "a@b.c", "initial");
  const seen = [];
  el.addEventListener("input", () => seen.push("input:" + el.value));
  el.addEventListener("change", () => seen.push("change"));
  typeInto(el, "x@y.z");
  el.control.dispatchEvent(new Event("change", { bubbles: true }));
  T.eq(seen.join(" "), "input:x@y.z change");
  T.eq(new FormData(form).get("email"), "x@y.z");
  typeInto(el, "");
  T.eq(form.checkValidity(), false, "required + empty");
  T.eq(el.validity.valueMissing, true);
  typeInto(el, "not-an-email");
  T.eq(el.validity.typeMismatch, true, "type=email");
  form.reset();
  await T.settle();
  T.eq(el.value, "a@b.c", "reset restores the value attribute");
  T.eq(el.control.value, "a@b.c");
  T.eq(form.checkValidity(), true);
  el.value = "set@prop.erty";
  await T.settle();
  T.eq(el.control.value, "set@prop.erty", "property -> inner");
  box.remove();
});

T.test("input: placeholder and other attributes pass through", async (T) => {
  const box = await mount(`<ray-input placeholder="Find" maxlength="5" inputmode="search"></ray-input>`);
  const el = box.firstElementChild;
  T.eq(el.control.placeholder, "Find");
  T.eq(el.control.maxLength, 5);
  el.setAttribute("placeholder", "Other");
  T.eq(el.control.placeholder, "Other", "attribute change");
  box.remove();
});

T.test("input and textarea: placeholder and autocomplete as properties, autocorrect, value reaches the control at once (findings #620, #631, #634)", async (T) => {
  for (const tag of ["ray-input", "ray-textarea", "ray-search"]) {
    const el = document.createElement(tag);
    el.placeholder = "Name";
    el.autocomplete = "off";
    el.setAttribute("autocorrect", "off");
    document.body.append(el);
    await T.settle();
    T.eq(el.control.placeholder, "Name", `${tag}: the placeholder property`);
    T.eq(el.control.getAttribute("autocomplete"), "off", `${tag}: the autocomplete property`);
    T.eq(el.control.getAttribute("autocorrect"), "off", `${tag}: autocorrect`);
    el.setAttribute("placeholder", "Other");
    await T.settle();
    T.eq(el.placeholder, "Other", `${tag}: the attribute sets the property`);
    T.eq(el.control.placeholder, "Other");
    el.placeholder = undefined;
    await T.settle();
    if (tag === "ray-search") T.eq(el.control.placeholder, "Search…", "search: back to its default");
    else T.ok(!el.control.hasAttribute("placeholder"), `${tag}: unset, gone`);
    el.value = "fix: it";
    el.focus();
    el.control.setSelectionRange(3, 3);
    T.eq(el.control.value, "fix: it", `${tag}: value reaches the control when set`);
    await T.settle();
    T.eq(el.control.selectionStart, 3, `${tag}: the caret stays where it was put`);
    el.remove();
  }
});

T.test("password-input: autocomplete from markup, then removed, goes back to current-password", async (T) => {
  const box = await mount(`<ray-password-input autocomplete="new-password"></ray-password-input>`);
  const el = box.firstElementChild;
  T.eq(el.control.getAttribute("autocomplete"), "new-password");
  el.removeAttribute("autocomplete");
  await T.settle();
  T.eq(el.control.getAttribute("autocomplete"), "current-password");
  box.remove();
});

T.test("textarea: initial text content and FormData", async (T) => {
  const box = await mount(`<form><ray-textarea name="notes">Hello</ray-textarea></form>`);
  const form = box.querySelector("form");
  const el = form.querySelector("ray-textarea");
  T.eq(el.value, "Hello");
  T.eq(new FormData(form).get("notes"), "Hello");
  typeInto(el, "Changed");
  T.eq(new FormData(form).get("notes"), "Changed");
  form.reset();
  await T.settle();
  T.eq(el.value, "Hello");
  box.remove();
});

T.test("textarea: autosize keeps its rows, also when shown after being hidden", async (T) => {
  const box = await mount(`<div hidden><ray-textarea autosize rows="5"></ray-textarea></div><ray-textarea rows="5"></ray-textarea><ray-textarea autosize rows="2"></ray-textarea>`);
  const [section, fixed, shown] = box.children;
  const hidden = section.firstElementChild;
  hidden.value = "One line";
  await T.settle();
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
  section.hidden = false;
  await frames();
  const rows5 = fixed.control.offsetHeight;
  T.ok(Math.abs(hidden.control.offsetHeight - rows5) <= 1, `shown later: ${hidden.control.offsetHeight}px, five rows ${rows5}px`);
  const line = parseFloat(getComputedStyle(shown.control).lineHeight);
  T.ok(shown.control.offsetHeight >= line * 2, `rows=2 when visible: ${shown.control.offsetHeight}px for ${line}px lines`);
  hidden.value = "1\n2\n3\n4\n5\n6\n7";
  await T.settle();
  T.ok(hidden.control.offsetHeight > rows5, "still grows with the text");
  box.remove();
});

T.test("select: native picks the system's picker on touch; otherwise the model is inert", async (T) => {
  const box = await mount(`<ray-select native="never" value="a"><option value="a">A</option><option value="b">B</option></ray-select>`);
  const el = box.firstElementChild;
  const c = el.control;
  T.eq(c.inert, true, "list mode: the model cannot take the delegated focus");
  T.eq(c.hasAttribute("data-picker"), false);
  el.focus();
  T.eq(el.shadowRoot.activeElement, el.trigger, "focus lands on the button");
  el.native = "always";
  await T.settle();
  T.eq(c.inert, false, "native: the model is reachable");
  T.eq(c.hasAttribute("data-picker"), true);
  const r = el.trigger.getBoundingClientRect();
  T.eq(el.shadowRoot.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), c, "a tap lands on the native select");
  T.ok(parseFloat(getComputedStyle(c).fontSize) >= 16, "16px or more: iOS does not zoom");
  el.open = true;
  await T.settle();
  T.eq(el.listbox.matches(":popover-open"), false, "the own list stays closed");
  T.eq(Boolean(el.open), false);
  const seen = [];
  el.addEventListener("change", () => seen.push(el.value));
  c.value = "b";
  c.dispatchEvent(new Event("change", { bubbles: true }));
  T.eq(seen.join(), "b", "the system's pick is the value");
  T.eq(el.$(".value").textContent, "B", "and the shown text");
  el.native = "auto";
  await T.settle();
  T.eq(c.inert, !matchMedia("(pointer: coarse)").matches, "auto follows pointer: coarse");
  box.remove();
});

T.test("select: child options, data, placeholder and required", async (T) => {
  const box = await mount(`<form><ray-select name="fw" placeholder="Pick" required><option value="a">A</option><option value="b">B</option></ray-select></form>`);
  const form = box.querySelector("form");
  const el = form.querySelector("ray-select");
  T.eq(el.options.length, 3, "placeholder + 2");
  T.eq(el.value, "");
  T.eq(form.checkValidity(), false, "required placeholder");
  const seen = [];
  el.addEventListener("change", () => seen.push(el.value));
  el.control.value = "b";
  el.control.dispatchEvent(new Event("change", { bubbles: true }));
  T.eq(seen.join(), "b");
  T.eq(new FormData(form).get("fw"), "b");
  T.eq(form.checkValidity(), true);
  el.append(new Option("C", "c"));
  await T.settle();
  T.eq(el.options.length, 4, "option added later");
  T.eq(el.value, "b", "keeps the value");
  el.data = ["x", { value: "y", label: "Why" }];
  await T.settle();
  T.eq([...el.options].map((o) => o.value).join(), ",x,y", "data replaces children");
  box.remove();
});

T.test("select: options set while disabled are enabled with it", async (T) => {
  const box = await mount(`<ray-select placeholder="Pick" disabled></ray-select>`);
  const el = box.querySelector("ray-select");
  el.data = ["a", "b", { value: "c", disabled: true }];
  el.disabled = false;
  await T.settle();
  const states = [...el.shadowRoot.querySelectorAll('[role="option"]')].map((o) => o.getAttribute("aria-disabled"));
  T.eq(states.join(), "false,false,true", "only the disabled option stays disabled (the placeholder is not listed)");
  box.remove();
});

T.test("select: own dropdown — mouse, keyboard, typeahead, groups, ARIA", async (T) => {
  const box = await mount(`<form><ray-select name="region" label="Region" value="eu">
    <optgroup label="Europe"><option value="eu">Frankfurt</option><option value="uk" disabled>London</option><option value="es">Madrid</option></optgroup>
    <optgroup label="America"><option value="us">Virginia</option></optgroup>
  </ray-select></form>`);
  const el = box.querySelector("ray-select");
  const sr = el.shadowRoot;
  const trigger = sr.querySelector('[part="trigger"]');
  const lb = sr.querySelector('[part="dropdown"]');
  const opts = () => [...sr.querySelectorAll('[role="option"]')];
  const press = (k, extra = {}) => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...extra }));
  T.eq(trigger.getAttribute("role"), "combobox");
  T.eq(trigger.getAttribute("aria-labelledby"), "label value", "named by the label and the value");
  T.eq(sr.querySelector(".value").textContent, "Frankfurt");
  T.eq(opts().length, 4, "one option per real option");
  T.eq(sr.querySelectorAll('[role="group"]').length, 2, "optgroups become groups");
  T.eq(opts()[1].getAttribute("aria-disabled"), "true");
  T.eq(opts()[0].getAttribute("aria-selected"), "true");
  // The option text is vertically centered with its check mark.
  el.toggle(true);
  await T.settle();
  const textBox = opts()[0].querySelector(".text").getBoundingClientRect();
  const optBox = opts()[0].getBoundingClientRect();
  T.ok(Math.abs((textBox.top + textBox.bottom) / 2 - (optBox.top + optBox.bottom) / 2) <= 1, "text centered in its option");
  el.toggle(false);
  await T.settle();
  const changes = [];
  el.addEventListener("change", () => changes.push(el.value));

  trigger.click();
  await T.settle();
  T.eq(lb.matches(":popover-open"), true, "click opens");
  T.eq(el.open, true);
  T.eq(trigger.getAttribute("aria-expanded"), "true");
  T.eq(trigger.getAttribute("aria-activedescendant"), opts()[0].id, "starts on the selected option");
  press("ArrowDown");
  T.eq(trigger.getAttribute("aria-activedescendant"), opts()[2].id, "skips the disabled option");
  press("Enter");
  await T.settle();
  T.eq(el.value, "es");
  T.eq(changes.join(), "es", "change fired once");
  T.eq(lb.matches(":popover-open"), false, "Enter closes");
  T.eq(new FormData(box.querySelector("form")).get("region"), "es");

  press("ArrowDown");
  await T.settle();
  T.eq(el.open, true, "ArrowDown opens");
  press("End");
  T.eq(trigger.getAttribute("aria-activedescendant"), opts()[3].id, "End");
  press("Escape");
  await T.settle();
  T.eq(el.open, false, "Escape closes");
  T.eq(el.value, "es", "Escape keeps the value");

  press("v");
  T.eq(el.value, "us", "typeahead while closed selects");
  el.toggle(true);
  await T.settle();
  opts()[0].click();
  await T.settle();
  T.eq(el.value, "eu", "clicking an option selects it");
  T.eq(el.open, false);
  el.disabled = true;
  await T.settle();
  trigger.click();
  await T.settle();
  T.eq(el.open, false, "disabled does not open");
  box.remove();
});

T.test("input and search sections: only the filled side loses its padding; search shows left and right (findings #629, #630)", async (T) => {
  const box = await mount(`<ray-input value="foo"><button slot="right">x</button></ray-input><ray-input value="foo"><span slot="left">@</span></ray-input><ray-search value="foo"><button slot="left">a</button><button slot="right">Aa</button></ray-search>`);
  const [right, left, search] = box.children;
  const pad = (el) => getComputedStyle(el.control);
  T.ok(parseFloat(pad(right).paddingInlineStart) > 0, "right filled: the start padding stays");
  T.eq(pad(right).paddingInlineEnd, "0px");
  T.ok(parseFloat(pad(left).paddingInlineEnd) > 0, "left filled: the end padding stays");
  T.eq(pad(left).paddingInlineStart, "0px");
  const [a, aa] = search.children;
  T.ok(a.getBoundingClientRect().width > 0 && aa.getBoundingClientRect().width > 0, "search shows both sections");
  const icon = inner(search, ".lead").getBoundingClientRect();
  const field = search.control.getBoundingClientRect();
  const clear = inner(search, ".tail").getBoundingClientRect();
  T.ok(a.getBoundingClientRect().left >= icon.right - 0.5 && a.getBoundingClientRect().right <= field.left + 0.5, "left: between the icon and the text");
  T.ok(aa.getBoundingClientRect().left >= field.right - 0.5 && aa.getBoundingClientRect().right <= clear.left + 0.5, "right: between the text and the clear button");
  box.remove();
});

T.test("search: clear, Escape, debounced ray-search, Enter, shortcut", async (T) => {
  const box = await mount(`<form><ray-search name="q" aria-label="Search" shortcut="\`" debounce="30"></ray-search></form><input id="other">`);
  const el = box.querySelector("ray-search");
  const input = inner(el, "input");
  const clear = inner(el, '[part="clear"]');
  const hint = inner(el, '[part="shortcut"]');
  T.eq(input.type, "search");
  T.eq(input.placeholder, "Search…", "default placeholder");
  T.eq(el.variant, "filled", "filled by default");
  T.eq(getComputedStyle(inner(el, ".box")).backgroundColor, T.computed("background: var(--ray-field)"), "with the filled look");
  T.eq(input.getAttribute("aria-label"), "Search");
  T.eq(clear.hidden, true, "no clear button while empty");
  T.eq(hint.hidden, false, "shortcut hint while empty");
  T.eq(hint.textContent, "\`");
  const seen = [];
  el.addEventListener("ray-search", (e) => seen.push(e.detail.value));
  input.value = "ra";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.value = "ray";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  T.eq(seen.length, 0, "debounced");
  await new Promise((r) => setTimeout(r, 80));
  T.eq(seen.join("|"), "ray", "one event after the pause");
  T.eq(el.value, "ray");
  T.eq(new FormData(box.querySelector("form")).get("q"), "ray");
  T.eq(clear.hidden, false, "clear button with text");
  T.eq(hint.hidden, true, "no hint with text");
  // Enter fires ray-search at once and, like a native search field, submits its form.
  let submitted = 0;
  box.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); submitted++; });
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  T.eq(seen.join("|"), "ray|ray", "Enter fires at once");
  T.eq(submitted, 1, "Enter submits the form");
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  T.eq(el.value, "", "Escape clears");
  T.eq(seen.at(-1), "", "clearing fires ray-search");
  await T.settle();
  T.eq(clear.hidden, true);
  // A one-key shortcut focuses it, but not while typing in another field.
  // (The page has another ray-search on "/": this one uses "\`".)
  const other = box.querySelector("#other");
  other.focus();
  other.dispatchEvent(new KeyboardEvent("keydown", { key: "\`", bubbles: true, cancelable: true }));
  T.eq(document.activeElement, other, "typing elsewhere keeps the focus");
  other.blur();
  // The hidden test window does not report focus inside shadow roots
  // reliably (see RAYLANG-FINDINGS #123): check that the input is focused.
  let focusedInput = false;
  const focus = input.focus;
  input.focus = function (...a) { focusedInput = true; return focus.apply(this, a); };
  const ev = new KeyboardEvent("keydown", { key: "\`", bubbles: true, cancelable: true });
  document.body.dispatchEvent(ev);
  input.focus = focus;
  T.eq(focusedInput, true, "the shortcut focuses the input");
  T.eq(ev.defaultPrevented, true, "and consumes the key");
  el.value = "x";
  await T.settle();
  clear.click();
  T.eq(el.value, "", "the clear button empties it");
  box.remove();
});

T.test("checkbox: toggle, FormData, required, indeterminate, reset", async (T) => {
  const box = await mount(`<form><ray-checkbox name="tos" value="yes" required label="Terms"></ray-checkbox></form>`);
  const form = box.querySelector("form");
  const el = form.querySelector("ray-checkbox");
  T.eq(new FormData(form).has("tos"), false);
  T.eq(form.checkValidity(), false, "required unchecked");
  let changes = 0;
  el.addEventListener("change", () => changes++);
  el.control.click();
  T.eq(el.checked, true);
  T.eq(changes, 1, "change forwarded");
  T.eq(new FormData(form).get("tos"), "yes");
  T.eq(form.checkValidity(), true);
  el.indeterminate = true;
  await T.settle();
  T.eq(el.control.getAttribute("aria-checked"), "mixed");
  el.control.click();
  T.eq(el.indeterminate, false, "user change clears indeterminate");
  form.reset();
  await T.settle();
  T.eq(el.checked, false, "reset to unchecked");
  box.remove();
});

T.test("checkbox: checked attribute is the default; label from content", async (T) => {
  const box = await mount(`<ray-checkbox checked>Remember me</ray-checkbox>`);
  const el = box.firstElementChild;
  T.eq(el.checked, true);
  T.eq(inner(el, ".label").hidden, false, "label shows slotted text");
  box.remove();
});

T.test("switch without a label: no room after the track; track tokens; :state(checked) (finding #628)", async (T) => {
  const box = await mount(`<div style="display:flex;justify-content:flex-end;width:300px"><ray-switch aria-label="Wrap"></ray-switch></div><div style="display:flex;justify-content:flex-end;width:300px"><ray-switch label="Wrap"></ray-switch></div>`);
  const [bare, labeled] = [...box.querySelectorAll("ray-switch")];
  const track = (el) => inner(el, ".indicator").getBoundingClientRect();
  const row = box.firstElementChild.getBoundingClientRect();
  T.ok(Math.abs(track(bare).right - row.right) < 1, `the track reaches the row's edge (${track(bare).right} vs ${row.right})`);
  T.ok(Math.abs(bare.getBoundingClientRect().width - track(bare).width) < 1, "it is as wide as its track");
  T.ok(labeled.getBoundingClientRect().width > track(labeled).width + 10, "with a label, the gap and the label");
  bare.style.setProperty("--ray-switch-track", "rgb(1, 2, 3)");
  bare.style.setProperty("--ray-switch-thumb", "rgb(4, 5, 6)");
  T.eq(getComputedStyle(inner(bare, ".indicator")).backgroundColor, "rgb(1, 2, 3)", "--ray-switch-track");
  T.eq(getComputedStyle(inner(bare, ".thumb")).backgroundColor, "rgb(4, 5, 6)", "--ray-switch-thumb");
  if (CSS.supports("selector(:state(checked))")) {
    T.ok(!bare.matches(":state(checked)"));
    bare.checked = true;
    await T.settle();
    T.ok(bare.matches(":state(checked)"), ":state(checked) when on");
    T.ok(getComputedStyle(inner(bare, ".indicator")).backgroundColor !== "rgb(1, 2, 3)", "on: the color, not the off token");
  }
  labeled.label = "";
  await T.settle();
  T.ok(Math.abs(labeled.getBoundingClientRect().width - track(labeled).width) < 1, "the label removed: no room left");
  box.remove();
});

T.test("switch: role switch, toggles", async (T) => {
  const box = await mount(`<form><ray-switch name="wifi" label="Wi-Fi"></ray-switch></form>`);
  const el = box.querySelector("ray-switch");
  T.eq(el.control.getAttribute("role"), "switch");
  el.control.click();
  T.eq(el.checked, true);
  T.eq(new FormData(box.querySelector("form")).get("wifi"), "on");
  box.remove();
});

T.test("radio group: value, click, keyboard, roving tabindex, form", async (T) => {
  const box = await mount(`<form><ray-radio-group name="plan" value="b" label="Plan">
    <ray-radio value="a" label="A"></ray-radio>
    <ray-radio value="b" label="B"></ray-radio>
    <ray-radio value="c" label="C" disabled></ray-radio>
    <ray-radio value="d" label="D"></ray-radio>
  </ray-radio-group></form>`);
  const form = box.querySelector("form");
  const g = form.querySelector("ray-radio-group");
  const [a, b, c, d] = g.radios;
  T.eq(b.checked, true);
  T.eq([a, b, c, d].map((r) => r.tabIndex).join(), "-1,0,-1,-1", "roving tabindex");
  T.eq(new FormData(form).get("plan"), "b");
  T.eq(g.internals.role, "radiogroup");
  T.eq(b.internals.ariaChecked, "true");

  const changes = [];
  g.addEventListener("change", () => changes.push(g.value));
  a.click();
  await T.settle();
  T.eq(g.value, "a");
  T.eq(document.activeElement, a, "focus follows");
  a.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
  await T.settle();
  T.eq(g.value, "d", "ArrowUp wraps to the last enabled");
  d.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  await T.settle();
  T.eq(g.value, "a", "ArrowDown wraps to the first");
  b.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  await T.settle();
  T.eq(g.value, "d", "skips the disabled radio");
  c.click();
  await T.settle();
  T.eq(g.value, "d", "disabled radio cannot be chosen");
  T.eq(changes.join(), "a,d,a,d");

  form.reset();
  await T.settle();
  T.eq(g.value, "b", "reset");
  box.remove();
});

T.test("radio card: a radio of the group, as a card", async (T) => {
  const box = await mount(`<form><ray-radio-group name="preset" label="Preset" required>
    <div class="grid">
      <ray-radio-card value="pro" label="Pro" description="12 × 3:00"><b slot="icon">P</b></ray-radio-card>
      <ray-radio-card value="mma" label="MMA" description="5 × 5:00" hide-indicator></ray-radio-card>
    </div>
    <ray-radio value="custom" label="Custom"></ray-radio>
    <ray-radio-card value="off" label="Off" disabled></ray-radio-card>
  </ray-radio-group></form>`);
  const form = box.querySelector("form");
  const group = box.querySelector("ray-radio-group");
  const [pro, mma] = group.querySelectorAll("ray-radio-card");
  const custom = group.querySelector("ray-radio");
  T.eq(group.radios.length, 4, "cards and radios, wrapped or not");
  T.eq(pro.internals.role, "radio");
  T.eq(group.validity.valueMissing, true, "required");
  T.eq(pro.tabIndex, 0, "the first one is the tab stop");
  T.eq(inner(pro, ".icon").hidden, false, "an icon given");
  T.eq(inner(mma, ".icon").hidden, true, "no icon, no room");
  T.eq(inner(pro, ".extra").hidden, true, "no extra content");
  T.eq(getComputedStyle(inner(mma, ".indicator")).display, "none", "hide-indicator");
  let changes = 0;
  group.addEventListener("change", () => changes++);
  pro.click();
  await T.settle();
  T.eq(group.value, "pro", "a click picks the card");
  T.eq(pro.checked, true);
  T.eq(pro.internals.ariaChecked, "true");
  T.ok(getComputedStyle(inner(pro, ".root")).borderColor !== getComputedStyle(inner(mma, ".root")).borderColor, "the checked card is marked");
  T.eq(new FormData(form).get("preset"), "pro");
  pro.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  await T.settle();
  T.eq(group.value, "mma", "arrows move between cards");
  mma.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  await T.settle();
  T.eq(group.value, "custom", "and on to a plain radio");
  custom.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  await T.settle();
  T.eq(group.value, "pro", "the disabled card is skipped");
  T.eq(changes, 4);
  mma.checked = true;
  T.eq(group.value, "mma", "checked sets the group's value");
  group.disabled = true;
  await T.settle();
  T.ok(pro.hasAttribute("data-disabled"), "a disabled group disables the cards");
  box.remove();
});

T.test("radio group: required, checked attribute, disabled group", async (T) => {
  const box = await mount(`<form><ray-radio-group name="x" required><ray-radio value="1"></ray-radio><ray-radio value="2" checked></ray-radio></ray-radio-group></form>`);
  const g = box.querySelector("ray-radio-group");
  T.eq(g.value, "2", "radio with checked attribute");
  T.eq(box.querySelector("form").checkValidity(), true);
  const empty = await mount(`<form><ray-radio-group name="y" required><ray-radio value="1"></ray-radio></ray-radio-group></form>`);
  T.eq(empty.querySelector("form").checkValidity(), false, "required without a value");
  T.eq(empty.querySelector("ray-radio-group").validity.valueMissing, true);
  empty.remove();
  const [one, two] = g.radios;
  let changes = 0;
  g.addEventListener("change", () => changes++);
  one.checked = true;
  T.eq(g.value, "1", "setting checked sets the group's value");
  T.eq([one.checked, two.checked].join(), "true,false", "at once");
  one.checked = false;
  T.eq(g.value, "", "unchecking the chosen radio clears the group");
  two.checked = false;
  T.eq(g.value, "", "unchecking another radio changes nothing");
  T.eq(changes, 0, "no events, as on a native radio");
  two.checked = true;
  await T.settle();
  T.eq(two.internals.ariaChecked, "true");
  g.disabled = true;
  await T.settle();
  T.eq(g.radios.every((r) => r.tabIndex === -1 && r.internals.ariaDisabled === "true"), true);
  box.remove();
});

T.test("no transition into the initial state; transitions after it", async (T) => {
  // Styled before its first update (a layout read while loading), a badge
  // used to fade in from black text and a border. Until its first update
  // has painted, a component carries a sheet that turns transitions off.
  // (This window runs with zero durations, so the sheet is checked, not motion.)
  const settling = (el) => el.shadowRoot.adoptedStyleSheets.some((s) => [...s.cssRules].some((r) => /transition:\s*none/.test(r.cssText)));
  const box = await mount(`<ray-badge color="teal">New</ray-badge><ray-avatar name="Ada Lovelace" color="pink"></ray-avatar>`);
  const [badge, avatar] = box.children;
  // A hidden window paints no frames: there the sheet goes at once.
  if (document.visibilityState !== "hidden") {
    T.ok(settling(badge) && settling(avatar), "no transitions right after the first update");
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
  } else {
    await T.settle();
  }
  T.ok(!settling(badge) && !settling(avatar), "transitions back once painted");
  box.remove();
});

T.test("avatar: initials and image fallback", async (T) => {
  T.eq(initials("Ada Lovelace"), "AL");
  T.eq(initials("ray"), "R");
  T.eq(initials("  "), "");
  const box = await mount(`<ray-avatar src="missing.png" name="Grace Hopper"></ray-avatar>`);
  const el = box.firstElementChild;
  await new Promise((r) => setTimeout(r, 300));
  await T.settle();
  T.eq(inner(el, "img").hidden, true, "broken image hidden");
  T.eq(inner(el, ".initials").textContent, "GH");
  T.eq(el.getAttribute("aria-label"), "Grace Hopper");
  box.remove();
});

T.test("separator, spinner, badge: roles and parts", async (T) => {
  const box = await mount(`<ray-separator orientation="vertical"></ray-separator><ray-spinner></ray-spinner><ray-badge variant="dot" color="green">On</ray-badge>`);
  const [sep, spin, badge] = box.children;
  T.eq(sep.getAttribute("role"), "separator");
  T.eq(sep.getAttribute("aria-orientation"), "vertical");
  T.eq(spin.getAttribute("role"), "status");
  T.eq(inner(spin, ".sr-only").textContent, "Loading");
  T.ok(getComputedStyle(inner(badge, ".dot")).display !== "none", "dot visible");
  box.remove();
});

T.test("separator: an icon, slotted content or a label in the middle", async (T) => {
  const box = await mount(`<ray-separator icon="star"></ray-separator><ray-separator icon="calendar" label="Today"></ray-separator><ray-separator><button>Show more</button></ray-separator><ray-separator></ray-separator>`);
  const [icon, both, slotted, plain] = box.children;
  await T.settle();
  T.eq(inner(icon, ".labeled").hidden, false, "an icon alone shows the middle");
  T.eq(inner(icon, ".line").hidden, true, "instead of the plain rule");
  T.ok(inner(icon, ".icon svg"), "the icon is painted");
  T.eq(inner(both, ".text").textContent, "Today", "the label after the icon");
  T.ok(inner(both, ".icon svg"), "and the icon");
  T.eq(inner(slotted, ".labeled").hidden, false, "slotted content shows the middle");
  T.eq(inner(slotted, ".icon").hidden, true, "no icon without one");
  T.eq(inner(plain, ".labeled").hidden, true, "nothing: the plain rule");
  slotted.replaceChildren();
  await T.settle();
  T.eq(inner(slotted, ".labeled").hidden, true, "content removed: back to the plain rule");
  box.remove();
});

T.test("input: time, date and datetime-local pickers keep the field's height and form value", async (T) => {
  const box = await mount(`<form><ray-input name="t" type="time" value="08:30" label="Time"></ray-input><ray-input name="d" type="date" label="Date"></ray-input><ray-input name="x" type="text" label="Text"></ray-input></form>`);
  const [time, date, text] = box.querySelectorAll("ray-input");
  T.eq(time.control.type, "time", "forwarded to the control");
  T.eq(date.control.type, "date");
  T.eq(time.control.value, "08:30");
  T.eq(new FormData(box.querySelector("form")).get("t"), "08:30", "form value");
  const h = (el) => Math.round(el.control.getBoundingClientRect().height);
  T.eq(h(time), h(text), `a time field is as tall as a text one (${h(time)} vs ${h(text)})`);
  T.eq(h(date), h(text), "a date field too");
  time.value = "21:05";
  await T.settle();
  T.eq(time.control.value, "21:05");
  box.remove();
});

T.test("sidebar: --ray-sidebar is a gentle step from the page in both schemes", async (T) => {
  const box = document.createElement("div");
  box.innerHTML = `<div data-theme="light"><ray-sidebar></ray-sidebar></div><div data-theme="dark"><ray-sidebar></ray-sidebar></div>`;
  document.body.append(box);
  await T.settle();
  const [light, dark] = [...box.querySelectorAll("ray-sidebar")].map((s) => getComputedStyle(s.shadowRoot.querySelector(".panel")).backgroundColor);
  T.ok(light !== "rgba(0, 0, 0, 0)" && dark !== "rgba(0, 0, 0, 0)", `${light} / ${dark}`);
  // color-mix() computes to color(srgb r g b) with 0..1 channels.
  const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map((n) => Math.round(c.startsWith("color(") ? n * 255 : n));
  const near = (c, want) => rgb(c).every((v, i) => Math.abs(v - want[i]) <= 1);
  T.ok(near(dark, [28, 28, 28]), `dark: 30 % of muted over the page (${rgb(dark)})`);
  T.ok(near(light, [250, 251, 252]), `light: as before (${rgb(light)})`);
  box.remove();
});

T.test("table: header over the surface, selection color, cell parts", async (T) => {
  const box = document.createElement("div");
  box.innerHTML = `<div data-theme="dark"><ray-card><ray-table sticky-header selectable></ray-table></ray-card><ray-table></ray-table>
    <ray-table selectable style="--ray-table-selected-background: transparent"></ray-table></div>`;
  document.body.append(box);
  const [inCard, onPage, plain] = box.querySelectorAll("ray-table");
  for (const t of [inCard, onPage, plain]) {
    t.columns = [{ key: "name", part: "mono" }, { key: "value" }];
    t.data = [{ id: 1, name: "a", value: "1" }];
    t.selection = [1];
  }
  await T.settle();
  const bg = (t, sel) => getComputedStyle(t.shadowRoot.querySelector(sel)).backgroundColor;
  T.ok(bg(inCard, "thead th") !== bg(onPage, "thead th"), `the header in a card is not the page's (${bg(inCard, "thead th")} / ${bg(onPage, "thead th")})`);
  T.eq(bg(inCard, "thead th"), getComputedStyle(inCard.closest("ray-card").shadowRoot.querySelector(".card")).backgroundColor, "it is the card's");
  T.ok(bg(inCard, 'tbody tr[aria-selected="true"] td') !== "rgba(0, 0, 0, 0)", "a selected row is tinted");
  T.eq(bg(plain, 'tbody tr[aria-selected="true"] td'), "rgba(0, 0, 0, 0)", "unless --ray-table-selected-background is transparent");
  const tds = onPage.shadowRoot.querySelectorAll("tbody td");
  T.eq([...tds].map((td) => td.part.value).join("|"), "td mono|td");
  T.eq([...onPage.shadowRoot.querySelectorAll("thead th")].map((th) => th.part.value).join("|"), "th mono|th");
  box.remove();
});
