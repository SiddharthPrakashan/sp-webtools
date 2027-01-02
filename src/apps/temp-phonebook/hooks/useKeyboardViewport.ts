import { useEffect, useState, type RefObject } from "react";

/** Smaller height changes are browser toolbars, not a keyboard. */
const MIN_KEYBOARD_HEIGHT = 120;

/**
 * Height in pixels left above the on-screen keyboard while `input` has focus,
 * otherwise null. The keyboard covers the page instead of resizing it, which
 * would hide the results above a search box at the bottom of the screen.
 */
export function useKeyboardViewport(input: RefObject<HTMLInputElement | null>) {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const onResize = () => {
      const open =
        input.current !== null &&
        document.activeElement === input.current &&
        viewport.scale < 1.01 && // Not pinch-zoomed.
        document.documentElement.clientHeight - viewport.height >
          MIN_KEYBOARD_HEIGHT;
      setHeight(open ? viewport.height : null);
      // Undo the scrolling the browser did to reveal the input.
      if (open) window.scrollTo(0, 0);
    };

    viewport.addEventListener("resize", onResize);
    return () => viewport.removeEventListener("resize", onResize);
  }, [input]);

  return height;
}
