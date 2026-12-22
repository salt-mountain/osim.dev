import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { heroSchema } from "./lib/post-hero";

const blog = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    description: z.string().optional(),
    // Top-of-post image; link-preview card. No fallback between them.
    hero: heroSchema.optional(),
    ogImage: z.object({ src: z.string(), alt: z.string() }).optional(),
    linkedin: z.url().optional(),
    comments: z.boolean().optional(),
  }),
});

export const collections = { blog };
