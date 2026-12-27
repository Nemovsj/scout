"use client";

import { X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./button";

type Toast = { id: number; message: string; tone: "default" | "error" };
type ToastContextValue = { push: (message: string, tone?: Toast["tone"]) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((message: string, tone: Toast["tone"] = "default") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-pill border border-line-strong bg-panel py-2 pl-4 pr-2 shadow-[var(--pn-shadow)]",
              toast.tone === "error" && "border-[#c0573f]/50",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                toast.tone === "error" ? "bg-[#c0573f]" : "bg-lime",
              )}
            />
            <p className="flex-1 text-[12.5px] text-fg">{toast.message}</p>
            <IconButton
              label="Dismiss"
              size="icon"
              className="size-7"
              onClick={() => dismiss(toast.id)}
            >
              <X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            </IconButton>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider");
  return value;
}

/** Fires a demo toast shortly after mount, used by the design page. */
export function useAutoToast(message: string, delay = 600) {
  const { push } = useToast();
  useEffect(() => {
    const timer = window.setTimeout(() => push(message), delay);
    return () => window.clearTimeout(timer);
  }, [message, push, delay]);
}
