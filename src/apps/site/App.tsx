import { createElement, type ComponentType } from "react";

import { Layout } from "@components/Layout";
import { NotFound } from "@components/NotFound";
import { webtoolsChrome } from "@config/site";
import AboutUs from "@site/pages/AboutUs";
import ContactUs from "@site/pages/ContactUs";
import Credits from "@site/pages/Credits";
import Home from "@site/pages/Home";
import PrivacyPolicy from "@site/pages/PrivacyPolicy";
import TermsAndConditions from "@site/pages/TermsAndConditions";

/**
 * Site pages keyed by the `data-page` attribute of their HTML entry. Any other
 * value (the 404 entry uses "not-found") renders the NotFound page.
 */
const pages: Record<string, ComponentType> = {
  home: Home,
  "about-us": AboutUs,
  "privacy-policy": PrivacyPolicy,
  "terms-and-conditions": TermsAndConditions,
  "contact-us": ContactUs,
  credits: Credits,
};

function getPage(page: string | undefined): ComponentType {
  return (page && Object.hasOwn(pages, page) && pages[page]) || NotFound;
}

interface AppProps {
  page: string | undefined;
}

export default function App({ page }: AppProps) {
  return <Layout site={webtoolsChrome}>{createElement(getPage(page))}</Layout>;
}
