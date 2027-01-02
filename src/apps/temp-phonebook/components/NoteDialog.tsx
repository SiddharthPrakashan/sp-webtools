import { useState, type FormEvent } from "react";

import { Button } from "@ui/button";
import { db, type Contact } from "@temp-phonebook/db";
import { Modal } from "@temp-phonebook/components/Modal";
import { errorClass, inputClass } from "@temp-phonebook/components/styles";

interface NoteDialogProps {
  contact: Contact;
  onSaved: (message: string) => void;
  onClose: () => void;
}

/** View and edit a contact's note. */
export function NoteDialog({ contact, onSaved, onClose }: NoteDialogProps) {
  const [note, setNote] = useState(contact.note);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await db.contacts.update(contact.id, { note: note.trim() });
      onSaved("Note saved");
      onClose();
    } catch (err) {
      console.error(err);
      setFailed(true);
    }
  };

  return (
    <Modal title="Note" onClose={onClose}>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4"
      >
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="wrap-anywhere text-muted-foreground">
            {contact.name}
          </span>
          <textarea
            data-autofocus
            rows={6}
            maxLength={2000}
            placeholder="Add a note…"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={`${inputClass} h-auto py-2`}
          />
        </label>
        {failed && (
          <p role="alert" className={errorClass}>
            The note could not be saved. Please try again.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}
