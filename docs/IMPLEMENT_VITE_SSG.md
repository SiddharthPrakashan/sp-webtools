# Implement build-time static generation and React hydration

## Objective

Implement static site generation (SSG) for SP WebTools (`https://spwebtools.com/`), using the existing React + Vite multi-page application (MPA). Generate meaningful, populated HTML for every public page at build time and hydrate it in the browser so all existing React functionality continues to work.

Use Vite's native SSR build support and React's server-rendering APIs. Do not migrate to Next.js, Astro, a SPA router, or another framework. Production must remain a static Cloudflare Pages deployment; no Node.js server, Workers, or request-time SSR should be required.

## Existing architecture and constraints

- The repository uses `vite.shared.ts` and a site-specific Vite configuration created through `createSiteConfig()`.
- The WebTools site uses the repository root as its Vite root, `public/` for public assets, and `dist-webtools/` as its deployment output.
- The configuration uses `appType: "mpa"`, explicit HTML inputs, React, Tailwind CSS, path aliases, a pre-paint theme script, custom 404 handling, and shared/vendor chunk splitting.
- Other site configurations may reuse `vite.shared.ts`. Do not break or unnecessarily change their build behavior.
- Retain existing SEO metadata, canonical URLs, Open Graph tags, favicons, styles, accessibility, navigation, and page layouts.
- Retain browser-local Instagram ZIP processing, follower data, tags, filters, sorting, persistence, and privacy guarantees. Never send user data to a server or include it in static build output.
- Use the installed package versions and existing coding conventions. Do not upgrade dependencies or introduce an SSG framework unless an actual blocker requires it and is reported first.

## Scope

Prerender all current WebTools HTML entries:

| Entry | Output file |
| --- | --- |
| Home | `index.html` |
| About Us | `about-us/index.html` |
| Privacy Policy | `privacy-policy/index.html` |
| Terms and Conditions | `terms-and-conditions/index.html` |
| Contact Us | `contact-us/index.html` |
| Credits | `credits/index.html` |
| Not Found | `404.html` |
| Instagram Followers Check | `ig-followers-check/index.html` |

The Instagram tool's initial upload interface, public descriptions, instructions, and FAQs should appear in the static HTML wherever those elements already exist. Uploaded files, personalized results, AG Grid data, and persisted browser state must be loaded or processed only in the browser. Do not invent new content or alter the tool's UX just to implement SSG.

## Target build flow

```text
Existing Vite client build
  -> dist-webtools/ (HTML templates, JS, CSS, public assets)

Separate Vite SSR build
  -> .prerender/webtools/ (temporary Node-compatible renderer)

Node prerender script
  -> render each page using React
  -> inject markup into corresponding built HTML file
  -> dist-webtools/ (final deployable static site)

Browser
  -> display static HTML immediately
  -> hydrate existing React markup
  -> restore browser-local state and enable interactions
```

Normal Vite development should continue using client-side rendering and HMR. Production and preview should hydrate the generated markup.

## Implementation instructions

### 1. Inspect the repository before editing

Locate the real site-specific Vite config, package scripts, HTML templates, React entry points, page components, shared providers, styles, Zustand stores, AG Grid imports, browser-only initialization, and PWA/service worker build process (if present).

The filenames and import paths below are illustrative. Adapt them to the actual repository rather than introducing duplicate page components or assuming a particular file layout. Confirm the installed Vite and React versions before selecting version-specific options.

### 2. Preserve the existing client build

Keep the existing WebTools Vite configuration, including its HTML input mapping, output directory, path aliases, asset handling, theme script, and MPA/404 behavior. Continue to use Vite to generate the production HTML templates and hashed client assets.

Avoid changing shared configuration unless necessary. If the installed Vite version uses `rolldownOptions` (Vite 8), use that option for new SSR configuration. For older Rollup-based Vite versions use `rollupOptions`. Do not undertake an unrelated client-config migration.

