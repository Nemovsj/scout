"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** Shows a small banner while the device is offline. */
export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(navigator.onLine === false);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="offline-banner"
      data-testid="offline-banner"
    >
      <WifiOff size={14} aria-hidden="true" />
      You are offline. Check your connection.
    </div>
  );
}
