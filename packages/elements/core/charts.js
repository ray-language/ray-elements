// Chart theming: ray-elements draws no charts; this hands the chart tokens
// (--ray-chart-*, tokens.toml) to a chart library.
//
// SVG/HTML charts can use the CSS variables directly (fill: var(--ray-chart-1))
// and follow the theme by themselves. Canvas libraries (Chart.js, uPlot,
// ECharts…) need concrete colors: chartTheme() resolves them for the
// current theme of an element, and onChartThemeChange() tells when to redraw.

import { onThemeChange, resolvedTheme } from "./core.js";
import { parseColor, toHex } from "./color.js";

/** Number of series colors (--ray-chart-1 … --ray-chart-8). */
export const CHART_SERIES = 8;

/**
 * A CSS color as "#rrggbb" (opaque) or "rgba(r, g, b, a)": what every canvas
 * library reads. Computed colors may be oklch(), lab(), color(srgb …) or
 * color(display-p3 …), which Chart.js and others do not parse, nor every
 * canvas: the browser converts them (clipped to sRGB).
 */
function normalize(color) {
  const c = rgbOf(color);
  return c.a >= 1 ? toHex(c) : rgba(c, Math.round(c.a * 100) / 100);
}

function rgbOf(color) {
  const c = parseColor(String(color ?? ""));
  if (!c) throw new TypeError(`ray-elements charts: "${color}" is not a CSS color`);
  return c;
}

const rgba = ({ r, g, b }, a) => `rgba(${[r, g, b].map((x) => Math.round(x * 255)).join(", ")}, ${a})`;

/**
 * A color with an alpha, for area fills and highlights: withAlpha("#1c7ed6", 0.2).
 * Any CSS color (oklch(), color(display-p3 …)…, clipped to sRGB); a string
 * that is not a color throws a TypeError.
 * @returns {string} rgba(...)
 */
export function withAlpha(color, alpha) {
  return rgba(rgbOf(color), alpha);
}

/**
 * The chart tokens resolved for the theme of `el` (default: the document):
 * its color scheme, data-primary and any token overrides apply.
 * @param {Element} [el]
 */
export function chartTheme(el = document.documentElement) {
  const host = el === document.documentElement ? document.body ?? el : el;
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:0;overflow:hidden";
  host.append(probe);
  const color = (name) => {
    probe.style.color = `var(--ray-${name})`;
    return normalize(getComputedStyle(probe).color);
  };
  try {
    const series = [];
    for (let i = 1; i <= CHART_SERIES; i++) series.push(color(`chart-${i}`));
    probe.style.fontFamily = "var(--ray-font-sans)";
    probe.style.fontSize = "var(--ray-font-size-xs)";
    const cs = getComputedStyle(probe);
    return {
      scheme: resolvedTheme(el),
      series,
      background: color("background"),
      grid: color("chart-grid"),
      axis: color("chart-axis"),
      text: color("chart-text"),
      tooltip: { background: color("chart-tooltip"), text: color("chart-tooltip-text"), border: color("chart-tooltip-border") },
      font: { family: cs.fontFamily, size: parseFloat(cs.fontSize) },
    };
  } finally {
    probe.remove();
  }
}

/**
 * Calls `cb(chartTheme(el))` whenever the theme changes (setTheme,
 * setPrimary, definePrimary, the system scheme). Returns a function that stops.
 * @param {(theme: ReturnType<typeof chartTheme>) => void} cb
 */
export function onChartThemeChange(cb, el = document.documentElement) {
  // After the change has applied (attributes and styles are set synchronously).
  return onThemeChange(() => queueMicrotask(() => cb(chartTheme(el))));
}
