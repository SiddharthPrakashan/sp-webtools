import { Home } from "lucide-react";

import { buttonVariants } from "@ui/button";

/**
 * 404 content for both sites. Rendered by the `404.html` entries, which
 * Cloudflare Pages serves for unknown URLs. Never show ads on this page
 * (docs/adsense-policy.md).
 */
export function NotFound() {
  return (
    <section
      aria-labelledby="not-found-title"
      className="mx-auto flex max-w-xl flex-col items-center py-12 text-center sm:py-20"
    >
      <p className="text-6xl font-bold tracking-tight text-muted-foreground sm:text-7xl">
        404
      </p>
      <h1
        id="not-found-title"
        className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl"
      >
        Page not found
      </h1>
      <p className="mt-3 text-lg text-muted-foreground">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <a href="/" className={buttonVariants({ size: "lg", className: "mt-8" })}>
        <Home aria-hidden="true" />
        Go to home page
      </a>
    </section>
  );
}
