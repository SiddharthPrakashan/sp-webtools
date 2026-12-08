import { StrictMode, type ReactNode } from "react";

/**
 * Wraps a page's root component in the providers every page shares. Used by
 * both the browser (mount-page.tsx) and the build-time prerenderer
 * (src/entry-server.tsx), so the server markup and the browser's first render
 * are built from the same tree. Keep it free of browser-only code.
 */
export function createPageTree(app: ReactNode) {
  return <StrictMode>{app}</StrictMode>;
}
