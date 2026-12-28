"use client";

import { useEffect, useState } from "react";

type PushState = "checking" | "off" | "on" | "unavailable" | "denied";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

async function getRegistration(timeoutMs = 3000) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return null;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
  } catch {
    return null;
  }
}

const NOT_AVAILABLE =
  "Web push needs the production build on localhost or an HTTPS link, plus a browser that supports push. On iPhone, add Scout to your Home Screen first (iOS 16.4+).";

/**
 * Opt-in button for team push notifications.
 * Hides nothing about the current state: tells the tester why it can't be
 * turned on here (dev server, plain HTTP LAN link, denied permission, old iOS).
 */
export function PushOptIn() {
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Checking this device…");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (!cancelled) {
          setState("unavailable");
          setMessage("This browser does not support web push.");
        }
        return;
      }

      const registration = await getRegistration(1500);
      if (cancelled) return;
      if (!registration) {
        setState("unavailable");
        setMessage(NOT_AVAILABLE);
        return;
      }
      if (Notification.permission === "denied") {
        setState("denied");
        setMessage(
          "Notifications are blocked for this site. Allow them in your browser settings, then try again.",
        );
        return;
      }
      if (Notification.permission === "granted") {
        const existing = await registration.pushManager.getSubscription();
        if (cancelled) return;
        if (existing) {
          setState("on");
          setMessage("Push notifications are on for this device.");
          return;
        }
      }
      setState("off");
      setMessage("Opt in to get team announcements and calendar changes on this device.");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function turnOn() {
    setBusy(true);
    try {
      const registration = await getRegistration(4000);
      if (!registration) {
        setState("unavailable");
        setMessage(NOT_AVAILABLE);
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        setMessage(
          permission === "denied"
            ? "Notifications are blocked for this site. Allow them in your browser settings, then try again."
            : "Permission was not granted. Tap the button again to allow notifications.",
        );
        return;
      }

      const configResponse = await fetch("/api/push/config");
      const config = (await configResponse.json()) as {
        configured?: boolean;
        publicKey?: string | null;
      };
      if (!config.configured || !config.publicKey) {
        setState("unavailable");
        setMessage(
          "Web push keys are not set on this server (NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY).",
        );
        return;
      }

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.publicKey) as BufferSource,
        });
      }
      const save = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!save.ok) {
        const data = (await save.json().catch(() => ({}))) as { error?: string };
        setMessage(data.error ?? "Could not save the push subscription.");
        return;
      }
      setState("on");
      setMessage("Push notifications are on for this device.");
    } catch {
      setState("unavailable");
      setMessage(
        "Could not turn on push notifications here. On a phone this usually means the app is not installed to the home screen, or the link is not HTTPS.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const registration = await getRegistration(1500);
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;
      if (subscription) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        }).catch(() => null);
        await subscription.unsubscribe().catch(() => null);
      }
      setState("off");
      setMessage("Push notifications are off for this device.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-[220px]">
          <p className="text-sm font-semibold">Push notifications</p>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
            In-app alerts always appear here. Turn on push to get them on this device
            when Scout isn&apos;t open.
          </p>
        </div>
        {state === "on" ? (
          <button
            type="button"
            className="app-btn-quiet"
            onClick={turnOff}
            disabled={busy}
          >
            {busy ? "Working…" : "Turn off push"}
          </button>
        ) : (
          <button
            type="button"
            className="app-btn"
            onClick={turnOn}
            disabled={busy || state === "checking" || state === "unavailable" || state === "denied"}
          >
            {busy ? "Turning on…" : state === "checking" ? "Checking…" : "Turn on notifications"}
          </button>
        )}
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--muted)]" role="status">
        {message}
      </p>
    </div>
  );
}
