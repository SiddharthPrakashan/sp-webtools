import { Layout } from "@components/Layout";
import { NotFound } from "@components/NotFound";
import { webtoolsChrome } from "@config/site";
import { getSitePage } from "@site/pages";

interface AppProps {
  page: string | undefined;
}

export default function App({ page }: AppProps) {
  const entry = getSitePage(page);
  const Page = entry?.component ?? NotFound;
  // Ads only on pages listed here. Never on legal/site pages or the 404 page
  // (docs/adsense-policy.md); their HTML entries don't load AdSense either.
  // const showAds = Page === Home;

  return (
    <Layout
      site={webtoolsChrome}
      currentPath={entry?.path ?? null}
      showAds={false}
    >
      <Page />
    </Layout>
  );
}
