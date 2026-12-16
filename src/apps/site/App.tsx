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

  return (
    <Layout site={webtoolsChrome} currentPath={entry?.path ?? null}>
      <Page />
    </Layout>
  );
}
