import { useState, type FormEvent } from "react";

import { Button } from "@ui/button";
import type { Category, Contact } from "@temp-phonebook/db";
import { Modal } from "@temp-phonebook/components/Modal";
import { errorClass, inputClass } from "@temp-phonebook/components/styles";
import { PhonebookError, saveContact } from "@temp-phonebook/lib/contacts";
import { formatPhone, normalizePhone } from "@temp-phonebook/lib/phone";

interface ContactFormProps {
  /** The contact to edit, or undefined to add one. */
  contact?: Contact;
  contacts: Contact[];
  categories: Category[];
  countryCode: string;
  /** Category selected for a new contact. */
  defaultCategoryId: number | null;
  onSaved: (message: string) => void;
  onClose: () => void;
}

export function ContactForm({
  contact,
  contacts,
  categories,
  countryCode,
  defaultCategoryId,
  onSaved,
  onClose,
}: ContactFormProps) {
  const [name, setName] = useState(contact?.name ?? "");
  const [number, setNumber] = useState(
    contact ? formatPhone(contact.phone, countryCode) : `+${countryCode} `,
  );
  const [categoryId, setCategoryId] = useState(
    contact ? contact.categoryId : defaultCategoryId,
  );
  const [note, setNote] = useState(contact?.note ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // An unchanged number stays as it is, whatever the current country code.
  const phone =
    contact && number === formatPhone(contact.phone, countryCode)
      ? contact.phone
      : normalizePhone(number, countryCode);
  const duplicate = contacts.find(
    (item) => item.phone === phone && item.id !== contact?.id,
  );
  const message = duplicate
    ? `This number is already saved as “${duplicate.name}”.`
    : error;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (duplicate) return;
    if (!name.trim()) return setError("Enter a name.");
    if (!phone) return setError("Enter a valid phone number.");

    setSaving(true);
    try {
      await saveContact(
        { name: name.trim(), phone, categoryId, note: note.trim() },
        contact?.id,
      );
      onSaved(contact ? "Contact updated" : "Contact saved");
      onClose();
    } catch (err) {
      if (!(err instanceof PhonebookError)) console.error(err);
      setError(
        err instanceof PhonebookError
          ? err.message
          : "The contact could not be saved. Please try again.",
      );
      setSaving(false);
    }
  };

  return (
    <Modal title={contact ? "Edit contact" : "Add contact"} onClose={onClose}>
      <form
        noValidate
        autoComplete="off"
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4"
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          <span>Name</span>
          <input
            data-autofocus
            type="text"
            required
            maxLength={100}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          <span>Phone number</span>
          <input
            type="tel"
            required
            maxLength={40}
            value={number}
            aria-invalid={Boolean(duplicate)}
            onChange={(event) => {
              setNumber(event.target.value);
              setError("");
            }}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          <span>Category</span>
          <select
            value={categoryId ?? ""}
            onChange={(event) =>
              setCategoryId(
                event.target.value ? Number(event.target.value) : null,
              )
            }
            className={inputClass}
          >
            <option value="">Uncategorised</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          <span>Note (optional)</span>
          <textarea
            rows={3}
            maxLength={2000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={`${inputClass} h-auto py-2`}
          />
        </label>

        <p role="alert" className={`${errorClass} wrap-anywhere empty:hidden`}>
          {message}
        </p>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || Boolean(duplicate)}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