### 3. Add a dedicated SSR build configuration

Create a separate site-specific SSR Vite configuration, for example `vite.webtools.ssr.config.ts`. Reuse the existing site's resolved settings where appropriate (aliases, env directory, React plugin, compile-time definitions), but replace its client-specific build options.

Example for Vite 8, assuming the existing client config exports a plain `UserConfig` object:

```ts
import { defineConfig } from "vite";
import webtoolsConfig from "./vite.webtools.config";
import { fromRoot } from "./vite.shared";

export default defineConfig({
  ...webtoolsConfig,
  build: {
    ssr: fromRoot("src/entry-server.tsx"),
    outDir: fromRoot(".prerender/webtools"),
    emptyOutDir: true,
    copyPublicDir: false,
    sourcemap: false,
    rolldownOptions: {
      output: {
        format: "es",
        entryFileNames: "entry-server.mjs",
        chunkFileNames: "chunks/[name]-[hash].mjs",
      },
    },
  },
});
```

Important:

- Do not reuse the client HTML input mapping or browser chunk-splitting rules in the SSR build.
- The SSR output must not overwrite `dist-webtools/` or be deployed publicly.
- If existing plugins are client-only, incompatible with SSR, or have build side effects, exclude or adapt them in the SSR configuration. Keep required React, alias, and environment handling intact.
- If a dependency fails because of SSR externalization, ESM/CJS interoperability, CSS imports, or untransformed assets, inspect the failing import chain. Apply a targeted `ssr.noExternal` configuration or separate browser-only imports as appropriate. Avoid blanket dependency bundling unless justified.
- Ensure any styles required by the pages remain included in the client build; SSR CSS processing is not a substitute for the client CSS output.

### 4. Share the initial React tree between server and client

Extract or reuse a helper that creates the same component tree for both environments, including any existing providers, layout wrappers, and error boundaries.

Example `src/shared/lib/page-tree.tsx`:

```tsx
import { StrictMode, type ComponentType } from "react";

export function createPageTree(Page: ComponentType) {
  return (
    <StrictMode>
      <Page />
    </StrictMode>
  );
}
```

This is a minimal example. Preserve existing providers and their initialization order. If different pages use different wrappers, share each page's actual root component rather than forcing a single wrapper that changes behavior. The server-rendered tree and the browser's first render must be equivalent.

### 5. Add a server rendering entry point

Create `src/entry-server.tsx` (or an equivalent site-specific module). Import the actual React page components, not client entry modules that immediately access `document` or mount a root.

Define a mapping from built HTML file paths to their React page components. Prefer a single source of truth for page registration if it fits the existing project without unnecessary refactoring. At minimum, validate that every configured WebTools HTML input has exactly one prerender mapping.

Illustrative implementation:

```tsx
import { renderToString } from "react-dom/server";
import type { ComponentType } from "react";
import { createPageTree } from "@lib/page-tree";

// Import the existing page components using their real repository paths.
// HomePage, AboutUsPage, PrivacyPolicyPage, TermsAndConditionsPage,
// ContactUsPage, CreditsPage, NotFoundPage, IgFollowersCheck.

const pages = {
  "index.html": HomePage,
  "about-us/index.html": AboutUsPage,
  "privacy-policy/index.html": PrivacyPolicyPage,
  "terms-and-conditions/index.html": TermsAndConditionsPage,
  "contact-us/index.html": ContactUsPage,
  "credits/index.html": CreditsPage,
  "404.html": NotFoundPage,
  "ig-followers-check/index.html": IgFollowersCheck,
} satisfies Record<string, ComponentType>;

export function renderPages() {
  return Object.entries(pages).map(([file, Page]) => ({
    file,
    html: renderToString(createPageTree(Page)),
  }));
}
```

Use `renderToString()` for synchronous initial page content. Do **not** use `renderToStaticMarkup()`, since its output is not intended to be hydrated.

