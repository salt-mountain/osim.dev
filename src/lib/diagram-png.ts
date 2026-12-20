import { Resvg } from "@resvg/resvg-js";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

// Bundled builds lose import.meta.url's folder.
const font = (weight: 400 | 700) => {
  const file = resolve(`src/lib/fonts/caveat-latin-${weight}-normal.ttf`);
  if (!existsSync(file)) throw new Error(`Missing font: ${file}`);
  return file;
};

/** Catppuccin Mocha, matching the dark theme. */
export const MOCHA = {
  crust: "#11111b",
  mantle: "#181825",
  base: "#1e1e2e",
  surface0: "#313244",
  surface1: "#45475a",
  overlay0: "#6c7086",
  subtext0: "#a6adc8",
  text: "#cdd6f4",
  green: "#a6e3a1",
  teal: "#94e2d5",
  sky: "#89dceb",
  yellow: "#f9e2af",
  peach: "#fab387",
  red: "#f38ba8",
  blue: "#89b4fa",
};

/** CSS color-mix(in srgb, a p%, b). */
function mix(a: string, b: string, p: number): string {
  const rgb = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return (
    "#" +
    x
      .map((v, i) => Math.round(v * p + y[i] * (1 - p)))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

// Mirrors the .d-* rules in global.css, Mocha.
const STYLE = `
text { font-family: Caveat; }
.d-ink { color: ${MOCHA.text}; }
.d-muted { color: ${MOCHA.overlay0}; }
.d-net { color: ${MOCHA.teal}; }
.d-host { color: ${MOCHA.peach}; }
.d-block { color: ${MOCHA.red}; }
.d-link { color: ${MOCHA.blue}; }
.d-fill-net { color: ${mix(MOCHA.teal, MOCHA.base, 0.16)}; }
.d-fill-host { color: ${mix(MOCHA.peach, MOCHA.base, 0.14)}; }
.d-fill-block { color: ${mix(MOCHA.red, MOCHA.base, 0.14)}; }
.d-badge { fill: ${MOCHA.base}; }
.d-t1 { fill: ${MOCHA.text}; font-size: 23px; font-weight: 700; }
.d-t2 { fill: ${MOCHA.text}; font-size: 18px; font-weight: 700; }
.d-t3 { fill: ${MOCHA.text}; font-size: 20px; font-weight: 700; }
.d-lbl { fill: ${mix(MOCHA.text, MOCHA.base, 0.8)}; font-size: 19px; font-weight: 700; }
.d-lbl-net { fill: ${MOCHA.teal}; font-size: 19px; font-weight: 700; }
.d-lbl-block { fill: ${MOCHA.red}; font-size: 19px; font-weight: 700; }
.d-grp { fill: ${MOCHA.peach}; font-size: 20px; font-weight: 700; }
`;

/** A diagram SVG drawn as a Mocha PNG. */
export function diagramPng(
  svg: string,
  width: number,
  { opaque = false } = {},
): Uint8Array {
  const themed = svg.replace(/(<svg[^>]*>)/, `$1<style>${STYLE}</style>`);
  return new Resvg(themed, {
    fitTo: { mode: "width", value: width },
    // Light Mocha ink vanishes on white.
    background: opaque ? MOCHA.base : undefined,
    font: {
      fontFiles: [font(400), font(700)],
      loadSystemFonts: false,
      defaultFontFamily: "Caveat",
    },
  })
    .render()
    .asPng();
}
