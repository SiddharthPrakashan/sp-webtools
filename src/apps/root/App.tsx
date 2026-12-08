import { Layout } from "@components/Layout";
import { NotFound } from "@components/NotFound";
import { rootChrome } from "@config/site";
import Home from "@root/pages/Home";

interface AppProps {
  page: string | undefined;
}

export default function App({ page }: AppProps) {
  return (
    <Layout site={rootChrome} currentPath={page === "home" ? "/" : null}>
      {page === "home" ? <Home /> : <NotFound />}
    </Layout>
  );
}
