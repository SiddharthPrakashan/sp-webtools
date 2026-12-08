import { useEffect, useSyncExternalStore } from "react";

import {
  applyTheme,
  getSystemTheme,
  subscribeToSystemTheme,
  type ResolvedTheme,
} from "@lib/theme";
import {
  SETTINGS_STORAGE_KEY,
  useSettingsStore,
} from "@shared/stores/settings";

// Prerendered HTML (and hydration) assume a light OS theme; React re-renders
// with the real value right after hydrating.
const getServerSystemTheme = (): ResolvedTheme => "light";

/**
 * The settings store skips automatic hydration so the first render matches the
 * prerendered HTML. `restoreSettings()` loads the saved preference once the
 * page has mounted; `settingsRestored` turns true when that attempt settles,
 * even if storage is unavailable or holds an unreadable value.
 */
let settingsRestored = false;
const restoredListeners = new Set<() => void>();

function restoreSettings() {
  if (settingsRestored) return;
  const done = () => {
    settingsRestored = true;
    restoredListeners.forEach((listener) => listener());
  };
  // localStorage is synchronous, so this settles almost immediately.
  Promise.resolve(useSettingsStore.persist.rehydrate()).then(done, done);
}

const subscribeToRestore = (onChange: () => void) => {
  restoredListeners.add(onChange);
  return () => restoredListeners.delete(onChange);
};
const isRestored = () => settingsRestored;
const isRestoredOnServer = () => false;

/** Current theme preference, the theme actually shown, and a setter. */
export function useTheme() {
  const preference = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    getServerSystemTheme,
  );
  const resolvedTheme: ResolvedTheme =
    preference === "system" ? systemTheme : preference;

  return { preference, resolvedTheme, setTheme };
}

/**
 * Keeps <html> in sync with the theme, including OS changes and changes made
 * in other tabs. Call once per page (the shared Layout does).
 */
export function useApplyTheme() {
  const { resolvedTheme } = useTheme();
  const restored = useSyncExternalStore(
    subscribeToRestore,
    isRestored,
    isRestoredOnServer,
  );

  useEffect(restoreSettings, []);

  // Wait for the saved preference before touching <html>: the pre-paint theme
  // script already applied it, and the default would make the page flash.
  useEffect(() => {
    if (restored) applyTheme(resolvedTheme);
  }, [restored, resolvedTheme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SETTINGS_STORAGE_KEY) {
        void useSettingsStore.persist.rehydrate();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
}
