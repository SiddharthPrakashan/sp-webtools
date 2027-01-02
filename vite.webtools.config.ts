import { createSiteConfig, fromRoot, utilityPwa } from "./vite.shared.ts";

const outDir = fromRoot("dist-webtools");

// SP WebTools: https://spwebtools.com
export default createSiteConfig({
  root: fromRoot(),
  publicDir: fromRoot("public"),
  outDir,
  devPort: 5173,
  previewPort: 4173,
  input: {
    // Main website
    home: fromRoot("index.html"),
    aboutUs: fromRoot("about-us/index.html"),
    privacy: fromRoot("privacy-policy/index.html"),
    termsAndConditions: fromRoot("terms-and-conditions/index.html"),
    contactUs: fromRoot("contact-us/index.html"),
    credits: fromRoot("credits/index.html"),
    notFound: fromRoot("404.html"),

    // Utility applications
    igFollowersCheck: fromRoot("ig-followers-check/index.html"),
    tempPhonebook: fromRoot("temp-phonebook/index.html"),
  },
  // Every utility is its own installable PWA (docs/pwa.md).
  plugins: [
    ...utilityPwa("ig-followers-check", outDir),
    ...utilityPwa("temp-phonebook", outDir),
  ],
});
