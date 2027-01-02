import { cpSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig, type Plugin, type UserConfig } from "vite";
import react from "@vitejs/plugin-react";
import mkcert from "vite-plugin-mkcert";
import { VitePWA } from "vite-plugin-pwa";
import tailwindcss from "@tailwindcss/vite";

/** Absolute path of the repository root. */
export const repoRoot = path.dirname(fileURLToPath(import.meta.url));

export const fromRoot = (...segments: string[]) =>
  path.resolve(repoRoot, ...segments);

const pkg = JSON.parse(readFileSync(fromRoot("package.json"), "utf-8")) as {
  version: string;
};

/**
 * Makes files from the shared `public/` folder available to a site that uses
 * a different `publicDir`. Serves them in dev and copies them on build, so
 * brand assets (logo, favicons) are not duplicated across sites.
 */
export function sharedPublicFiles(entries: string[]): Plugin {
  const source = fromRoot("public");
  let outDir = "";

  return {
    name: "sp:shared-public-files",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        const match = entries.some(
          (entry) => url === `/${entry}` || url.startsWith(`/${entry}/`),
        );
        if (match) {
          serveFile(req, path.join(source, decodeURIComponent(url)), source);
        }
        next();
      });
    },
    writeBundle() {
      for (const entry of entries) {
        cpSync(path.join(source, entry), path.join(outDir, entry), {
          recursive: true,
        });
      }
    },
  };
}

/** Rewrites a dev request to Vite's /@fs/ handler if it maps to a file. */
function serveFile(req: { url?: string }, file: string, base: string) {
  if (file.startsWith(base + path.sep) && existsSync(file)) {
    req.url = `/@fs/${file.replace(/\\/g, "/")}`;
  }
}

/**
 * Dev only: for sites whose Vite root is a subfolder, HTML entries reference
 * their script as `../src/...`, which the dev server would look up inside
 * that subfolder. Point it at the repo's src/ instead. Builds resolve it
 * natively.
 */
function repoSourceInDev(): Plugin {
  const source = `/@fs/${fromRoot("src").replace(/\\/g, "/")}/`;

  return {
    name: "sp:repo-source-in-dev",
    apply: "serve",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replaceAll('src="../src/', `src="${source}`),
    },
  };
}

/**
 * Sets the theme on <html> before first paint so pages don't flash the wrong
 * theme. Mirrors applyTheme() in src/shared/lib/theme.ts and reads the
 * Zustand store persisted under SETTINGS_STORAGE_KEY in
 * src/shared/stores/settings.ts; keep all three in sync.
 */
function themeScript(): Plugin {
  const code = `(function () {
  var t;
  try {
    var s = JSON.parse(localStorage.getItem("sp-webtools:settings") || "null");
    t = s && s.state && s.state.theme;
  } catch (e) {}
  if (t !== "light" && t !== "dark") {
    t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  var r = document.documentElement;
  if (t === "dark") r.classList.add("dark");
  r.style.colorScheme = t;
})();`;

  return {
    name: "sp:theme-script",
    transformIndexHtml: () => [
      { tag: "script", children: code, injectTo: "head-prepend" },
    ],
  };
}

/**
 * Dev and preview only: serves the site's `404.html` (with a 404 status) for
 * page requests that match no HTML entry, mirroring Cloudflare Pages in
 * production. Without it, Vite falls back to the home page or a blank 404.
 * Requires `appType: "mpa"`. Missing assets still get a plain 404.
 */
