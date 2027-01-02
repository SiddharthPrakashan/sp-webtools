import { db, defaultCategories, type Contact } from "@temp-phonebook/db";
import type { SortOrder } from "@temp-phonebook/stores/settings";

/** A problem the user can fix; the message is shown as is. */
export class PhonebookError extends Error {}

export type ContactInput = Pick<
  Contact,
  "name" | "phone" | "categoryId" | "note"
>;

/** "all", "none" (uncategorised) or a category id. */
export type CategoryFilter = "all" | "none" | number;

/** Adds a contact, or updates it when `id` is given. */
export function saveContact(input: ContactInput, id?: number) {
  return db.transaction("rw", db.contacts, async () => {
    const existing = await db.contacts.get({ phone: input.phone });
    if (existing && existing.id !== id) {
      throw new PhonebookError(
        `This number is already saved as “${existing.name}”.`,
      );
    }
    if (id === undefined) {
      await db.contacts.add({
        ...input,
        pinned: false,
        createdAt: Date.now(),
        useCount: 0,
      });
    } else if ((await db.contacts.update(id, { ...input })) === 0) {
      // 0 also means "nothing changed", so check that it still exists.
      if (!(await db.contacts.get(id))) {
        throw new PhonebookError("This contact has been deleted.");
      }
    }
  });
}

export function recordUse(id: number) {
  return db.contacts
    .where(":id")
    .equals(id)
    .modify((contact) => {
      contact.useCount += 1;
    });
}

/** Case-insensitive key for comparing category names. */
export const categoryKey = (name: string) => name.trim().toLowerCase();

/** Adds a category, or updates it when `id` is given. */
export function saveCategory(name: string, color: string, id?: number) {
  return db.transaction("rw", db.categories, async () => {
    const trimmed = name.trim();
    if (!trimmed) throw new PhonebookError("Enter a category name.");
    const all = await db.categories.toArray();
    if (
      all.some(
        (item) =>
          item.id !== id && categoryKey(item.name) === categoryKey(trimmed),
      )
    ) {
      throw new PhonebookError(`“${trimmed}” already exists.`);
    }
    if (id === undefined) await db.categories.add({ name: trimmed, color });
    else await db.categories.update(id, { name: trimmed, color });
  });
}

/** Deletes a category; its contacts are kept as uncategorised. */
export function deleteCategory(id: number) {
  return db.transaction("rw", db.contacts, db.categories, async () => {
    await db.contacts
      .where("categoryId")
      .equals(id)
      .modify({ categoryId: null });
    await db.categories.delete(id);
  });
}

/** Deletes every contact and restores the default categories. */
export function clearAllData() {
  return db.transaction("rw", db.contacts, db.categories, async () => {
    await db.contacts.clear();
    await db.categories.clear();
    await db.categories.bulkAdd(defaultCategories);
  });
}

const collator = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

const byName = (a: Contact, b: Contact) => collator.compare(a.name, b.name);
const byRecent = (a: Contact, b: Contact) =>
  b.createdAt - a.createdAt || b.id - a.id;

const comparators: Record<SortOrder, (a: Contact, b: Contact) => number> = {
  recent: byRecent,
  frequent: (a, b) => b.useCount - a.useCount || byRecent(a, b),
  name: byName,
};

/** Filters, then sorts with pinned contacts first. */
export function selectContacts(
  contacts: Contact[],
  search: string,
  category: CategoryFilter,
  sort: SortOrder,
): Contact[] {
  const text = search.trim().toLowerCase();
  // Match numbers however they are typed: "098765 43210", "+91 98765".
  const digits = /^[+\d\s()./-]+$/.test(text)
    ? text.replace(/\D/g, "").replace(/^0+/, "")
    : "";

  return contacts
    .filter(
      (contact) =>
        (category === "all" ||
          contact.categoryId === (category === "none" ? null : category)) &&
        (!text ||
          contact.name.toLowerCase().includes(text) ||
          contact.note.toLowerCase().includes(text) ||
          (digits !== "" && contact.phone.includes(digits))),
    )
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || comparators[sort](a, b),
    );
}
