import { useState } from "react";
import { TriangleAlert } from "lucide-react";

import { Button } from "@ui/button";
import { Modal } from "@temp-phonebook/components/Modal";
import { dangerClass } from "@temp-phonebook/components/styles";

export interface ConfirmRequest {
  title: string;
  message: string;
  /** Runs when the user confirms. Must handle its own errors. */
  onConfirm: () => Promise<void>;
}

interface ConfirmDialogProps {
  request: ConfirmRequest;
  onClose: () => void;
}

/** Warning shown before every delete. */
export function ConfirmDialog({ request, onClose }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);

  return (
    <Modal title={request.title} onClose={onClose}>
      <div className="flex items-start gap-3 text-sm leading-6">
        <TriangleAlert
          className="mt-0.5 size-5 shrink-0 text-red-600 dark:text-red-400"
          aria-hidden="true"
        />
        <p className="min-w-0 wrap-anywhere">
          {request.message} <strong>This action cannot be undone.</strong>
        </p>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          data-autofocus
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="button"
          className={dangerClass}
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void request.onConfirm().finally(onClose);
          }}
        >
          Delete
        </Button>
      </div>
    </Modal>
  );
}
