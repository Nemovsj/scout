"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/cn";

export function Tabs({
  items,
  value,
  onValueChange,
  className,
}: {
  items: { value: string; label: string; count?: number }[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  return (
    <TabsPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      className={className}
    >
      <TabsPrimitive.List
        aria-label="Views"
        className="flex items-center gap-5 overflow-x-auto border-b border-line"
      >
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            className={cn(
              "relative -mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent pb-3 pt-1 text-[12.5px] text-muted transition-colors duration-150 hover:text-fg",
              "data-[state=active]:border-lime-strong data-[state=active]:text-fg",
            )}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span className="font-data text-[10px] text-muted">{item.count}</span>
            ) : null}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
