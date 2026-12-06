import type { ReactNode } from "react";

/** Kennzahl: Bezeichnung · Wert · optionale Veränderung · optionaler Zusatz. Sitzt flach in einem gemeinsamen Raster. */
export function StatTile({
  label,
  value,
  unit,
  delta,
  sub,
  children,
}: {
  label: string;
  value: string;
  unit?: string;
  /** Veränderung in %, neutral eingefärbt (mehr ist nicht automatisch besser) */
  delta?: number | null;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="bg-loam-900 p-4">
      <div className="text-xs text-loam-400">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="num text-4xl text-loam-50">{value}</span>
        {unit && <span className="text-sm text-loam-400">{unit}</span>}
      </div>
      {delta != null && (
        <div className="mt-1 text-xs text-loam-400">
          {delta > 0 ? "▲" : delta < 0 ? "▼" : "■"} {delta > 0 ? "+" : ""}
          {delta} %
        </div>
      )}
      {sub && <div className="mt-1 text-xs text-loam-500">{sub}</div>}
      {children}
    </div>
  );
}

/** Rahmen für mehrere Kennzahlen: ein gemeinsames Raster statt einzelner Karten. */
export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-loam-800 ring-1 ring-loam-800 md:grid-cols-4">
      {children}
    </div>
  );
}
