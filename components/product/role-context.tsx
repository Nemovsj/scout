"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { roleLabels, viewers } from "@/data/mock";
import type { Person, Role } from "@/data/mock";

type RoleContextValue = {
  role: Role;
  viewer: Person;
  setRole: (role: Role) => void;
  label: string;
};

const RoleContext = createContext<RoleContextValue | null>(null);

const STORAGE_KEY = "scout-role";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>("athlete");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as Role | null;
      if (saved && saved in viewers) setRoleState(saved);
    } catch {
      /* Storage can be blocked; the default role still works. */
    }
  }, []);

  const setRole = useCallback((next: Role) => {
    setRoleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* Ignore storage failures. */
    }
  }, []);

  return (
    <RoleContext.Provider
      value={{ role, viewer: viewers[role], setRole, label: roleLabels[role] }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const value = useContext(RoleContext);
  if (!value) throw new Error("useRole must be used inside RoleProvider");
  return value;
}
