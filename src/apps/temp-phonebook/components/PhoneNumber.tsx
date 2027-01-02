import { useEffect, useRef } from "react";

const LONG_PRESS = 500;

interface PhoneNumberProps {
  phone: string;
  label: string;
  /** Shows a message to the user. */
  onMessage: (message: string) => void;
}

/** Phone number that is copied with a long press, or Enter on a keyboard. */
export function PhoneNumber({ phone, label, onMessage }: PhoneNumberProps) {
  const timer = useRef<number | undefined>(undefined);
  const retryOnRelease = useRef(false);
  const touch = useRef(false);

  const copy = async () => {
    await navigator.clipboard.writeText(phone);
    onMessage("Number copied to clipboard");
  };
  const copyOrFail = () => {
    copy().catch(() => onMessage("Couldn't copy the number"));
  };
  const stop = () => window.clearTimeout(timer.current);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      title="Long press to copy"
      aria-label={`${label}, copy number`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        touch.current = event.pointerType !== "mouse";
        retryOnRelease.current = false;
        stop();
        timer.current = window.setTimeout(() => {
          // Safari only allows copying once the finger is lifted.
          copy().catch(() => {
            retryOnRelease.current = true;
          });
        }, LONG_PRESS);
      }}
      onPointerUp={() => {
        stop();
        if (retryOnRelease.current) {
          retryOnRelease.current = false;
          copyOrFail();
        }
      }}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => {
        // A long touch would otherwise open the browser's menu.
        if (touch.current) event.preventDefault();
      }}
      onClick={(event) => {
        // detail is 0 for keyboard and screen reader activation.
        if (event.detail === 0) copyOrFail();
      }}
      className="rounded-sm text-left text-sm wrap-anywhere text-muted-foreground tabular-nums outline-none select-none [-webkit-touch-callout:none] hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {label}
    </button>
  );
}
