"use client";

import { useActionState, useState, useTransition } from "react";
import {
  cancelSessionAction,
  changeSessionAction,
  indoorAlternativeAction,
  resetSessionAction,
  type ActionResult,
} from "@/app/(app)/kalender/actions";
import { INDOOR_BELOW_C, indoorAlternative } from "@/lib/plan/indoor-alternative";
import { formatDayMonth, formatRange, formatShort, formatTime } from "@/lib/dates";
import {
  EDITABLE_SESSION_TYPES,
  plannedTypeOf,
  SESSION_TYPE_LABELS,
  STATUS_LABELS,
  type PlanOverride,
  type PlannedSession,
  type SessionStatus,
} from "@/lib/plan/types";
import { STATUS_CLASSES, TYPE_COLORS } from "@/lib/plan/style";
import { ActivityLine } from "./activity-line";

interface Props {
  session: PlannedSession;
  status: SessionStatus;
  hasOverride: boolean;
  /** aktuelle manuelle Änderung (für die Vorbelegung des Formulars) */
  override?: PlanOverride;
  compact?: boolean;
}

export function SessionCard({ session: s, status, hasOverride, override: o, compact }: Props) {
  const [mode, setMode] = useState<"view" | "change">("view");
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<ActionResult>({});
  const [moveState, moveAction, movePending] = useActionState<ActionResult, FormData>(async (prev, fd) => {
    const r = await changeSessionAction(prev, fd);
    if (r.ok) setMode("view");
    return r;
  }, {});

  const run = (fn: () => Promise<ActionResult>) => startTransition(async () => setMsg(await fn()));
  // Verschieben/Absagen nur für offene Einheiten; Zurücksetzen immer, wenn manuell geändert
  const editable = s.session_type !== "race" && status !== "done" && status !== "shifted";
  const resettable = s.session_type !== "race" && hasOverride;
  const moved = s.date !== s.original_date;
  const plannedType = plannedTypeOf(s.slot_key);
  const replaced = s.session_type !== "race" && s.session_type !== plannedType;
  // Studio-Alternative nur für offene Rad-Einheiten draußen
  const indoor = editable && !s.cancelled ? indoorAlternative(s) : null;

  return (
    <div
      className={`rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 ${s.cancelled ? "opacity-60" : ""}`}
      style={{ borderLeft: `4px solid ${TYPE_COLORS[s.session_type]}` }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className={`font-semibold leading-tight ${s.cancelled ? "line-through" : ""}`}>{s.title}</div>
          <div className="mt-0.5 text-xs text-zinc-400">
            {s.start_time ? `${formatTime(s.start_time)} Uhr` : "ganztägig"}
            {s.target_min != null && ` · ${formatRange(s.target_min, s.target_max)}`}
            {moved && ` · verschoben vom ${formatDayMonth(s.original_date)}`}
          </div>
          {replaced && <div className="mt-0.5 text-xs text-sky-300">statt {SESSION_TYPE_LABELS[plannedType]}</div>}
          {s.note && !compact && <div className="mt-1 text-xs italic text-zinc-500">{s.note}</div>}
        </div>
        <span className={`badge shrink-0 ${STATUS_CLASSES[status]}`}>{STATUS_LABELS[status]}</span>
      </div>
      {s.activity && (
        <div className="mt-2 rounded-lg bg-zinc-900 p-2">
          {status === "shifted" && (
            <div className="mb-0.5 text-[11px] text-sky-300">erledigt am {formatShort(s.activity.local_date)}</div>
          )}
          <ActivityLine a={s.activity} showName={!compact} />
        </div>
      )}

      {!compact && (editable || resettable) && mode === "view" && (
        <div className="mt-2 flex flex-wrap gap-2">
          {editable && !s.cancelled && (
            <>
              <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setMode("change")} disabled={pending}>
                Ändern
              </button>
              <button
                className="btn-ghost px-3 py-1.5 text-xs"
                disabled={pending}
                onClick={() => {
                  if (confirm(`„${s.title}“ am ${formatShort(s.date)} absagen?`)) run(() => cancelSessionAction(s.slot_key));
                }}
              >
                Absagen
              </button>
            </>
          )}
          {hasOverride && (
            <button className="btn-ghost px-3 py-1.5 text-xs" disabled={pending} onClick={() => run(() => resetSessionAction(s.slot_key))}>
              {s.cancelled ? "Wieder einplanen" : "Zurücksetzen"}
            </button>
          )}
        </div>
      )}

      {!compact && indoor && mode === "view" && (
        <details className="mt-2 rounded-lg border border-zinc-800 bg-zinc-900/60 p-2 text-xs">
          <summary className="cursor-pointer font-medium text-sky-300">
            Zu kalt oder dunkel? Studio-Alternative (unter {INDOOR_BELOW_C} °C)
          </summary>
          <div className="mt-2 text-zinc-400">
            {indoor.title} · {formatRange(indoor.min, indoor.max)}
          </div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-zinc-300">
            {indoor.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
          <button
            className="btn-secondary mt-2 px-3 py-1.5 text-xs"
            disabled={pending}
            onClick={() => run(() => indoorAlternativeAction(s.slot_key))}
          >
            Studio-Alternative übernehmen
          </button>
        </details>
      )}

      {mode === "change" && (
        <form action={moveAction} className="mt-3 grid grid-cols-2 gap-2">
          <input type="hidden" name="slot_key" value={s.slot_key} />
          <label className="col-span-2">
            <span className="label">Training</span>
            <select name="session_type" defaultValue={s.session_type} className="input py-2 text-sm">
              {EDITABLE_SESSION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {SESSION_TYPE_LABELS[t]}
                  {t === plannedType ? " (geplant)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-1">
            <span className="label">Datum</span>
            <input type="date" name="new_date" defaultValue={s.date} required className="input py-2 text-sm" />
          </label>
          <label className="col-span-1">
            <span className="label">Uhrzeit</span>
            <input type="time" name="new_time" defaultValue={formatTime(s.start_time)} className="input py-2 text-sm" />
          </label>
          <label className="col-span-2">
            <span className="label">Titel (optional)</span>
            <input
              name="title"
              defaultValue={o?.new_title ?? ""}
              maxLength={80}
              className="input py-2 text-sm"
              placeholder="z. B. Laufband 45 min, Dehnen & Faszienrolle"
            />
          </label>
          <label className="col-span-1">
            <span className="label">Dauer von (min)</span>
            <input
              type="number"
              name="duration_min"
              min={5}
              max={600}
              inputMode="numeric"
              defaultValue={o?.new_duration_min ?? ""}
              placeholder={s.target_min != null ? String(s.target_min) : ""}
              className="input py-2 text-sm"
            />
          </label>
          <label className="col-span-1">
            <span className="label">bis (min)</span>
            <input
              type="number"
              name="duration_max"
              min={5}
              max={600}
              inputMode="numeric"
              defaultValue={o?.new_duration_max ?? ""}
              placeholder={s.target_max != null ? String(s.target_max) : ""}
              className="input py-2 text-sm"
            />
          </label>
          <label className="col-span-2">
            <span className="label">Grund / Notiz (optional)</span>
            <input
              name="note"
              defaultValue={o?.note ?? ""}
              maxLength={300}
              className="input py-2 text-sm"
              placeholder="z. B. Regen, wenig Zeit"
            />
          </label>
          <div className="col-span-2 flex gap-2">
            <button className="btn-primary flex-1 py-2 text-xs" disabled={movePending}>
              {movePending ? "Speichere …" : "Speichern"}
            </button>
            <button type="button" className="btn-ghost py-2 text-xs" onClick={() => setMode("view")}>
              Abbrechen
            </button>
          </div>
          {moveState.error && <p className="col-span-2 text-xs text-red-400">{moveState.error}</p>}
        </form>
      )}
      {msg.error && <p className="mt-2 text-xs text-red-400">{msg.error}</p>}
    </div>
  );
}
