"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Lets the browser / phone back gesture close a dialog instead of leaving the
 * page. While `open` is true, one history entry is added; pressing back pops
 * it and calls onClose. Closing from the UI should call `close()` instead of
 * onClose so the extra entry is popped cleanly.
 */
export function useBackClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    try {
      window.history.pushState(
        {
          ...(window.history.state || {}),
          __scoutDialog: Date.now(),
        },
        "",
      );
      pushedRef.current = true;
    } catch {
      pushedRef.current = false;
    }

    const onPopState = () => {
      pushedRef.current = false;
      closeRef.current();
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, [open]);

  return useCallback(() => {
    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back();
    } else {
      closeRef.current();
    }
  }, []);
}
