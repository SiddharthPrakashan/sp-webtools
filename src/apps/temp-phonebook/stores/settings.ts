import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const sortOptions = [
  { value: "recent", label: "Recently added" },
  { value: "frequent", label: "Frequently used" },
  { value: "name", label: "Name (A–Z)" },
] as const;

export type SortOrder = (typeof sortOptions)[number]["value"];

interface PhonebookSettingsState {
  /** Default country calling code, digits only. */
  countryCode: string;
  sort: SortOrder;
  /** When the install popup was last dismissed (ms since epoch). */
  installDismissedAt: number | null;
  setCountryCode: (countryCode: string) => void;
  setSort: (sort: SortOrder) => void;
  dismissInstall: () => void;
}

/** Small UI preferences only; contacts live in IndexedDB (db.ts). */
export const usePhonebookSettingsStore = create<PhonebookSettingsState>()(
  persist(
    (set) => ({
      countryCode: "91",
      sort: "recent",
      installDismissedAt: null,
      setCountryCode: (countryCode) => set({ countryCode }),
      setSort: (sort) => set({ sort }),
      dismissInstall: () => set({ installDismissedAt: Date.now() }),
    }),
    {
      name: "temp-phonebook:settings",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        countryCode: state.countryCode,
        sort: state.sort,
        installDismissedAt: state.installDismissedAt,
      }),
    },
  ),
);
