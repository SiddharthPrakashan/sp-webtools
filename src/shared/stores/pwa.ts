import { create } from "zustand";

/** Chromium-only event, not in TypeScript's DOM types. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaState {
  /** The browser's install prompt. Can be shown once, then it is used up. */
  installEvent: BeforeInstallPromptEvent | null;
  /** iOS has no install prompt; users add the app from the Share menu. */
  iosInstall: boolean;
  /** A new version is active, but this page still runs the old one. */
  updateReady: boolean;
}

/**
 * Install and update status of the current page's PWA, set by `registerSW()`.
 * In memory only: it describes this page load.
 */
export const usePwaStore = create<PwaState>()(() => ({
  installEvent: null,
  iosInstall: false,
  updateReady: false,
}));
