"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "scout-theme";
const CHANGE_EVENT = "scout-theme-change";

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  try {
    window.localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light");
  } catch {
    /* Storage can be blocked; the theme still applies for this session. */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Shared theme state so the top bar and settings stay in sync. */
export function useTheme() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const sync = () => setDark(document.documentElement.classList.contains("dark"));
    window.addEventListener(CHANGE_EVENT, sync);
    return () => window.removeEventListener(CHANGE_EVENT, sync);
  }, []);

  const setTheme = useCallback((next: "light" | "dark") => {
    applyTheme(next === "dark");
  }, []);

  const toggle = useCallback(() => {
    applyTheme(!document.documentElement.classList.contains("dark"));
  }, []);

  return { dark, setTheme, toggle };
}
