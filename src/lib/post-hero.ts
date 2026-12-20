import { readFileSync } from "node:fs";
import { heroDiagram } from "./feed-html";

/** A post's hero SVG markup, or null for other heroes. */
export function heroSvg(
  post: Parameters<typeof heroDiagram>[0],
): string | null {
  const hero = heroDiagram(post);
  return hero && readFileSync(hero.file, "utf8").trim();
}
