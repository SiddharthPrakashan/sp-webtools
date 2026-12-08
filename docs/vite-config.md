
Reuse the existing React + Vite multipage application (MPA), create a separate landing page, and deploy it to siddharthprakashan.com while keeping the Web Tools application at spwebtools.com.

share the footer, styling, navigation components and SEO utilities without duplicating code.

use separate Vite configurations to build only the required pages.
vite.root.config.ts and vite.webtools.config.ts

| Setting          | Root Website             | Web Tools                         |
| ---------------- | ------------------------ | --------------------------------- |
| Repository       | Same repo                | Same repo                         |
| Build command    | `pnpm build:root`        | `pnpm build:webtools`             |
| Output directory | `dist-root`              | `dist-webtools`                   |
| Custom domain    | `siddharthprakashan.com` | `spwebtools.com` |


```
{
  "scripts": {
    "build:root": "vite build --config vite.root.config.ts",
    "build:webtools": "pnpm build:webtools:client && pnpm build:webtools:ssr && pnpm build:webtools:prerender"
  }
}
```

## Static site generation (SP WebTools)

`pnpm build:webtools` prerenders every page so the HTML contains the real content, then React hydrates it in the browser. Hosting stays fully static.

1. `build:webtools:client`: normal client build (`vite.webtools.config.ts`) into `dist-webtools/`.
2. `build:webtools:ssr`: `vite.webtools.ssr.config.ts` bundles `src/entry-server.tsx` for Node into `.prerender/webtools/` (git-ignored, never deployed), plus `entries.json` listing the client HTML inputs.
3. `build:webtools:prerender`: `scripts/prerender.mjs` renders each page and replaces `<!--app-html-->` inside `<div id="root">` of the built HTML, adding `data-prerendered="true"`.

The browser entries call `mountPage()` (`src/shared/lib/mount-page.tsx`), which hydrates prerendered roots and uses `createRoot` otherwise (dev server). Both sides wrap the page with `createPageTree()` (`src/shared/lib/page-tree.tsx`).

The build fails if an HTML input has no mapping in `src/entry-server.tsx` (or vice versa), if a root lacks exactly one placeholder, if `data-page` differs from the mapping, or if a page renders empty.

Rules for code rendered at build time:

- No `window`, `document`, storage or `matchMedia` during render or at module scope; use effects and event handlers.
- The first browser render must match the prerendered HTML: no persisted settings, dates or browser checks in initial markup. `useSyncExternalStore` needs a server snapshot.
- The site settings store uses `skipHydration`; `useApplyTheme()` restores it after hydration. The pre-paint theme script still sets `.dark` on `<html>`.
- The current page path for the navbar is passed to `Layout` (`currentPath`), not read from `window.location`.

The root website is not prerendered.

