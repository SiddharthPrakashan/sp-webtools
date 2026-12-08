import type { ComponentType } from "react";

import AboutUs from "@site/pages/AboutUs";
import ContactUs from "@site/pages/ContactUs";
import Credits from "@site/pages/Credits";
import Home from "@site/pages/Home";
import PrivacyPolicy from "@site/pages/PrivacyPolicy";
import TermsAndConditions from "@site/pages/TermsAndConditions";

export interface SitePage {
  /** URL path of the page, used to highlight the current navbar link. */
  path: string;
  component: ComponentType;
}

/**
 * Site pages keyed by the `data-page` attribute of their HTML entry. Any other
 * value (the 404 entry uses "not-found") renders the NotFound page.
 */
export const sitePages: Record<string, SitePage> = {
  home: { path: "/", component: Home },
  "about-us": { path: "/about-us/", component: AboutUs },
  "privacy-policy": { path: "/privacy-policy/", component: PrivacyPolicy },
  "terms-and-conditions": {
    path: "/terms-and-conditions/",
    component: TermsAndConditions,
  },
  "contact-us": { path: "/contact-us/", component: ContactUs },
  credits: { path: "/credits/", component: Credits },
};

export function getSitePage(page: string | undefined): SitePage | undefined {
  return page && Object.hasOwn(sitePages, page) ? sitePages[page] : undefined;
}
