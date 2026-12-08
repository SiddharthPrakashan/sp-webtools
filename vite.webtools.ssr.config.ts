import path from "node:path";

import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

import { fromRoot } from "./vite.shared.ts";
import webtoolsConfig from "./vite.webtools.config.ts";

/**
 * SP WebTools build-time renderer. Bundles src/entry-server.tsx for Node into
 * .prerender/webtools/ (never deployed); scripts/prerender.mjs then injects
 * the rendered pages into the client build in dist-webtools/.
 *
 * Reuses the client config's root, env, aliases and `define`, but none of its
 * browser build options, HTML inputs, chunk splitting or dev-server plugins.
 */
const root = webtoolsConfig.root ?? fromRoot();
const outDir = fromRoot(".prerender/webtools");
const clientInput = webtoolsConfig.build?.rollupOptions?.input;

/**
 * Writes the HTML entries of the client config to `entries.json`, so the
 * prerender script can check that every entry is prerendered exactly once.
 */
function htmlEntriesManifest(): Plugin {
  return {
    name: "sp:html-entries-manifest",
    generateBundle() {
      if (!clientInput || typeof clientInput !== "object") {
        return this.error("Client config has no HTML input map.");
      }
      const entries = Object.values(clientInput).map((file) =>
        path.relative(root, file).split(path.sep).join("/"),
      );
      this.emitFile({
        type: "asset",
        fileName: "entries.json",
        source: JSON.stringify(entries, null, 2),
      });
    },
  };
}

export default defineConfig({
  root,
  mode: "production",
  envDir: webtoolsConfig.envDir,
  cacheDir: fromRoot("node_modules/.vite/webtools-ssr"),
  publicDir: false,
  define: webtoolsConfig.define,
  resolve: webtoolsConfig.resolve,
  plugins: [react(), htmlEntriesManifest()],
  build: {
    ssr: fromRoot("src/entry-server.tsx"),
    outDir,
    emptyOutDir: true,
    copyPublicDir: false,
    sourcemap: false,
    minify: false,
    rolldownOptions: {
      output: {
        format: "es",
        entryFileNames: "entry-server.mjs",
        chunkFileNames: "chunks/[name]-[hash].mjs",
      },
    },
  },
});
