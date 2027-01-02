import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";

import { Button } from "@ui/button";
import type { Category } from "@temp-phonebook/db";
import type { ConfirmRequest } from "@temp-phonebook/components/ConfirmDialog";
import { Modal } from "@temp-phonebook/components/Modal";
import { errorClass, inputClass } from "@temp-phonebook/components/styles";
import {
  deleteCategory,
  PhonebookError,
  saveCategory,
} from "@temp-phonebook/lib/contacts";

const NEW_COLOR = "#ec4899";

interface CategoryRowProps {
  /** The category to edit, or undefined for the "add" row. */
  category?: Category;
  onError: (message: string) => void;
  onDelete?: () => void;
}

function CategoryRow({ category, onError, onDelete }: CategoryRowProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? NEW_COLOR);
  const label = category?.name ?? "New category";
  const changed =
    !category || name.trim() !== category.name || color !== category.color;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await saveCategory(name, color, category?.id);
      onError("");
      if (category) setName(name.trim());
      else setName("");
    } catch (err) {
      if (!(err instanceof PhonebookError)) console.error(err);
      onError(
        err instanceof PhonebookError
          ? err.message
          : "The category could not be saved. Please try again.",
      );
    }
  };

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="flex items-center gap-2"
    >
      <input
        type="color"
        aria-label={`${label} colour`}
        value={color}
        onChange={(event) => setColor(event.target.value)}
        className="h-10 w-11 shrink-0 cursor-pointer rounded-md border bg-background p-1"
      />
      <input
        type="text"
        aria-label={`${label} name`}
        placeholder="New category"
        maxLength={40}
        value={name}
        onChange={(event) => setName(event.target.value)}
        className={inputClass}
      />
      <Button
        type="submit"
        variant={category ? "ghost" : "default"}
        size="icon"
        disabled={!changed || !name.trim()}
        aria-label={category ? `Save ${label}` : "Add category"}
        title={category ? "Save" : "Add"}
      >
        {category ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
      </Button>
      {category && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Delete ${label}`}
          title="Delete"
          onClick={onDelete}
          className="-ml-2"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      )}
    </form>
  );
}

interface CategoryManagerProps {
  categories: Category[];
  onConfirm: (request: ConfirmRequest) => void;
  onClose: () => void;
}

export function CategoryManager({
  categories,
  onConfirm,
  onClose,
}: CategoryManagerProps) {
  const [error, setError] = useState("");

  const handleDelete = (category: Category) =>
    onConfirm({
      title: "Delete category?",
      message: `“${category.name}” will be deleted. Its contacts are kept as uncategorised.`,
      onConfirm: async () => {
        try {
          await deleteCategory(category.id);
          setError("");
        } catch (err) {
          console.error(err);
          setError("The category could not be deleted. Please try again.");
        }
      },
    });

  return (
    <Modal title="Categories" onClose={onClose}>
      <div className="space-y-4">
        <CategoryRow onError={setError} />
        <p role="alert" className={`${errorClass} wrap-anywhere empty:hidden`}>
          {error}
        </p>
        {categories.length > 0 && (
          <ul className="space-y-2 border-t pt-4">
            {categories.map((category) => (
              <li key={category.id}>
                <CategoryRow
                  category={category}
                  onError={setError}
                  onDelete={() => handleDelete(category)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
