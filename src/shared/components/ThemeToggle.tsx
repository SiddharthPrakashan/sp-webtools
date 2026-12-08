import { Moon, Sun } from "lucide-react";

import { Button } from "@ui/button";
import { useTheme } from "@hooks/useTheme";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {/* The icon follows the .dark class that the pre-paint theme script
          sets on <html>, so prerendered HTML shows the right one before the
          stored preference is restored on the client. */}
      <Sun className="hidden dark:block" aria-hidden="true" />
      <Moon className="dark:hidden" aria-hidden="true" />
    </Button>
  );
}
