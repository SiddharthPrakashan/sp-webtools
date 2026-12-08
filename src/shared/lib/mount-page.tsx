import type { ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";

import { createPageTree } from "@lib/page-tree";

/**
 * Renders a page into its root element. Production builds prerender the
 * markup (scripts/prerender.mjs marks the root with `data-prerendered`), so
 * React hydrates it instead of replacing it. In dev the root only holds the
 * `<!--app-html-->` placeholder and the page is rendered on the client.
 */
export function mountPage(container: HTMLElement | null, app: ReactNode) {
  if (!container) {
    throw new Error("Root element not found.");
  }

  const tree = createPageTree(app);

  if (container.hasAttribute("data-prerendered")) {
    return hydrateRoot(container, tree);
  }

  const root = createRoot(container);
  root.render(tree);
  return root;
}
