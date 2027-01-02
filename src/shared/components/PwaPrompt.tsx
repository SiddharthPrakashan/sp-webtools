import { useState, type ReactNode } from "react";
import { Download, RefreshCw, X } from "lucide-react";

import { Button } from "@ui/button";
import { cn } from "@lib/utils";
import { usePwaStore } from "@shared/stores/pwa";

/** How long the install popup stays hidden after the user dismisses it. */
const INSTALL_SNOOZE = 30 * 24 * 60 * 60 * 1000;

interface PwaPromptProps {
  /** Name of the utility, as shown to the user. */
  appName: string;
  /** When the user last dismissed the install popup (ms since epoch). */
  installDismissedAt: number | null;
  /** Called when the user declines to install. Persist the time. */
  onInstallDismiss: () => void;
  /** For example a `bottom-*` offset, to clear controls at the bottom. */
  className?: string;
}

/**
 * Bottom popup for installable utilities: offers to install the app, or says
 * that a new version is available. An update takes priority. Relies on
 * `registerSW()` for its status, so it never shows on the dev server.
 */
export function PwaPrompt({
  appName,
  installDismissedAt,
  onInstallDismiss,
  className,
}: PwaPromptProps) {
  const { installEvent, iosInstall, updateReady } = usePwaStore();
  const [openedAt] = useState(() => Date.now());

  const snoozed =
    installDismissedAt !== null &&
    openedAt - installDismissedAt < INSTALL_SNOOZE;

  const handleInstall = async () => {
    if (!installEvent) return;
    // The event works only once, so drop it whatever the user chooses.
    usePwaStore.setState({ installEvent: null });
    try {
      await installEvent.prompt();
      const { outcome } = await installEvent.userChoice;
      if (outcome === "dismissed") onInstallDismiss();
    } catch (error) {
      console.error("Install prompt failed", error);
    }
  };

  let popup: ReactNode = null;

  if (updateReady) {
    popup = (
      <Popup
        icon={<RefreshCw aria-hidden="true" />}
        title="Update available"
        onDismiss={() => usePwaStore.setState({ updateReady: false })}
      >
        A new version of {appName} is available. Close all its tabs and windows,
        then open it again to update.
      </Popup>
    );
  } else if (installEvent && !snoozed) {
    popup = (
      <Popup
        icon={<Download aria-hidden="true" />}
        title={`Install ${appName}`}
        onDismiss={onInstallDismiss}
        action={
          <Button type="button" size="sm" onClick={() => void handleInstall()}>
            Install
          </Button>
        }
      >
        Add it to your device for quick access and offline use.
      </Popup>
    );
  } else if (iosInstall && !snoozed) {
    popup = (
      <Popup
        icon={<Download aria-hidden="true" />}
        title={`Install ${appName}`}
        onDismiss={onInstallDismiss}
      >
        For quick access and offline use, open your browser&apos;s Share menu
        and choose <strong>Add to Home Screen</strong>.
      </Popup>
    );
  }

  // The live region stays mounted so screen readers announce new popups.
  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-40 p-4",
        className,
      )}
    >
      {popup}
    </div>
  );
}

interface PopupProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  onDismiss: () => void;
}

function Popup({ icon, title, children, action, onDismiss }: PopupProps) {
  return (
    <section
      aria-label={title}
      className="pointer-events-auto mx-auto flex w-full max-w-md items-start gap-3 rounded-lg border bg-background p-4 text-sm shadow-lg [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0"
    >
      {icon}
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">{title}</p>
        <p className="leading-6 text-muted-foreground">{children}</p>
        {action && (
          <div className="flex flex-wrap gap-2 pt-2">
            {action}
            <Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
              Not now
            </Button>
          </div>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Dismiss"
        onClick={onDismiss}
        className="-mt-1 -mr-1 size-7 shrink-0"
      >
        <X aria-hidden="true" />
      </Button>
    </section>
  );
}
