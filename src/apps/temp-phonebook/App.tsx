import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookUser,
  CircleCheck,
  Download,
  ListChecks,
  LoaderCircle,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Tags,
  Trash2,
  Upload,
} from "lucide-react";

import { ErrorAlert } from "@components/ErrorAlert";
import { Layout } from "@components/Layout";
import { PwaPrompt } from "@components/PwaPrompt";
import { Button } from "@ui/button";
import { webtoolsChrome } from "@config/site";
import { cn } from "@lib/utils";
import { db, type Contact } from "@temp-phonebook/db";
import { CategoryManager } from "@temp-phonebook/components/CategoryManager";
import {
  ConfirmDialog,
  type ConfirmRequest,
} from "@temp-phonebook/components/ConfirmDialog";
import { ContactCard } from "@temp-phonebook/components/ContactCard";
import { ContactForm } from "@temp-phonebook/components/ContactForm";
import { NoteDialog } from "@temp-phonebook/components/NoteDialog";
import { SortButton } from "@temp-phonebook/components/SortButton";
import { SettingsDialog } from "@temp-phonebook/components/SettingsDialog";
import { dangerClass, inputClass } from "@temp-phonebook/components/styles";
import { useKeyboardViewport } from "@temp-phonebook/hooks/useKeyboardViewport";
import {
  clearAllData,
  PhonebookError,
  recordUse,
  selectContacts,
  type CategoryFilter,
} from "@temp-phonebook/lib/contacts";
import { contactsToCsv, downloadCsv, importCsv } from "@temp-phonebook/lib/csv";
import { usePhonebookSettingsStore } from "@temp-phonebook/stores/settings";

/** Cards rendered at first, and added by each "Show more". */
const PAGE_SIZE = 60;

/** Toolbar buttons show only their icon until there is room for text. */
const toolClass = "max-lg:w-9 max-lg:px-0";

type OpenDialog =
  | { type: "form"; contact?: Contact }
  | { type: "note"; contact: Contact }
  | { type: "categories" }
  | { type: "settings" };

const plural = (count: number, noun: string) =>
  `${count.toLocaleString()} ${noun}${count === 1 ? "" : "s"}`;

