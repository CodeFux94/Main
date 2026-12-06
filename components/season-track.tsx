import { diffDays, formatDayMonth, type ISODate } from "@/lib/dates";
import type { DeloadWeek, Phase, Race } from "@/lib/plan/types";

const shortName = (n: string) => n.replace(/^Enduro One\s+/i, "");

/**
 * Die ganze Saison auf einer Strecke: Phasen als Etappen, Entlastungswochen als Kerben,
 * Rennen als Fahnen, „heute“ als Markierung. Bereits Gefahrenes ist kräftig, Kommendes gedämpft.
 */
export function SeasonTrack({
  phases, races, deloads, today,
}: { phases: Phase[]; races: Race[]; deloads: DeloadWeek[]; today: ISODate }) {
  if (phases.length === 0 && races.length === 0) return null;
  const starts = [...phases.map((p) => p.start_date), ...races.map((r) => r.start_date)].sort();
  const ends = [...phases.map((p) => p.end_date), ...races.map((r) => r.end_date)].sort();
  const from = starts[0];
  const to = ends[ends.length - 1];
  const span = Math.max(1, diffDays(from, to) + 1);
  const pos = (d: ISODate) => Math.min(100, Math.max(0, (diffDays(from, d) / span) * 100));
  const width = (a: ISODate, b: ISODate) => Math.max(0.8, ((diffDays(a, b) + 1) / span) * 100);
  const todayPos = pos(today);
  const started = today >= from;
  const sortedRaces = [...races].sort((a, b) => a.start_date.localeCompare(b.start_date));

  return (
    <div
      role="img"
      aria-label={`Saison von ${formatDayMonth(from)} bis ${formatDayMonth(to)}: ${phases.length} Phasen, ${races.length} Rennen`}
    >
      {/* Fahnen */}
      <div className="relative h-6">
        {sortedRaces.map((r, i) => {
          const last = i === sortedRaces.length - 1 && pos(r.start_date) > 90;
          return (
            <span
              key={r.id}
              className="absolute bottom-0 flex flex-col items-center"
              style={{ left: `${pos(r.start_date)}%`, transform: last ? "translateX(-100%)" : "translateX(-1px)" }}
            >
              <span className="h-4 w-0.5 bg-yellow-400" />
            </span>
          );
        })}
      </div>

      {/* Strecke */}
      <div className="relative h-3.5">
        {phases.map((p) => {
          const past = p.end_date < today;
          const now = p.start_date <= today && today <= p.end_date;
          return (
            <span
              key={p.id}
              title={`${p.name}: ${formatDayMonth(p.start_date)}–${formatDayMonth(p.end_date)}`}
              className="absolute inset-y-0 rounded-[3px]"
              style={{
                left: `calc(${pos(p.start_date)}% + 1px)`,
                width: `calc(${width(p.start_date, p.end_date)}% - 2px)`,
                background: p.color,
                opacity: past || now ? 1 : 0.32,
                boxShadow: now ? "0 0 0 2px var(--bg), 0 0 0 3.5px var(--color-loam-200)" : undefined,
              }}
            />
          );
        })}
        {started && (
          <span
            className="absolute -inset-y-2 w-0.5 rounded bg-signal-500"
            style={{ left: `${todayPos}%`, boxShadow: "0 0 0 2px var(--bg)" }}
            aria-hidden
          />
        )}
      </div>

      {/* Entlastungswochen */}
      <div className="relative mt-1.5 h-1.5">
        {deloads.map((w) => (
          <span
            key={w.id}
            className="absolute inset-y-0 rounded-full bg-sky-400/70"
            style={{ left: `${pos(w.start_date)}%`, width: `${width(w.start_date, w.end_date)}%` }}
            title={`Entlastungswoche ${formatDayMonth(w.start_date)}`}
          />
        ))}
      </div>

      {/* Beschriftung */}
      <div className="relative mt-2 h-4 text-xs text-loam-400">
        <span className="absolute left-0">{formatDayMonth(from)}</span>
        {sortedRaces.map((r) => {
          // Beschriftung endet an der Fahne, so überlappen sich dicht liegende Rennen nicht
          const rightAligned = pos(r.start_date) > 20;
          return (
            <span
              key={r.id}
              className="absolute whitespace-nowrap font-medium text-yellow-300"
              style={{ left: `${pos(r.start_date)}%`, transform: rightAligned ? "translateX(calc(-100% - 5px))" : "translateX(5px)" }}
            >
              {shortName(r.name)}
            </span>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-loam-500">
        <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-0.5 bg-signal-500" /> heute</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-1.5 w-3 rounded-full bg-sky-400/70" /> Entlastungswoche</span>
      </div>
    </div>
  );
}
