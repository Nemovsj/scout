"use client";

import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { usePortalContainer } from "../portal-scope";

export type DropdownItem = {
  label: string;
  icon?: LucideIcon;
  onSelect?: () => void;
  danger?: boolean;
  separatorBefore?: boolean;
};

export function Dropdown({
  trigger,
  items,
  align = "end",
  label,
  className,
}: {
  trigger: ReactNode;
  items: DropdownItem[];
  align?: "start" | "center" | "end";
  label?: string;
  className?: string;
}) {
  const container = usePortalContainer();
  return (
    <DropdownPrimitive.Root>
      <DropdownPrimitive.Trigger asChild>{trigger}</DropdownPrimitive.Trigger>
      <DropdownPrimitive.Portal container={container ?? undefined}>
        <DropdownPrimitive.Content
          align={align}
          sideOffset={6}
          aria-label={label}
          className={cn(
            "z-[80] max-h-[min(70vh,420px)] min-w-48 overflow-y-auto rounded-tile border border-line-strong bg-panel p-1 shadow-[var(--pn-shadow)]",
            className,
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label}>
                {item.separatorBefore ? (
                  <DropdownPrimitive.Separator className="my-1 h-px bg-line" />
                ) : null}
                <DropdownPrimitive.Item
                  onSelect={item.onSelect}
                  className={cn(
                    "flex cursor-pointer select-none items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[12.5px] outline-none transition-colors data-[highlighted]:bg-tile",
                    item.danger ? "text-[#c0573f]" : "text-fg",
                  )}
                >
                  {Icon ? (
                    <Icon aria-hidden="true" className="size-3.5 text-muted" strokeWidth={1.75} />
                  ) : null}
                  {item.label}
                </DropdownPrimitive.Item>
              </div>
            );
          })}
        </DropdownPrimitive.Content>
      </DropdownPrimitive.Portal>
    </DropdownPrimitive.Root>
  );
}
