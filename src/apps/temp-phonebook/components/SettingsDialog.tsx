import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@ui/button";
import { Modal } from "@temp-phonebook/components/Modal";
import { errorClass, inputClass } from "@temp-phonebook/components/styles";
import { isCountryCode } from "@temp-phonebook/lib/phone";
import { usePhonebookSettingsStore } from "@temp-phonebook/stores/settings";

interface SettingsDialogProps {
  onClearData: () => void;
  onClose: () => void;
}

export function SettingsDialog({ onClearData, onClose }: SettingsDialogProps) {
  const countryCode = usePhonebookSettingsStore((state) => state.countryCode);
  const setCountryCode = usePhonebookSettingsStore(
    (state) => state.setCountryCode,
  );
  const [draft, setDraft] = useState(countryCode);
  const valid = isCountryCode(draft);

  return (
    <Modal title="Settings" onClose={onClose}>
      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!valid) return;
          setCountryCode(draft);
          onClose();
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="country-code" className="text-sm font-medium">
            Default country code
          </label>
          <div className="flex items-center gap-2">
            <span aria-hidden="true">+</span>
            <input
              id="country-code"
              data-autofocus
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={draft}
              aria-invalid={!valid}
              aria-describedby="country-code-help"
              onChange={(event) =>
                setDraft(event.target.value.replace(/\D/g, ""))
              }
              className={`${inputClass} max-w-24`}
            />
            <Button type="submit" disabled={!valid}>
              Save
            </Button>
          </div>
          <p
            id="country-code-help"
            className={valid ? "text-sm text-muted-foreground" : errorClass}
          >
            {valid
              ? "Added to new numbers saved without a country code. Saved contacts don't change."
              : "Enter a country code of 1 to 3 digits, such as 91."}
          </p>
        </div>

        <div className="space-y-2 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            Delete every contact and custom category from this browser.
          </p>
          <Button type="button" variant="outline" onClick={onClearData}>
            <Trash2 aria-hidden="true" />
            Delete all data
          </Button>
        </div>
      </form>
    </Modal>
  );
}
