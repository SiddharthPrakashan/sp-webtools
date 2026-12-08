/// <reference types="vite/client" />

/** App version from package.json, injected at build time by Vite `define`. */
declare const __APP_VERSION__: string;

/** Year of the build, injected by Vite `define` (Footer's prerendered year). */
declare const __BUILD_YEAR__: number;

interface ImportMetaEnv {
  readonly VITE_ADSENSE_CLIENT?: string;
  readonly VITE_ADSENSE_SLOT_1?: string;
  readonly VITE_ADSENSE_SLOT_2?: string;
}
