import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, formatRange, formatTime, isoWeekNumber, startOfWeek, type ISODate } from "@/lib/dates";
import { getSessions } from "@/lib/data";
import { sessionStatus } from "@/lib/plan/status";
import { sendPush } from "@/lib/push";
import { getWeeklyReport } from "@/lib/reports/service";

const nf = (v: number, d = 0) => v.toLocaleString("de-DE", { maximumFractionDigits: d });

/** Morgens: eine Nachricht mit allen heute noch offenen Einheiten. Ruhetag → keine Nachricht. */
export async function notifyToday(admin: SupabaseClient, today: ISODate) {
  const open = (await getSessions(admin, today, today)).filter((s) => sessionStatus(s, today) === "planned");
  if (open.length === 0) return { sent: 0, skipped: "keine Einheit heute" };

  const line = (s: (typeof open)[number]) => {
    const t = s.start_time ? `${formatTime(s.start_time)} ` : "";
    const d = s.target_min != null ? ` (${formatRange(s.target_min, s.target_max)})` : "";
    return `${t}${s.title}${d}`;
  };
  const payload =
    open.length === 1
      ? { title: "Heute im Plan", body: line(open[0]), url: "/", tag: `heute-${today}` }
      : { title: `Heute ${open.length} Einheiten`, body: open.map(line).join("\n"), url: "/", tag: `heute-${today}` };
  return sendPush(admin, "daily", payload, { ref: today, dedupe: true });
}

/**
 * Wochenreview der Vorwoche liegt vor → einmal melden. Nur Montag bis Mittwoch,
 * damit beim erstmaligen Aktivieren keine alten Berichte nachträglich gemeldet werden.
 */
export async function notifyWeeklyReport(admin: SupabaseClient, today: ISODate) {
  const thisWeek = startOfWeek(today);
  if (today > addDays(thisWeek, 2)) return { sent: 0, skipped: "nur Montag bis Mittwoch" };
  const weekStart = addDays(thisWeek, -7);
  const report = await getWeeklyReport(admin, weekStart);
  if (!report) return { sent: 0, skipped: "kein Wochenreview vorhanden" };
  const s = report.data.stats;
  const body = [
    s.planned > 0 ? `${s.done} von ${s.planned} Einheiten` : null,
    `${nf(s.hours, 1)} h`,
    s.elevation > 0 ? `${nf(s.elevation)} hm` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return sendPush(
    admin,
    "weekly",
    { title: `Wochenreview KW ${isoWeekNumber(weekStart)} ist da`, body, url: `/berichte/woche/${weekStart}`, tag: `woche-${weekStart}` },
    { ref: weekStart, dedupe: true },
  );
}
