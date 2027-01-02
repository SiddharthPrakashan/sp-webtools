import { cn } from "@lib/utils";

/** Text inputs and selects. 16px on touch screens stops iOS zooming in. */
export const inputClass = cn(
  "h-10 w-full rounded-md border bg-background px-3 text-sm font-normal outline-none any-pointer-coarse:text-base focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-red-500",
);

export const errorClass = "text-sm text-red-700 dark:text-red-300";

export const dangerClass =
  "bg-red-600 text-white hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600";