export default function App() {
  // undefined: loading. null: the database could not be read.
  const data = useLiveQuery(async () => {
    try {
      const [contacts, categories] = await Promise.all([
        db.contacts.toArray(),
        db.categories.toArray(),
      ]);
      return { contacts, categories };
    } catch (err) {
      console.error(err);
      return null;
    }
  }, []);

  const countryCode = usePhonebookSettingsStore((state) => state.countryCode);
  const sort = usePhonebookSettingsStore((state) => state.sort);
  const setSort = usePhonebookSettingsStore((state) => state.setSort);
  const installDismissedAt = usePhonebookSettingsStore(
    (state) => state.installDismissedAt,
  );
  const dismissInstall = usePhonebookSettingsStore(
    (state) => state.dismissInstall,
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [limit, setLimit] = useState(PAGE_SIZE);
  // null: not in selection mode.
  const [selection, setSelection] = useState<ReadonlySet<number> | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [importing, setImporting] = useState(false);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  // `message` is set for problems the user can fix.
  const [error, setError] = useState<{ message?: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const keyboardViewport = useKeyboardViewport(searchRef);

  const showToast = useCallback((message: string) => setToast({ message }), []);
  const showError = useCallback((err: unknown) => {
    if (err instanceof PhonebookError)
      return setError({ message: err.message });
    console.error(err);
    setError({});
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const contacts = data?.contacts;
  const categories = data?.categories;
  const categoryById = useMemo(
    () => new Map(categories?.map((item) => [item.id, item])),
    [categories],
  );
  // Fall back to all contacts if the filtered category was deleted.
  const activeFilter =
    typeof filter === "number" && !categoryById.has(filter) ? "all" : filter;
  const matches = useMemo(
    () => selectContacts(contacts ?? [], search, activeFilter, sort),
    [contacts, search, activeFilter, sort],
  );
  // Only contacts that match the current filters can be bulk deleted.
  const selected = selection
    ? matches.filter((contact) => selection.has(contact.id))
    : [];

  const counts = useMemo(() => {
    const result = new Map<number | null, number>();
    for (const { categoryId } of contacts ?? []) {
      result.set(categoryId, (result.get(categoryId) ?? 0) + 1);
    }
    return result;
  }, [contacts]);

  const hasContacts = (contacts?.length ?? 0) > 0;

  const closeDialog = () => setDialog(null);

  /** Back to the top of the list after a new search, filter or sort. */
  const resetList = () => {
    setLimit(PAGE_SIZE);
    listRef.current?.scrollTo({ top: 0 });
  };

  const handleImport = async (file: File) => {
    setImporting(true);
    setError(null);
    try {
      const { added, duplicates, invalid } = await importCsv(file, countryCode);
      showToast(
        [
          `${plural(added, "contact")} imported`,
          duplicates && `${plural(duplicates, "duplicate")} skipped`,
          invalid && `${plural(invalid, "invalid number")} skipped`,
        ]
          .filter(Boolean)
          .join(", "),
      );
    } catch (err) {
      showError(err);
    } finally {
      setImporting(false);
    }
  };

  const handleExport = () => {
    if (!contacts || !categories) return;
    try {
      downloadCsv(
        contactsToCsv(selectContacts(contacts, "", "all", "name"), categories),
      );
      showToast(`${plural(contacts.length, "contact")} exported`);
    } catch (err) {
      showError(err);
    }
  };

  const confirmDelete = (items: Contact[]) =>
    setConfirm({
      title: items.length === 1 ? "Delete contact?" : "Delete contacts?",
      message:
        items.length === 1
          ? `“${items[0].name}” will be deleted.`
          : `${plural(items.length, "contact")} will be deleted.`,
      onConfirm: async () => {
        try {
          await db.contacts.bulkDelete(items.map((item) => item.id));
          setSelection(null);
          showToast(`${plural(items.length, "contact")} deleted`);
        } catch (err) {
          showError(err);
        }
      },
    });

  const confirmClear = () =>
    setConfirm({
      title: "Delete all data?",
      message:
        "All contacts and custom categories will be deleted from this browser.",
      onConfirm: async () => {
        try {
          await clearAllData();
          setSelection(null);
          setSearch("");
          setFilter("all");
          showToast("All data deleted");
        } catch (err) {
          showError(err);
        }
        closeDialog();
      },
    });

  const toggleSelected = (id: number) =>
    setSelection((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const filterChips: {
    value: CategoryFilter;
    label: string;
    color?: string;
  }[] = [
    { value: "all", label: "All" },
    ...(categories ?? []).map((item) => ({
      value: item.id,
      label: item.name,
      color: item.color,
    })),
    ...(counts.has(null) || activeFilter === "none"
      ? [{ value: "none" as const, label: "Uncategorised" }]
      : []),
  ];
  const countFor = (value: CategoryFilter) =>
    value === "all"
      ? (contacts?.length ?? 0)
      : (counts.get(value === "none" ? null : value) ?? 0);

  const importButton = (
    <Button
      type="button"
      variant="outline"
      aria-label={importing ? "Importing…" : "Import CSV"}
      title="Import CSV"
      className={toolClass}
      disabled={importing}
      onClick={() => fileRef.current?.click()}
    >
      {importing ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <Upload aria-hidden="true" />
      )}
      <span className="max-lg:hidden">
        {importing ? "Importing…" : "Import CSV"}
      </span>
    </Button>
  );

  return (
    <Layout site={webtoolsChrome}>
      {/* With contacts, this fills the screen below the navbar (3.5rem and its
          border) and only the contact list scrolls. The negative margin trims
          the padding that Layout adds around the page. */}
      <div
        className={cn(
          "-mt-7 flex flex-col gap-3",
          hasContacts && "h-[calc(100svh-5.0625rem)]",
          hasContacts && keyboardViewport === null && "min-h-96",
        )}
        style={
          hasContacts && keyboardViewport !== null
            ? { height: `calc(${keyboardViewport}px - 5.0625rem)` }
            : undefined
        }
      >
        <header
          className={cn(
            "flex items-center justify-between gap-3",
            // Leave the room to the results while typing a search.
            hasContacts && keyboardViewport !== null && "hidden",
          )}
        >
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              SP Phonebook
            </h1>
            <p
              className={cn(
                "text-sm leading-6 text-muted-foreground",
                hasContacts && "max-sm:hidden",
              )}
            >
              Save temporary contacts without cluttering your phone&apos;s
              contact list.
            </p>
          </div>
          {contacts && categories && (
            <div className="flex shrink-0 items-center gap-2">
              {importButton}
              {contacts.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Export CSV"
                  title="Export CSV"
                  className={toolClass}
                  onClick={handleExport}
                >
                  <Download aria-hidden="true" />
                  <span className="max-lg:hidden">Export CSV</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                aria-label="Categories"
                title="Categories"
                className={toolClass}
                onClick={() => setDialog({ type: "categories" })}
              >
                <Tags aria-hidden="true" />
                <span className="max-lg:hidden">Categories</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Settings"
                title="Settings"
                onClick={() => setDialog({ type: "settings" })}
              >
                <Settings aria-hidden="true" />
              </Button>
            </div>
          )}
        </header>

        {error && (
          <ErrorAlert
            message={error.message}
            onDismiss={() => setError(null)}
          />
        )}

        {data === undefined ? (
          <p className="flex items-center gap-2 text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading contacts…
          </p>
        ) : !contacts || !categories ? (
          <p role="alert" className="rounded-xl border p-6 leading-7">
            Your contacts could not be opened. Your browser may be blocking
            storage, for example in private browsing. Allow storage for this
            site, then reload the page.
          </p>
        ) : (
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                // Reset so the same file can be picked again.
                event.currentTarget.value = "";
                if (file) void handleImport(file);
              }}
            />

            {contacts.length === 0 ? (
              <section className="flex flex-col items-center gap-4 rounded-xl border px-6 py-12 text-center">
                <BookUser
                  className="size-10 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 className="text-xl font-semibold">No contacts yet</h2>
                <p className="max-w-xl text-sm leading-6 text-muted-foreground">
                  Save delivery agents, cab drivers and anyone else you only
                  need for a while. Call, text or WhatsApp them in one tap, add
                  notes, and delete them when you&apos;re done. Works offline,
                  with no signup.
                </p>
                <p className="max-w-xl text-sm leading-6 text-muted-foreground">
                  To import contacts, use a CSV file with the columns{" "}
                  <code>name, number, category, note</code>.
                </p>
                <Button
                  type="button"
                  size="lg"
                  onClick={() => setDialog({ type: "form" })}
                >
                  <Plus aria-hidden="true" />
                  Add contact
                </Button>
              </section>
            ) : (
              <section
                aria-label="Contacts"
                className="flex min-h-0 flex-1 flex-col gap-2"
              >
                <div
                  role="group"
                  aria-label="Filter by category"
                  className="-mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:thin] sm:-mx-1 sm:px-1"
                >
                  {filterChips.map(({ value, label, color }) => {
                    const active = activeFilter === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setFilter(value);
                          resetList();
                        }}
                        className={cn(
                          "flex h-8 max-w-60 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "hover:bg-accent",
                        )}
                      >
                        {color && (
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{label}</span>
                        <span className="tabular-nums opacity-70">
                          {countFor(value)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex min-h-8 flex-wrap items-center gap-2">
                  <p
                    aria-live="polite"
                    className="mr-auto text-sm text-muted-foreground"
                  >
                    {selection
                      ? `${selected.length.toLocaleString()}/${matches.length.toLocaleString()} selected`
                      : plural(matches.length, "contact")}
                  </p>
                  {selection ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={matches.length === 0}
                        onClick={() =>
                          setSelection(
                            selected.length === matches.length
                              ? new Set()
                              : new Set(matches.map((item) => item.id)),
                          )
                        }
                      >
                        {matches.length > 0 &&
                        selected.length === matches.length
                          ? "Clear"
                          : "Select all"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className={dangerClass}
                        disabled={selected.length === 0}
                        onClick={() => confirmDelete(selected)}
                      >
                        <Trash2 aria-hidden="true" />
                        Delete
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelection(null)}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelection(new Set())}
                    >
                      <ListChecks aria-hidden="true" />
                      Select
                    </Button>
                  )}
                </div>

                <div
                  ref={listRef}
                  className="relative min-h-0 flex-1 overflow-y-auto rounded-xl border p-1.5"
                >
                  {matches.length === 0 ? (
                    <p className="px-6 py-10 text-center text-muted-foreground">
                      No contacts match your search or filter.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {matches.slice(0, limit).map((contact) => (
                        <ContactCard
                          key={contact.id}
                          contact={contact}
                          category={categoryById.get(contact.categoryId ?? -1)}
                          countryCode={countryCode}
                          selecting={selection !== null}
                          selected={selection?.has(contact.id) ?? false}
                          onSelect={() => toggleSelected(contact.id)}
                          onUse={() =>
                            void recordUse(contact.id).catch(showError)
                          }
                          onNote={() => setDialog({ type: "note", contact })}
                          onPin={() =>
                            void db.contacts
                              .update(contact.id, { pinned: !contact.pinned })
                              .catch(showError)
                          }
                          onEdit={() => setDialog({ type: "form", contact })}
                          onDelete={() => confirmDelete([contact])}
                          onMessage={showToast}
                        />
                      ))}
                    </ul>
                  )}
                  {matches.length > limit && (
                    <div className="flex justify-center py-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setLimit(limit + PAGE_SIZE)}
                      >
                        Show more ({(matches.length - limit).toLocaleString()})
                      </Button>
                    </div>
                  )}
                </div>

                {/* Below the list, within reach of a thumb. */}
                <div className="flex gap-2">
                  <label className="relative block min-w-0 flex-1">
                    <span className="sr-only">
                      Search by name, number or note
                    </span>
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchRef}
                      type="search"
                      placeholder="Search name, number or note…"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        resetList();
                      }}
                      className={cn(inputClass, "pr-2 pl-9 text-ellipsis")}
                    />
                  </label>
                  <SortButton
                    value={sort}
                    onChange={(value) => {
                      setSort(value);
                      resetList();
                    }}
                  />
                  <Button
                    type="button"
                    aria-label="Add contact"
                    title="Add contact"
                    className="h-10 max-sm:w-12 max-sm:px-0 max-sm:[&_svg]:size-5"
                    onClick={() => setDialog({ type: "form" })}
                  >
                    <Plus aria-hidden="true" />
                    <span className="max-sm:hidden">Add contact</span>
                  </Button>
                </div>
              </section>
            )}

            {dialog?.type === "form" && (
              <ContactForm
                contact={dialog.contact}
                contacts={contacts}
                categories={categories}
                countryCode={countryCode}
                defaultCategoryId={
                  typeof activeFilter === "number" ? activeFilter : null
                }
                onSaved={showToast}
                onClose={closeDialog}
              />
            )}
            {dialog?.type === "note" && (
              <NoteDialog
                contact={dialog.contact}
                onSaved={showToast}
                onClose={closeDialog}
              />
            )}
            {dialog?.type === "categories" && (
              <CategoryManager
                categories={categories}
                onConfirm={setConfirm}
                onClose={closeDialog}
              />
            )}
            {dialog?.type === "settings" && (
              <SettingsDialog
                onClearData={confirmClear}
                onClose={closeDialog}
              />
            )}
            {confirm && (
              <ConfirmDialog
                request={confirm}
                onClose={() => setConfirm(null)}
              />
            )}
          </>
        )}
      </div>

      {contacts && (
        <p className="mt-6 flex items-start gap-2 text-sm leading-6 text-muted-foreground">
          <ShieldCheck className="mt-1 size-4 shrink-0" aria-hidden="true" />
          Contacts are saved only in this browser and are never uploaded.
          Clearing your browser data deletes them, so export a CSV to keep a
          backup.
        </p>
      )}

      {/* Stays mounted so screen readers announce new messages. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 top-18 z-50 flex justify-center px-4"
      >
        {toast && (
          <p className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-lg">
            <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
            {toast.message}
          </p>
        )}
      </div>

      <PwaPrompt
        appName="SP Phonebook"
        // Keep the search and add bar below the popup usable.
        className={hasContacts ? "bottom-13" : undefined}
        installDismissedAt={installDismissedAt}
        onInstallDismiss={dismissInstall}
      />
    </Layout>
  );
}
