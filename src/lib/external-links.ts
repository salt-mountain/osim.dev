import type { AstroIntegration } from "astro";

interface LinkNode {
  properties?: { href?: unknown };
}

interface VisitContext {
  setProperty(node: LinkNode, key: string, value: string): void;
}

// Other sites open in a new tab.
const plugin = {
  name: "external-links",
  element: {
    filter: ["a"],
    visit(node: LinkNode, ctx: VisitContext) {
      const href = node.properties?.href;
      if (typeof href !== "string" || !/^https?:\/\//i.test(href)) return;
      if (new URL(href).hostname === "osim.dev") return;
      ctx.setProperty(node, "target", "_blank");
      ctx.setProperty(node, "rel", "noopener noreferrer");
    },
  },
};

export function externalLinks(): AstroIntegration {
  return {
    name: "external-links",
    hooks: {
      "astro:config:setup": ({ config }) => {
        const options = config.markdown.processor.options as {
          hastPlugins?: unknown[];
        };
        options.hastPlugins?.push(plugin);
      },
    },
  };
}
