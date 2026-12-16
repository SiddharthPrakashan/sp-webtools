import type { ReactNode } from "react";

import { Footer } from "@components/Footer";
import { Navbar } from "@components/Navbar";
import type { SiteChrome } from "@config/site";
import { useApplyTheme } from "@hooks/useTheme";

interface LayoutProps {
  site: SiteChrome;
  /**
   * URL path of the current page (for example "/about-us/"), used to highlight
   * its navbar link; null when no link should be highlighted (404 page). Passed
   * explicitly so prerendered and browser markup match.
   */
  currentPath: string | null;
  children: ReactNode;
}

export function Layout({ site, currentPath, children }: LayoutProps) {
  useApplyTheme();

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-[3px] focus:ring-ring/50"
      >
        Skip to content
      </a>
      <Navbar site={site} currentPath={currentPath} />
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6"
      >
        {children}
      </main>
      <Footer site={site} />
    </div>
  );
}
