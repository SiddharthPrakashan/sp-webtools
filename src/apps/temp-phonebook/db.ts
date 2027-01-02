import Dexie, { type EntityTable } from "dexie";

export interface Contact {
  id: number;
  name: string;
  /** International format, "+" and digits only. Unique. */
  phone: string;
  /** null: uncategorised. */
  categoryId: number | null;
  note: string;
  pinned: boolean;
  createdAt: number;
  /** How many times call, SMS or WhatsApp was used. */
  useCount: number;
}

export interface Category {
  id: number;
  name: string;
  /** Hex colour, "#rrggbb". */
  color: string;
}

export const defaultCategories: Omit<Category, "id">[] = [
  { name: "Delivery Agent", color: "#f97316" },
  { name: "Cab Driver", color: "#eab308" },
  { name: "Home Services", color: "#3b82f6" },
  { name: "Shop", color: "#22c55e" },
  { name: "Work", color: "#8b5cf6" },
  { name: "Other", color: "#64748b" },
];

export const db = new Dexie("temp-phonebook") as Dexie & {
  contacts: EntityTable<Contact, "id">;
  categories: EntityTable<Category, "id">;
};

// Bump the version for every schema change; never edit an existing version.
db.version(1).stores({
  contacts: "++id, &phone, categoryId",
  categories: "++id",
});

// Runs once, when the database is first created on this device.
db.on("populate", (tx) => tx.table("categories").bulkAdd(defaultCategories));
