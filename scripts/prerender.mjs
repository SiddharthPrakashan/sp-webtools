// Injects build-time React markup into the SP WebTools client build.
//
// Runs after `vite build` (client, dist-webtools/) and the SSR build
// (.prerender/webtools/). For every HTML entry it renders the page with
// src/entry-server.tsx and puts the markup inside the entry's
// `<div id="root" ...><!--app-html--></div>`, marking the root with
// `data-prerendered` so the browser hydrates it (src/shared/lib/mount-page.tsx).
// Only the root's contents change; Vite's head, scripts and hashed asset
// references are kept as built.
//
// Fails the build on any missing, duplicate or empty page instead of
// deploying client-only HTML.

import { readFile, writeFile } from "node:fs/promises";

process.env.NODE_ENV ??= "production";

const ssrDir = new URL("../.prerender/webtools/", import.meta.url);
const outDir = new URL("../dist-webtools/", import.meta.url);

const PLACEHOLDER = "<!--app-html-->";
// The root element, with any attributes, wrapping exactly the placeholder.
const ROOT_PATTERN = /<div\s+id="root"([^>]*)><!--app-html--><\/div>/g;

/** Text with tags, comments and whitespace removed. */
const visibleText = (html) =>
  html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

async function prerender() {
  const { renderPages } = await import(
    new URL("entry-server.mjs", ssrDir).href
  );
  const expected = JSON.parse(
    await readFile(new URL("entries.json", ssrDir), "utf8"),
  );

  const pages = await renderPages();
  if (!pages.length) throw new Error("No pages registered for prerendering.");

  // Every configured HTML entry must be prerendered exactly once.
  const files = pages.map((page) => page.file);
  const duplicates = files.filter((file, i) => files.indexOf(file) !== i);
  const missing = expected.filter((file) => !files.includes(file));
  const unknown = files.filter((file) => !expected.includes(file));
  if (duplicates.length || missing.length || unknown.length) {
    throw new Error(
      [
        duplicates.length && `Duplicate prerender entries: ${duplicates}`,
        missing.length &&
          `HTML entries without a prerender mapping in src/entry-server.tsx: ${missing}`,
        unknown.length &&
          `Prerender entries that are not HTML inputs in vite.webtools.config.ts: ${unknown}`,
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  for (const { file, dataPage, html } of pages) {
    if (typeof html !== "string" || !visibleText(html)) {
      throw new Error(`Empty prerender output for ${file}`);
    }
    if (!html.includes("<h1")) {
      throw new Error(`Prerendered ${file} has no <h1> heading`);
    }

    const filePath = new URL(file, outDir);
    const template = await readFile(filePath, "utf8");

    const placeholders = template.split(PLACEHOLDER).length - 1;
    const roots = [...template.matchAll(ROOT_PATTERN)];
    if (placeholders !== 1 || roots.length !== 1) {
      throw new Error(
        `Expected exactly one <div id="root">${PLACEHOLDER}</div> in ${file}`,
      );
    }

    // The browser entry chooses the page from data-page; it must match.
    const attrs = roots[0][1];
    const templatePage = /\sdata-page="([^"]*)"/.exec(attrs)?.[1];
    if (templatePage !== dataPage) {
      throw new Error(
        `${file}: data-page="${templatePage ?? ""}" in the HTML but "${dataPage ?? ""}" in src/entry-server.tsx`,
      );
    }

    // Callback, so `$` sequences in the markup are inserted literally.
    const output = template.replace(
      ROOT_PATTERN,
      () => `<div id="root"${attrs} data-prerendered="true">${html}</div>`,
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