If important public content suspends or relies on asynchronous data, resolve it during the build and pass matching initial data to the client, or use the React 19 `react-dom/static` `prerender()` API if supported by the installed version. Do not silently prerender only a Suspense loading fallback for meaningful page content.

If a page needs route information during render, pass a deterministic page-specific route/context to the server and the browser rather than accessing `window.location` during the build.

### 6. Add a reusable browser mount/hydrate helper

Create `src/shared/lib/mount-page.tsx` (or reuse the existing root initializer):

```tsx
import type { ComponentType } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { createPageTree } from "./page-tree";

export function mountPage(Page: ComponentType) {
  const container = document.getElementById("root");

  if (!container) {
    throw new Error("Root element not found.");
  }

  const app = createPageTree(Page);

  if (container.hasAttribute("data-prerendered")) {
    return hydrateRoot(container, app);
  }

  const root = createRoot(container);
  root.render(app);
  return root;
}
```

Update each of the eight existing browser entry modules to use this helper (or equivalent logic). Retain the existing CSS imports and browser-specific initialization. Do not call `createRoot()` on prerendered markup, since that replaces the static content instead of hydrating it.

Use an explicit prerender marker instead of relying only on `hasChildNodes()`, since development templates may already contain placeholder comments or whitespace.

### 7. Add a consistent HTML injection placeholder

Update every WebTools HTML template to contain exactly one marker inside its React root:

```html
<div id="root"><!--app-html--></div>
```

Keep existing document heads, metadata, script references, and other markup unchanged. If the existing root has additional attributes, preserve them when implementing the injection.

After prerendering, the built HTML should have this general shape:

```html
<div id="root" data-prerendered="true">
  <!-- Actual React-rendered page markup, not a placeholder -->
</div>
```

### 8. Add the post-build prerender script

Create `scripts/prerender.mjs` or an equivalent Node script. Import the compiled SSR entry, render all pages, then inject the resulting markup into the already-built client HTML files. Never regenerate the full document or replace Vite's hashed JS/CSS references.

Example for the exact root placeholder shown above:

```js
import { readFile, writeFile } from "node:fs/promises";

process.env.NODE_ENV ??= "production";

const { renderPages } = await import(
  "../.prerender/webtools/entry-server.mjs"
);

const outDir = new URL("../dist-webtools/", import.meta.url);
const placeholder = '<div id="root"><!--app-html--></div>';

async function prerender() {
  const pages = await renderPages();
  const seen = new Set();

  if (!pages.length) {
    throw new Error("No pages registered for prerendering.");
  }

  for (const { file, html } of pages) {
    if (seen.has(file)) {
      throw new Error(`Duplicate prerender entry: ${file}`);
    }
    seen.add(file);

    if (typeof html !== "string" || !html.trim()) {
      throw new Error(`Empty prerender output for ${file}`);
    }

    const filePath = new URL(file, outDir);
    const template = await readFile(filePath, "utf8");

    if (template.split(placeholder).length !== 2) {
      throw new Error(
        `Expected exactly one prerender placeholder in ${file}`,
      );
    }

    const output = template.replace(
      placeholder,
      () => `<div id="root" data-prerendered="true">${html}</div>`,
    );

    await writeFile(filePath, output, "utf8");
    console.log(`[SSG] Generated ${file}`);
  }

  console.log(`[SSG] Successfully generated ${pages.length} pages.`);
}

prerender().catch((error) => {
  console.error("[SSG] Prerendering failed:", error);
  process.exitCode = 1;
});
```

Adapt the injection to the real root attributes and actual output of the Vite build. Check that the marker survives HTML transformations. If an existing HTML processing plugin removes comments, use an appropriate preserved marker instead. Use a replacement callback so dollar-sign sequences in rendered HTML are not interpreted as string replacement tokens.

