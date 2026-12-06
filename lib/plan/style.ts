import type { SessionStatus, SessionType } from "./types";

export const TYPE_COLORS: Record<SessionType, string> = {
  strength: "var(--t-strength)", // violett
  intervals: "var(--t-intervals)", // rot
  mobility: "var(--t-mobility)", // türkis
  enduro: "var(--t-enduro)", // orange
  gravel: "var(--t-gravel)", // limette
  cardio: "var(--t-cardio)", // blau
  race: "var(--t-race)", // gelb
};

export const STATUS_CLASSES: Record<SessionStatus, string> = {
  planned: "bg-loam-800 text-loam-300",
  done: "bg-emerald-950 text-emerald-300",
  shifted: "bg-sky-950 text-sky-300",
  missed: "bg-red-950 text-red-300",
  cancelled: "bg-loam-800 text-loam-500 line-through",
};
