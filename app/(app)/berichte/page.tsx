import type { Metadata } from "next";
import Link from "next/link";
import { addDays, formatDate, formatDayMonth, isoWeekNumber, startOfWeek, todayISO } from "@/lib/dates";
import { getPhases, requireUser } from "@/lib/data";
import { phaseForDate } from "@/lib/plan/generate";
import { listReports, REPORTS_MIGRATION_HINT } from "@/lib/reports/service";
import { PageHeader } from "@/components/page-header";
import { IconChevronRight } from "@/components/icons";
import { ActionButton } from "@/components/action-button";
import { generateReportsAction } from "./actions";

export const metadata: Metadata = { title: "Berichte" };
export const maxDuration = 60;

const nf = (v: number, d = 0) => v.toLocaleString("de-DE", { maximumFractionDigits: d });

export default async function BerichtePage() {
  const { supabase } = await requireUser();
  const today = todayISO();
  const current = startOfWeek(today);
  const [{ missingSchema, weekly, phase }, phases] = await Promise.all([listReports(supabase), getPhases(supabase)]);
  const running = phaseForDate(phases, today);

  return (
    <>
      <PageHeader title="Berichte" subtitle="Jeden Montag automatisch, dazu ein Phasenbericht am Ende jeder Phase" />

      {missingSchema && <div className="card mb-4 text-sm text-amber-400">{REPORTS_MIGRATION_HINT}</div>}

      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        <Link href={`/berichte/woche/${current}`} className="card group block p-5 hover:bg-loam-800">
          <div className="text-xs text-loam-400">Laufende Woche</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="num text-5xl text-loam-50">KW {isoWeekNumber(current)}</span>
            <span className="text-sm font-medium text-signal-400">Vorschau ansehen</span>
          </div>
          <div className="mt-1 text-xs text-loam-500">
            {formatDayMonth(current)}–{formatDate(addDays(current, 6))} · Stand jetzt, wird Montag gespeichert
          </div>
        </Link>
        {running && running.kind !== "pause" ? (
          <Link href={`/berichte/phase/${running.id}`} className="card block p-5 hover:bg-loam-800">
            <div className="text-xs text-loam-400">Laufende Phase</div>
            <div className="mt-1 flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: running.color }} />
              <span className="text-xl font-semibold leading-tight">{running.name.split(" – ")[0]}</span>
            </div>
            <div className="mt-1 text-xs text-loam-500">Zwischenstand ansehen · bis {formatDate(running.end_date)}, Bericht folgt nach Phasenende</div>
          </Link>
        ) : (
          <div className="card p-5">
            <div className="text-xs text-loam-400">Archiv</div>
            <div className="mt-1 text-sm text-loam-300">
              {weekly.length} {weekly.length === 1 ? "Wochenreview" : "Wochenreviews"} · {phase.length}{" "}
              {phase.length === 1 ? "Phasenbericht" : "Phasenberichte"}
            </div>
          </div>
        )}
      </div>

      {phase.length > 0 && (
        <section className="mb-8" aria-labelledby="phasen-h">
          <h2 id="phasen-h" className="mb-2 text-lg font-semibold">Phasenberichte</h2>
          <ul className="divide-y divide-loam-800 overflow-hidden rounded-xl bg-loam-900 ring-1 ring-loam-800">
            {phase.map((p) => (
              <li key={p.phase_id}>
                <Link href={`/berichte/phase/${p.phase_id}`} className="flex items-center gap-3 p-4 hover:bg-loam-800">
                  <span className="h-8 w-1.5 shrink-0 rounded" style={{ background: p.data.phase.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{p.data.phase.name}</div>
                    <div className="text-xs text-loam-500">
                      {formatDate(p.data.phase.start_date)} – {formatDate(p.data.phase.end_date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="num text-2xl text-loam-50">{Math.round(p.data.completion * 100)} %</div>
                    <div className="text-xs text-loam-500">{nf(p.data.totals.hours, 1)} h</div>
                  </div>
                  <IconChevronRight width={18} className="shrink-0 text-loam-600" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="wochen-h">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h2 id="wochen-h" className="text-lg font-semibold">Wochenreviews</h2>
          {!missingSchema && (
            <ActionButton action={generateReportsAction} label="Fehlende Berichte erstellen" className="btn-ghost -mr-3 px-3 py-1.5 text-xs" />
          )}
        </div>
        {weekly.length === 0 ? (
          <div className="card text-sm text-loam-500">
            Noch keine Berichte. Das erste Wochenreview erscheint am Montag nach der ersten Trainingswoche.
          </div>
        ) : (
          <ul className="divide-y divide-loam-800 overflow-hidden rounded-xl bg-loam-900 ring-1 ring-loam-800">
            {weekly.map((w) => {
              const d = w.data;
              const full = d.stats.planned > 0 && d.stats.done === d.stats.planned;
              return (
                <li key={w.week_start}>
                  <Link href={`/berichte/woche/${w.week_start}`} className="flex items-center gap-3 p-4 hover:bg-loam-800">
                    <div className="w-14 shrink-0">
                      <div className="text-xs text-loam-500">KW</div>
                      <div className="num text-3xl text-loam-50">{d.kw}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">
                        {formatDayMonth(d.weekStart)}–{formatDate(d.weekEnd)}
                        {d.deload ? <span className="ml-2 text-xs font-normal text-sky-300">Entlastung</span> : null}
                      </div>
                      <div className="text-xs text-loam-400">
                        {d.phase?.name ?? "außerhalb des Plans"} · {nf(d.stats.hours, 1)} h · {nf(d.stats.elevation)} hm · TRIMP {nf(d.stats.trimp)}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-loam-500">{d.highlights[0]}</div>
                    </div>
                    {d.stats.planned > 0 && (
                      <span className={`badge shrink-0 ${full ? "bg-emerald-950 text-emerald-300" : "bg-loam-800 text-loam-300"}`}>
                        {d.stats.done}/{d.stats.planned}
                      </span>
                    )}
                    <IconChevronRight width={18} className="shrink-0 text-loam-600" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
