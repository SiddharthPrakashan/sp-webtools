import type { ReactNode } from "react";
import {
  MessageSquare,
  Pencil,
  Phone,
  Pin,
  StickyNote,
  Trash2,
} from "lucide-react";

import { Button, buttonVariants } from "@ui/button";
import { cn } from "@lib/utils";
import type { Category, Contact } from "@temp-phonebook/db";
import { PhoneNumber } from "@temp-phonebook/components/PhoneNumber";
import {
  callUrl,
  formatPhone,
  smsUrl,
  whatsAppUrl,
} from "@temp-phonebook/lib/phone";

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

const actionClass = cn(
  buttonVariants({ variant: "ghost" }),
  "h-9 rounded-none px-0 sm:h-full sm:px-5 [&_svg:not([class*='size-'])]:size-5",
);

interface ContactCardProps {
  contact: Contact;
  category?: Category;
  countryCode: string;
  selecting: boolean;
  selected: boolean;
  onSelect: () => void;
  onUse: () => void;
  onNote: () => void;
  onPin: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMessage: (message: string) => void;
}

export function ContactCard({
  contact,
  category,
  countryCode,
  selecting,
  selected,
  onSelect,
  onUse,
  onNote,
  onPin,
  onEdit,
  onDelete,
  onMessage,
}: ContactCardProps) {
  const { name, phone, note, pinned } = contact;

  const iconButton = (label: string, icon: ReactNode, onClick: () => void) => (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`${label} ${name}`}
      title={label}
      onClick={onClick}
      className="size-8 text-muted-foreground"
    >
      {icon}
    </Button>
  );

  return (
    <li
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border sm:flex-row",
        selected && "border-primary ring-1 ring-primary",
      )}
    >
      <div className="min-w-0 flex-1 px-3 pt-1.5 pb-0.5">
        <div className="flex items-start justify-between gap-3">
          <label className="flex min-w-0 items-start gap-2.5">
            {selecting && (
              <input
                type="checkbox"
                checked={selected}
                onChange={onSelect}
                className="mt-1 size-4 shrink-0 accent-primary"
              />
            )}
            <span className="min-w-0 text-sm leading-6 font-semibold wrap-anywhere">
              {name}
            </span>
          </label>
          {category && (
            <span
              className="flex max-w-[50%] shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs"
              style={{
                borderColor: category.color,
                backgroundColor: `color-mix(in srgb, ${category.color} 15%, transparent)`,
              }}
            >
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: category.color }}
                aria-hidden="true"
              />
              <span className="truncate">{category.name}</span>
            </span>
          )}
        </div>
        <div className="flex min-h-8 items-center justify-between gap-2">
          <PhoneNumber
            phone={phone}
            label={formatPhone(phone, countryCode)}
            onMessage={onMessage}
          />
          {!selecting && (
            <div className="-mr-2 flex shrink-0">
              {iconButton(
                pinned ? "Unpin" : "Pin",
                <Pin
                  className={cn(pinned && "fill-current text-foreground")}
                  aria-hidden="true"
                />,
                onPin,
              )}
              {iconButton("Edit", <Pencil aria-hidden="true" />, onEdit)}
              {iconButton("Delete", <Trash2 aria-hidden="true" />, onDelete)}
            </div>
          )}
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-4 divide-x border-t sm:border-t-0 sm:border-l">
        <a
          href={callUrl(phone)}
          aria-label={`Call ${name}`}
          title="Call"
          onClick={onUse}
          className={actionClass}
        >
          <Phone aria-hidden="true" />
        </a>
        <a
          href={smsUrl(phone)}
          aria-label={`SMS ${name}`}
          title="SMS"
          onClick={onUse}
          className={actionClass}
        >
          <MessageSquare aria-hidden="true" />
        </a>
        <a
          href={whatsAppUrl(phone)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp ${name} (opens in a new tab)`}
          title="WhatsApp"
          onClick={onUse}
          className={actionClass}
        >
          <WhatsAppIcon />
        </a>
        <button
          type="button"
          aria-label={
            note ? `Note for ${name} (has a note)` : `Add note for ${name}`
          }
          title="Note"
          onClick={onNote}
          className={actionClass}
        >
          <span className="relative">
            <StickyNote aria-hidden="true" />
            {note && (
              <span
                data-note-indicator
                className="absolute -top-1 -right-1.5 size-2 rounded-full bg-amber-500 ring-2 ring-background"
                aria-hidden="true"
              />
            )}
          </span>
        </button>
      </div>
    </li>
  );
}
