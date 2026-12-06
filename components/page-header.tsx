import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div>
        <h1 className="num text-5xl text-loam-50">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-loam-400">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