function notFoundPage(): Plugin {
  type Next = (err?: unknown) => void;
  type Req = { method?: string; url?: string; headers: { accept?: string } };
  type Res = {
    statusCode: number;
    setHeader(name: string, value: string): void;
    end(body?: string): void;
  };

  /** True when this is a page navigation for an HTML file that doesn't exist. */
  const isMissingPage = (req: Req, root: string) => {
    if (req.method !== "GET" && req.method !== "HEAD") return false;
    if (!req.headers.accept?.includes("text/html")) return false;
    let pathname: string;
    try {
      pathname = decodeURIComponent((req.url ?? "/").split(/[?#]/)[0]);
    } catch {
      return true;
    }
    // Vite's MPA fallback has already rewritten existing pages to *.html.
    const file = path.join(root, pathname);
    return !(
      pathname.endsWith(".html") &&
      file.startsWith(root + path.sep) &&
      existsSync(file)
    );
  };

  /**
   * Like Cloudflare Pages, redirects `/page` to `/page/` when that folder has
   * an index.html. Returns true if it responded.
   */
  const redirectToFolder = (req: Req, res: Res, root: string) => {
    const [pathname, query = ""] = (req.url ?? "/").split(/\?(.*)/s);
    if (pathname.endsWith("/") || pathname.endsWith(".html")) return false;
    let file: string;
    try {
      file = path.join(root, decodeURIComponent(pathname), "index.html");
    } catch {
      return false;
    }
    if (!file.startsWith(root + path.sep) || !existsSync(file)) return false;
    res.statusCode = 308;
    res.setHeader("Location", `${pathname}/${query && `?${query}`}`);
    res.end();
    return true;
  };

  const respond = (req: Req, res: Res, html: string) => {
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.end(req.method === "HEAD" ? undefined : html);
  };

  return {
    name: "sp:not-found-page",
    configureServer(server) {
      const root = path.resolve(server.config.root);
      // Returned hook runs after Vite's static and HTML fallback middlewares.
      return () => {
        server.middlewares.use(async (req: Req, res: Res, next: Next) => {
          if (!isMissingPage(req, root)) return next();
          if (redirectToFolder(req, res, root)) return;
          try {
            const html = readFileSync(path.join(root, "404.html"), "utf-8");
            respond(
              req,
              res,
              await server.transformIndexHtml("/404.html", html),
            );
          } catch (err) {
            next(err);
          }
        });
      };
    },
    configurePreviewServer(server) {
      const root = path.resolve(server.config.root);
      const outDir = path.resolve(root, server.config.build.outDir);
      return () => {
        server.middlewares.use((req: Req, res: Res, next: Next) => {
          const file = path.join(outDir, "404.html");
          if (!isMissingPage(req, outDir)) return next();
          if (redirectToFolder(req, res, outDir)) return;
          if (!existsSync(file)) return next();
          respond(req, res, readFileSync(file, "utf-8"));
        });
      };
    },
  };
}

/**
 * Brand icons from `public/assets/` that every utility precaches so the tab
 * icon, navbar logo and install icons work offline. Their names are not
 * hashed, so Workbox stores a content revision for each: a changed icon is
 * downloaded again by the next build's service worker. Keep in sync with the
 * icons referenced by the utility HTML entries and manifests.
 */
const pwaIcons = [
  "assets/favicon.ico",
  "assets/favicon-16x16.png",
  "assets/favicon-32x32.png",
  "assets/apple-touch-icon.png",
  "assets/android-chrome-192x192.png",
  "assets/android-chrome-512x512.png",
];

/**
 * Makes a utility an installable PWA (docs/pwa.md). Generates a Workbox
 * service worker at `/<utility>/sw.js`, scoped to `/<utility>/`, that
 * precaches the utility page, the scripts and styles its built HTML
 * references and the shared brand icons (`pwaIcons`), and caches other build
 * scripts and styles on first use.
 *
 * The web manifest is a static file (`public/<utility>/manifest.webmanifest`)
 * linked from the utility's HTML entry, and the page registers the worker
 * with `registerSW()` from `@lib/registerSW`. The plugin injects nothing into
 * HTML, so other pages never get this utility's manifest or service worker.
 */
export function utilityPwa(utility: string, outDir: string): Plugin[] {
  const scope = `/${utility}/`;

  return VitePWA({
    strategies: "generateSW",
    registerType: "autoUpdate",
    injectRegister: false,
    manifest: false,
    includeManifestIcons: false,
    filename: `${utility}/sw.js`,
    scope,
    workbox: {
      // Cache names start with the utility name, and cleanup only touches
      // this worker's own precaches (Workbox matches the registration scope).
      cacheId: utility,
      cleanupOutdatedCaches: true,
      clientsClaim: true,
      skipWaiting: true,
      globPatterns: [
        `${utility}/index.html`,
        `${utility}/manifest.webmanifest`,
        ...pwaIcons,
      ],
      // The plugin's default treats everything in assets/ as hashed (no
      // revision). Only Vite's scripts and styles are; the icons need one.
      dontCacheBustURLsMatching: /^assets\/.+\.(?:js|css)$/,
      manifestTransforms: [
        (entries) => {
          // Workbox lists files relative to the build folder; the worker
          // resolves URLs against its own location, so make them absolute.
          // Serve the page from its clean URL, as Cloudflare Pages does.
          const manifest = entries.map((entry) => ({
            ...entry,
            url:
              entry.url === `${utility}/index.html` ? scope : `/${entry.url}`,
          }));
          // Hashed scripts, styles and preloads referenced by the page.
          const html = readFileSync(
            path.join(outDir, utility, "index.html"),
            "utf-8",
          );
          const assets = new Set(
            [
              ...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g),
            ].map((match) => match[1]),
          );
          for (const url of assets) {
            manifest.push({ url, revision: null, size: 0 });
          }
          return { manifest };
        },
      ],
      navigateFallback: scope,
      navigateFallbackAllowlist: [new RegExp(`^${scope}`)],
      runtimeCaching: [
        {
          // Hashed scripts and styles the page loads later (lazy chunks). Brand
          // images in /assets/ are not hashed, so they are left to the network.
          // Never user data: files are processed in memory and results are
          // stored in IndexedDB, not fetched.
          urlPattern: ({ url, sameOrigin }) =>
            sameOrigin && /^\/assets\/.+\.(?:js|css)$/.test(url.pathname),
          handler: "CacheFirst",
          options: {
            cacheName: `${utility}-assets`,
            expiration: { maxEntries: 100 },
          },
        },
      ],
    },
  });
}

interface SiteConfigOptions {
  /** Folder containing the site's HTML entries. */
  root: string;
  /** Build output folder. */
  outDir: string;
  /** Static files copied as-is to the output. */
  publicDir: string;
  /** HTML entries, keyed by chunk name. */
  input: Record<string, string>;
  devPort: number;
  previewPort: number;
  plugins?: Plugin[];
}

/** Config shared by every site built from this repo. */
export function createSiteConfig(options: SiteConfigOptions): UserConfig {
  return defineConfig({
    root: options.root,
    // Multi-page app: no SPA fallback to index.html. Unknown URLs get the
    // 404 page (Cloudflare Pages in production, notFoundPage() locally).
    appType: "mpa",
    publicDir: options.publicDir,
    envDir: repoRoot,
    cacheDir: fromRoot("node_modules/.vite", path.basename(options.outDir)),
    plugins: [
      mkcert(),
      react(),
      tailwindcss(),
      themeScript(),
      notFoundPage(),
      ...(path.resolve(options.root) === repoRoot ? [] : [repoSourceInDev()]),
      ...(options.plugins ?? []),
    ],
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    resolve: {
      alias: {
        "@": fromRoot("src"),

        // Shared resources
        "@shared": fromRoot("src/shared"),
        "@components": fromRoot("src/shared/components"),
        "@ui": fromRoot("src/shared/components/ui"),
        "@config": fromRoot("src/shared/config"),
        "@hooks": fromRoot("src/shared/hooks"),
        "@lib": fromRoot("src/shared/lib"),
        "@styles": fromRoot("src/shared/styles"),

        // Individual applications
        "@apps": fromRoot("src/apps"),
        "@site": fromRoot("src/apps/site"),
        "@root": fromRoot("src/apps/root"),
        "@ig-followers-check": fromRoot("src/apps/ig-followers-check"),
        "@temp-phonebook": fromRoot("src/apps/temp-phonebook"),
      },
    },

    server: {
      host: "0.0.0.0",
      port: options.devPort,
      strictPort: true,
    },

    preview: {
      host: "0.0.0.0",
      port: options.previewPort,
      strictPort: true,
    },

    build: {
      outDir: options.outDir,
      emptyOutDir: true,
      sourcemap: false,

      rollupOptions: {
        input: options.input,

        // Give shared chunks stable, meaningful names instead of letting the
        // bundler name them after whichever module it happens to see first.
        // minShareCount keeps code used by a single page (for example AG Grid
        // on a utility page) out of the chunks every page loads.
        output: {
          codeSplitting: {
            groups: [
              {
                name: "vendor",
                test: /[\\/]node_modules[\\/](?!\.pnpm|dexie)/,
                minShareCount: 2,
                priority: 1,
              },
              {
                // Shared by utilities but not by site pages, so keep it out of
                // the vendor chunk. The lower priority leaves React in vendor.
                name: "dexie",
                test: /[\\/]node_modules[\\/]dexie/,
                minShareCount: 2,
              },
              {
                name: "shared",
                test: /[\\/]src[\\/]shared[\\/]/,
                minShareCount: 2,
              },
            ],
          },
        },
      },
    },
  });
}
