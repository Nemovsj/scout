"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

/**
 * Portalled UI (dialogs, menus, tooltips) must mount inside the element that
 * owns the product tokens, otherwise it falls back to unstyled colors outside
 * the app root.
 */
const PortalContainerContext = createContext<HTMLElement | null>(null);

export function PortalScope({
  children,
  className,
  theme,
  id,
}: {
  children: ReactNode;
  className?: string;
  theme?: "light" | "dark";
  id?: string;
}) {
  const [node, setNode] = useState<HTMLElement | null>(null);

  return (
    <PortalContainerContext.Provider value={node}>
      <div ref={setNode} className={className} data-theme={theme} id={id}>
        {children}
      </div>
    </PortalContainerContext.Provider>
  );
}

export function usePortalContainer() {
  return useContext(PortalContainerContext);
}
