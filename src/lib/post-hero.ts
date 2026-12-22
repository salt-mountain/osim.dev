import { readFileSync } from "node:fs";
import { heroDiagram } from "./feed-html";
import { z } from "astro/zod";

// Optional looping video; src is its still.
export const heroSchema = z
  .object({ src: z.string(), alt: z.string(), video: z.string().optional() })
  // SVG heroes are inlined, which drops video.
  .refine((hero) => !hero.video || !hero.src.endsWith(".svg"), {
    message: "A hero video needs a raster src",
  });

/** A post's hero SVG markup, or null for other heroes. */
export function heroSvg(
  post: Parameters<typeof heroDiagram>[0],
): string | null {
  const hero = heroDiagram(post);
  return hero && readFileSync(hero.file, "utf8").trim();
}
