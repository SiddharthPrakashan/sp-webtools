/**
 * Build-time renderer for SP WebTools (see vite.webtools.ssr.config.ts and
 * scripts/prerender.mjs). Runs in Node during `pnpm build:webtools`, never in
 * the browser, and never at request time.
 *
 * Each built HTML file maps to the same root component its browser entry
 * mounts, wrapped by the same createPageTree(), so React can hydrate the
 * markup without mismatches.
 */
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";

import { createPageTree } from "@lib/page-tree";
import IgFollowersCheckApp from "@ig-followers-check/App";
import SiteApp from "@site/App";

interface PrerenderPage {
  /**
   * The `data-page` value on the HTML entry's root element. The browser entry
   * reads it to pick the page, so it must match what is rendered here.
   */
  dataPage?: string;
  app: ReactNode;
}

const sitePage = (dataPage: string): PrerenderPage => ({
  dataPage,
  app: <SiteApp page={dataPage} />,
});

/** Keyed by HTML file, relative to the output folder. */
const pages: Record<string, PrerenderPage> = {
  "index.html": sitePage("home"),
  "about-us/index.html": sitePage("about-us"),
  "privacy-policy/index.html": sitePage("privacy-policy"),
  "terms-and-conditions/index.html": sitePage("terms-and-conditions"),
  "contact-us/index.html": sitePage("contact-us"),
  "credits/index.html": sitePage("credits"),
  "404.html": sitePage("not-found"),
  "ig-followers-check/index.html": { app: <IgFollowersCheckApp /> },
};

export interface RenderedPage {
  file: string;
  dataPage?: string;
  html: string;
}

export function renderPages(): RenderedPage[] {
  return Object.entries(pages).map(([file, { dataPage, app }]) => ({
    file,
    dataPage,
    html: renderToString(createPageTree(app)),
  }));
}
