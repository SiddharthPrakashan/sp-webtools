import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { Button } from "@ui/button";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Modal dialog, open while mounted. The native <dialog> handles the focus
 * trap, Escape and returning focus. Add `data-autofocus` to the element that
 * should get focus first.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(event) => {
        // Ignore nested dialogs, and StrictMode closing and reopening this one.
        if (event.target === ref.current && !ref.current.open) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-xl border bg-background p-5 text-foreground shadow-xl backdrop:bg-black/50"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close"
          onClick={onClose}
          className="-mr-2"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