Add a coverage check comparing prerendered files to the configured WebTools HTML entries, including any future added pages. Fail the build for missing pages, duplicate mappings, missing files, missing/duplicate markers, or failed rendering. Do not silently deploy empty client-only HTML as a fallback. A minimal non-empty check alone is insufficient to establish content quality; verify meaningful page content separately.

### 9. Update the existing package scripts

Integrate the steps into the existing WebTools production command so local and Cloudflare builds both use SSG automatically. Example (adjust config filenames):

```json
{
  "scripts": {
    "build:webtools:client": "vite build --config vite.webtools.config.ts",
    "build:webtools:ssr": "vite build --config vite.webtools.ssr.config.ts",
    "build:webtools:prerender": "node scripts/prerender.mjs",
    "build:webtools": "pnpm run build:webtools:client && pnpm run build:webtools:ssr && pnpm run build:webtools:prerender"
  }
}
```

Preserve the existing development, preview, lint, typecheck, and other site scripts. If an existing production script performs typechecking or additional asset generation, preserve those steps in the correct order.

Add `.prerender/` to `.gitignore`. Keep temporary build files out of the production deployment.

## SSR compatibility requirements

### Browser-only APIs and initialization

Audit both module-scope code and render-time code for `window`, `document`, browser storage, `indexedDB`, `matchMedia`, file APIs, browser navigation, and other DOM-dependent APIs. Node.js may expose some similarly named globals; do not assume they behave like a browser.

Move browser initialization into effects, event handlers, or appropriate guarded client-only modules. `useEffect()` does not run during server rendering. Initial state must be deterministic and match the browser's initial render before effects execute.

Use `import.meta.env.SSR` or a browser-environment guard where appropriate for side effects, but do not use it to produce different initial JSX on the server and client. A guard around JSX alone will not fix a dependency that crashes at import time.

### Zustand and browser persistence

Audit all persisted stores, especially the settings store under `sp-webtools:settings` and any follower-data stores. If immediate restoration of local state changes initial markup, use Zustand's `skipHydration: true` option and explicitly restore persisted data after React hydration using `store.persist.rehydrate()` in an effect.

Ensure storage adapters do not access browser-only APIs at module evaluation time in Node. Check for existing hydration helpers before adding another one. Account for stores whose persistence API is not available in the server environment; only invoke rehydration in the browser. Preserve storage keys, schemas, migrations, and existing values. Avoid clearing, overwriting, or prematurely saving default state before persistence restoration finishes. Handle asynchronous storage and initialization errors appropriately.

### AG Grid and browser-only dependencies

Prerender the initial tool UI. Keep personalized results and browser-only dependencies outside the initial SSR render when necessary. If a dependency is unsafe even at import time, load it through a dynamic import behind a client-only boundary.

Example boundary:

```tsx
import { useEffect, useState, type ReactNode } from "react";

export function ClientOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? children : fallback;
}
```

