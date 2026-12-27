"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from "lucide-react";
import type { LayoutSection } from "@/lib/profile";
import type { ProfileStat } from "@/lib/people";
import { useBackClose } from "@/lib/useBackClose";

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-6 w-10 shrink-0 items-center justify-start max-lg:h-11 max-lg:w-12 max-lg:justify-center"
    >
      <span
        aria-hidden="true"
        className={`flex h-6 w-10 items-center rounded-full transition-colors ${
          checked ? "bg-[var(--ink)]" : "bg-[var(--rule-strong)]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block size-[18px] rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-[20px]" : "translate-x-[3px]"
          }`}
        />
      </span>
    </button>
  );
}

function OrderButtons({
  index,
  total,
  onMove,
  label,
}: {
  index: number;
  total: number;
  onMove: (from: number, to: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onMove(index, index - 1)}
        disabled={index === 0}
        aria-label={`Move ${label} up`}
        className="app-icon-btn size-7 border app-rule disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ChevronUp size={13} />
      </button>
      <button
        type="button"
        onClick={() => onMove(index, index + 1)}
        disabled={index === total - 1}
        aria-label={`Move ${label} down`}
        className="app-icon-btn size-7 border app-rule disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ChevronDown size={13} />
      </button>
    </div>
  );
}

/** Choose which profile sections and stats show, and change their order. */
export function ProfileArrangeButton({
  sections: initialSections,
  stats: initialStats,
}: {
  sections: LayoutSection[];
  stats: ProfileStat[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sections, setSections] = useState(initialSections);
  const [stats, setStats] = useState(
    initialStats.map((stat) => ({ ...stat, visible: stat.visible !== false })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeDialog = useBackClose(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeDialog();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, closeDialog]);

  async function save() {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/profile/layout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: sections.map((section) => ({
            id: section.id,
            visible: section.visible,
          })),
          stats: stats.map((stat) => ({ id: stat.id, visible: stat.visible })),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save the layout.");
        return;
      }
      closeDialog();
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="app-btn-quiet gap-1.5"
      >
        <SlidersHorizontal size={14} aria-hidden="true" />
        Arrange
      </button>

      {open ? (
        <div
          className="app app-modal fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Arrange profile"
            className="app-modal-panel pop-in max-h-[88vh] w-full max-w-[440px] overflow-y-auto rounded-[1.25rem] border app-rule bg-[var(--paper)] p-5 shadow-[var(--shadow-pop)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  Arrange profile
                </h2>
                <p className="app-muted mt-0.5 text-[12.5px]">
                  Choose what shows and the order it appears.
                </p>
              </div>
              <button
                type="button"
                onClick={() => closeDialog()}
                aria-label="Close arrange dialog"
                className="app-icon-btn -mr-1 -mt-1"
              >
                <X size={17} />
              </button>
            </div>

            <h3 className="app-eyebrow mt-5">Sections</h3>
            <ul className="mt-2 divide-y app-rule rounded-xl border app-rule">
              {sections.map((section, index) => (
                <li key={section.id} className="flex items-center gap-2 px-3 py-2.5">
                  <Switch
                    label={`Show ${section.id} section`}
                    checked={section.visible}
                    onChange={(value) =>
                      setSections((current) =>
                        current.map((item) =>
                          item.id === section.id ? { ...item, visible: value } : item,
                        ),
                      )
                    }
                  />
                  <span className="min-w-0 flex-1 text-[13px] font-medium capitalize text-[var(--ink)]">
                    {section.id === "sports"
                      ? "Sports"
                      : section.id === "details"
                        ? "Athlete / staff details"
                        : section.id}
                  </span>
                  <OrderButtons
                    index={index}
                    total={sections.length}
                    label={section.id}
                    onMove={(from, to) =>
                      setSections((current) => move(current, from, to))
                    }
                  />
                </li>
              ))}
            </ul>

            <h3 className="app-eyebrow mt-5">Key stats</h3>
            {stats.length === 0 ? (
              <p className="app-faint mt-2 text-[12.5px]">
                Add stats in Edit profile first.
              </p>
            ) : (
              <ul className="mt-2 divide-y app-rule rounded-xl border app-rule">
                {stats.map((stat, index) => (
                  <li key={stat.id} className="flex items-center gap-2 px-3 py-2.5">
                    <Switch
                      label={`Show stat ${stat.label}`}
                      checked={stat.visible}
                      onChange={(value) =>
                        setStats((current) =>
                          current.map((item) =>
                            item.id === stat.id ? { ...item, visible: value } : item,
                          ),
                        )
                      }
                    />
                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink)]">
                      <span className="font-medium">{stat.value}</span>{" "}
                      <span className="app-muted">{stat.label}</span>
                    </span>
                    <OrderButtons
                      index={index}
                      total={stats.length}
                      label={stat.label}
                      onMove={(from, to) => setStats((current) => move(current, from, to))}
                    />
                  </li>
                ))}
              </ul>
            )}

            {error ? (
              <p role="alert" className="mt-3 text-[12px] text-[var(--danger)]">
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button type="button" onClick={() => closeDialog()} className="app-btn-quiet">
                Cancel
              </button>
              <button type="button" onClick={() => void save()} disabled={saving} className="app-btn">
                {saving ? "Saving…" : "Save layout"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
