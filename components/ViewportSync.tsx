"use client";

import { useEffect } from "react";

/**
 * Keeps CSS helpers in step with the real visible viewport on phones and
 * tablets. When the on-screen keyboard opens, the visual viewport shrinks but
 * the layout viewport does not. The variables let full-screen dialogs, chat
 * composers, and sticky save bars stay above the keyboard.
 *
 * --app-vvh   visible viewport height in px
 * --app-vvtop visual viewport top offset in px
 * --app-kb    height of the area covered by the keyboard in px
 */
export function ViewportSync() {
  useEffect(() => {
    const root = document.documentElement;

    const update = () => {
      const vv = window.visualViewport;
      const height = vv ? vv.height : window.innerHeight;
      const top = vv ? vv.offsetTop : 0;
      const keyboard = vv
        ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
        : 0;
      root.style.setProperty("--app-vvh", `${Math.round(height)}px`);
      root.style.setProperty("--app-vvtop", `${Math.round(top)}px`);
      root.style.setProperty("--app-kb", `${Math.round(keyboard)}px`);
    };

    update();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);

    // On touch devices, keep the focused field centered so the keyboard does
    // not hide it or the save button directly below it.
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") return;
      if (
        typeof window.matchMedia === "function" &&
        !window.matchMedia("(max-width: 1023px)").matches
      ) {
        return;
      }
      const type = (target.getAttribute("type") || "").toLowerCase();
      if (["file", "checkbox", "radio", "range", "hidden"].includes(type)) {
        return;
      }
      window.setTimeout(() => {
        if (document.activeElement !== target) return;
        target.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 280);
    };
    document.addEventListener("focusin", onFocus);

    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  return null;
}