Example usage (adapt to the actual grid's exports and props):

```tsx
const FollowersGrid = lazy(() => import("./FollowersGrid"));

<ClientOnly>
  <Suspense fallback={<p>Loading results...</p>}>
    <FollowersGrid />
  </Suspense>
</ClientOnly>
```

Import `lazy` and `Suspense` from React. Only render the grid when relevant follower data exists. Keep the fallback identical on the server and first client render. Do not wrap the entire page in `ClientOnly` or otherwise hide meaningful public content from the build.

### Theme handling

Retain the existing `themeScript()` plugin that applies the persisted or system theme to `<html>` before first paint. The script runs in the browser, outside the hydrated React root. It should remain in the client-generated HTML, not be executed by the Node renderer.

Ensure theme-dependent React markup (e.g. a theme toggle icon) matches on the server and the client's first render. Prefer CSS dark-mode styling for pre-paint appearance and synchronize theme-dependent state after hydration. Preserve the existing localStorage key and theme semantics.

### Hydration correctness

Avoid nondeterministic or environment-dependent initial markup, including random IDs, timestamps, locale/time-zone-dependent formatting, screen sizes, persisted settings, and browser-specific conditional content. Prefer `useId()` for generated React IDs and consistent deterministic defaults or explicitly serialized initial data when needed.

Check invalid HTML nesting and differences in provider state, conditional wrappers, and Suspense boundaries. Do not suppress hydration warnings or force a client rerender as a substitute for fixing mismatches.

Keep existing third-party scripts, analytics, and ads browser-only where required. Do not run third-party ad code or analytics during prerendering, and do not change ad placements, privacy behavior, or consent handling as part of this task.

## Cloudflare Pages and PWA

Cloudflare Pages settings should remain:

- Build command: `pnpm run build:webtools`
- Build output directory: `dist-webtools`
- Runtime: static hosting only

Preserve directory URLs, existing redirects, public files, and the custom `404.html` with actual HTTP 404 status for missing pages. Verify both trailing-slash behavior and unknown routes.

If a service worker or PWA build step precaches HTML using revision hashes, make sure final HTML revision calculation happens **after** prerendering. Inspect the current precache strategy before changing it. Verify updates do not continue serving an outdated client-only app shell.

## Validation and acceptance criteria

Run the project's existing typecheck, lint, tests, and production build scripts where available. Use the actual configured package manager. Fix errors introduced by this implementation; report unrelated pre-existing failures without making broad unrelated changes.

- [ ] `pnpm run build:webtools` completes successfully and prerenders all eight current entries.
- [ ] The output directory contains only deployable assets; SSR artifacts remain outside it.
- [ ] Built HTML contains populated React roots, the prerender marker, meaningful page-specific text/headings, and correct existing metadata and asset references.
- [ ] All configured HTML entries are validated against prerender coverage.
- [ ] Preview serves all pages and their CSS/JS/assets correctly. View Page Source contains the actual page content without waiting for JavaScript.
- [ ] With JavaScript disabled, public content, normal anchor navigation, and instructions remain visible; interactive React features are not expected to work.
- [ ] With JavaScript enabled, all prerendered roots hydrate without hydration mismatch errors or unnecessary client remounting.
- [ ] The development server still supports normal client rendering and HMR.
- [ ] Instagram ZIP upload, local processing, grid functionality, tags, filters, sorting, and persistence continue to work as before.
- [ ] Test hydration both with empty browser storage and with previously persisted settings/follower records. Confirm no user data is lost.
- [ ] Light/dark/system themes remain correct without introducing a flash or mismatch.
- [ ] Unknown URLs return the custom 404 page with a 404 status.
- [ ] Other site builds that share `vite.shared.ts` are unaffected.
- [ ] PWA installation, cache behavior, and updates remain correct if applicable.

Use the existing browser automation setup if available to check console errors and interactions. Otherwise perform the checks that are possible and explicitly identify those that still require manual testing. Do not claim a check passed unless it was actually performed.

## Deliverables

Implement the changes in the repository, not merely a proposal. Keep the diff focused on SSG and hydration. Provide a concise completion report listing modified/new files, the final build command, validation results, and any remaining SSR compatibility or deployment issues.

## Motivation and limitations

The purpose is to make the site's existing public content available in the initial HTML for users, search crawlers, and other consumers, while retaining the React experience and static hosting. This can improve content discoverability and initial rendering, but it does not guarantee better search rankings, performance scores, or Google AdSense approval. Original content quality and ad placement compliance remain separate concerns.

The approach is based on the supplied Vite configuration; exact component paths, package versions, provider setup, and SSR compatibility must be verified against the actual repository.

## Official references

- Vite SSR: https://vite.dev/guide/ssr.html
- React `renderToString`: https://react.dev/reference/react-dom/server/renderToString
- React `hydrateRoot`: https://react.dev/reference/react-dom/client/hydrateRoot
- React static `prerender`: https://react.dev/reference/react-dom/static/prerender
- Zustand persist: https://zustand.docs.pmnd.rs/middlewares/persist
