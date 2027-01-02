import { ArrowDownAZ, ClockArrowDown, TrendingUp } from "lucide-react";

import { sortOptions, type SortOrder } from "@temp-phonebook/stores/settings";

const icons = {
  recent: ClockArrowDown,
  frequent: TrendingUp,
  name: ArrowDownAZ,
} satisfies Record<SortOrder, unknown>;

interface SortButtonProps {
  value: SortOrder;
  onChange: (value: SortOrder) => void;
}

/**
 * Icon showing the current sort order. An invisible native select on top of
 * it opens the browser's own menu and keeps it accessible.
 */
export function SortButton({ value, onChange }: SortButtonProps) {
  const Icon = icons[value];
  const label = sortOptions.find((option) => option.value === value)?.label;

  return (
    <div
      title={`Sort: ${label}`}
      className="relative flex size-10 shrink-0 items-center justify-center rounded-md border hover:bg-accent has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
    >
      <Icon className="size-5" aria-hidden="true" />
      <select
        aria-label="Sort by"
        value={value}
        onChange={(event) => onChange(event.target.value as SortOrder)}
        className="absolute inset-0 size-full cursor-pointer appearance-none bg-background text-base text-foreground opacity-0"
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
