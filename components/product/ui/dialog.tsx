"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { usePortalContainer } from "../portal-scope";
import { IconButton } from "./button";

const overlay =
  "fixed inset-0 z-[70] bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-[pn-fade_160ms_ease-out]";

function Close() {
  return (
    <DialogPrimitive.Close asChild>
      <IconButton label="Close" variant="ghost" size="icon" className="size-8">
        <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </IconButton>
    </DialogPrimitive.Close>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const container = usePortalContainer();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={container ?? undefined}>
        <DialogPrimitive.Overlay className={overlay} />
        <DialogPrimitive.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-[71] w-[min(92vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-product border border-line bg-panel shadow-[var(--pn-shadow)] focus:outline-none data-[state=open]:animate-[pn-rise_180ms_cubic-bezier(0.22,1,0.36,1)]",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-[14px] font-medium text-fg">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-[12px] leading-5 text-muted">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <Close />
          </div>
          <div className="px-5 py-4">{children}</div>
          {footer ? (
            <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">
              {footer}
            </div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  width = "420px",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  const container = usePortalContainer();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={container ?? undefined}>
        <DialogPrimitive.Overlay className={overlay} />
        <DialogPrimitive.Content
          style={{ width: `min(100vw, ${width})` }}
          className="pn-scroll fixed inset-y-0 right-0 z-[71] flex flex-col overflow-y-auto border-l border-line bg-panel shadow-[var(--pn-shadow)] transition-transform duration-200 data-[state=closed]:translate-x-full data-[state=open]:translate-x-0 focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-[14px] font-medium text-fg">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-[12px] leading-5 text-muted">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <Close />
          </div>
          <div className="flex-1 px-5 py-4">{children}</div>
          {footer ? (
            <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-line bg-panel px-5 py-3.5">
              {footer}
            </div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
