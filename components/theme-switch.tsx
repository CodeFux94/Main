"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY, THEME_MODES, type ThemeMode } from "@/lib/theme";

declare global {
  interface Window {
    __applyTheme?: () => void;
  }
}

const listeners = new Set<() => void>();
const read = (): ThemeMode => {
  try {
    const m = localStorage.getItem(THEME_KEY);
    return m === "light" || m === "system" ? m : "dark";
  } catch {
    return "dark";
  }
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

export function ThemeSwitch() {
  const mode = useSyncExternalStore(subscribe, read, () => "dark" as ThemeMode);
  const choose = (m: ThemeMode) => {
    try {
      localStorage.setItem(THEME_KEY, m);
    } catch {
      /* Speicher gesperrt: Auswahl gilt nur bis zum Neuladen */
    }
    window.__applyTheme?.();
    listeners.forEach((l) => l());
  };
  return (
    <div role="radiogroup" aria-label="Darstellung" className="grid grid-cols-3 gap-1 rounded-lg bg-loam-950 p-1 ring-1 ring-loam-800">
      {THEME_MODES.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={mode === o.value}
          onClick={() => choose(o.value)}
          className={`min-h-10 rounded-md px-2 text-sm font-medium transition ${
            mode === o.value ? "bg-loam-700 text-loam-50" : "text-loam-400 hover:text-loam-100"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
