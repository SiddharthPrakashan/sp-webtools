import Papa from "papaparse";

import { db, type Category, type Contact } from "@temp-phonebook/db";
import {
  categoryKey,
  PhonebookError,
  type ContactInput,
} from "@temp-phonebook/lib/contacts";
import { formatPhone, normalizePhone } from "@temp-phonebook/lib/phone";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const COLUMNS = ["name", "number", "category", "note"] as const;
type Column = (typeof COLUMNS)[number];

const headerAliases: Record<string, Column> = {
  name: "name",
  number: "number",
  phone: "number",
  "phone number": "number",
  mobile: "number",
  category: "category",
  note: "note",
  notes: "note",
};

/** Colours given to categories created by an import. */
const importColors = ["#ec4899", "#14b8a6", "#ef4444", "#6366f1", "#84cc16"];

export interface ImportSummary {
  added: number;
  duplicates: number;
  invalid: number;
}

// Spreadsheets run cells starting with these characters as formulas. Exported
// text gets a leading apostrophe, which the import removes again.
const escapeCell = (value: string) =>
  /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
const unescapeCell = (value: string) => value.replace(/^'(?=[=+\-@\t\r])/, "");

export function contactsToCsv(
  contacts: Contact[],
  categories: Category[],
): string {
  const names = new Map(categories.map((item) => [item.id, item.name]));
  return Papa.unparse({
    fields: [...COLUMNS],
    data: contacts.map((contact) => [
      escapeCell(contact.name),
      contact.phone,
      escapeCell(names.get(contact.categoryId ?? -1) ?? ""),
      escapeCell(contact.note),
    ]),
  });
}

export function downloadCsv(csv: string) {
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
  // The byte order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(
    new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `phonebook-${date}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Finds the columns from the header row, or assumes the export order. */
function readColumns(firstRow: string[]) {
  const columns: Partial<Record<Column, number>> = {};
  firstRow.forEach((cell, index) => {
    const column = headerAliases[cell.trim().toLowerCase()];
    if (column) columns[column] ??= index;
  });
  if (columns.number !== undefined) return { columns, hasHeader: true };
  return {
    columns: { name: 0, number: 1, category: 2, note: 3 } as typeof columns,
    hasHeader: false,
  };
}

/** Adds the contacts in a CSV file, skipping numbers already saved. */
export async function importCsv(
  file: File,
  countryCode: string,
): Promise<ImportSummary> {
  if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
    throw new PhonebookError("Select a CSV file (.csv).");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new PhonebookError("This file is too large. The limit is 5 MB.");
  }

  const { data: rows } = Papa.parse<string[]>(await file.text(), {
    skipEmptyLines: "greedy",
  });
  if (rows.length === 0) throw new PhonebookError("This CSV file is empty.");

  const { columns, hasHeader } = readColumns(rows[0]);
  const summary: ImportSummary = { added: 0, duplicates: 0, invalid: 0 };
  const parsed: (Omit<ContactInput, "categoryId"> & { category: string })[] =
    [];

  for (const row of hasHeader ? rows.slice(1) : rows) {
    const cell = (column: Column) =>
      unescapeCell((row[columns[column] ?? -1] ?? "").trim());
    const phone = normalizePhone(cell("number"), countryCode);
    if (!phone) {
      summary.invalid += 1;
      continue;
    }
    parsed.push({
      name: cell("name") || formatPhone(phone, countryCode),
      phone,
      category: cell("category"),
      note: cell("note"),
    });
  }

  if (parsed.length === 0) {
    throw new PhonebookError(
      "No valid phone numbers found. The file needs the columns name, number, category, note.",
    );
  }

  await db.transaction("rw", db.contacts, db.categories, async () => {
    const phones = new Set(
      (await db.contacts.toArray()).map((contact) => contact.phone),
    );
    const categoryIds = new Map(
      (await db.categories.toArray()).map((item) => [
        categoryKey(item.name),
        item.id,
      ]),
    );
    const contacts: Omit<Contact, "id">[] = [];
    const now = Date.now();
    let created = 0;

    for (const { category, ...contact } of parsed) {
      if (phones.has(contact.phone)) {
        summary.duplicates += 1;
        continue;
      }
      phones.add(contact.phone);

      let categoryId: number | null = null;
      if (category) {
        const key = categoryKey(category);
        categoryId = categoryIds.get(key) ?? null;
        if (categoryId === null) {
          categoryId = await db.categories.add({
            name: category,
            color: importColors[created++ % importColors.length],
          });
          categoryIds.set(key, categoryId);
        }
      }

      contacts.push({
        ...contact,
        categoryId,
        pinned: false,
        createdAt: now,
        useCount: 0,
      });
    }

    await db.contacts.bulkAdd(contacts);
    summary.added = contacts.length;
  });

  return summary;
}
