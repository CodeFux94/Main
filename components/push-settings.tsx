"use client";

import { useEffect, useState, useTransition } from "react";
import { ActionButton } from "./action-button";
import {
  removePushSubscriptionAction,
  savePushSubscriptionAction,
  sendTestPushAction,
  setPushPrefAction,
} from "@/app/(app)/einstellungen/push-actions";

interface Props {
  publicKey: string | null;
  hint?: string;
  subs: { endpoint: string; notify_daily: boolean; notify_weekly: boolean }[];
}

function keyToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type Phase = "pruefe" | "nicht-unterstuetzt" | "blockiert" | "aus" | "an";

export function PushSettings({ publicKey, hint, subs }: Props) {
  const [phase, setPhase] = useState<Phase>("pruefe");
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [pending, start] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (!cancelled) setPhase("nicht-unterstuetzt");
        return;
      }
      if (Notification.permission === "denied") {
        if (!cancelled) setPhase("blockiert");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (cancelled) return;
        setEndpoint(sub?.endpoint ?? null);
        setPhase(sub ? "an" : "aus");
      } catch {
        if (!cancelled) setPhase("nicht-unterstuetzt");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const mine = subs.find((s) => s.endpoint === endpoint);

  const enable = () =>
    start(async () => {
      setMsg({});
      if (!publicKey) return setMsg({ error: hint ?? "Schlüssel nicht verfügbar." });
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setPhase(perm === "denied" ? "blockiert" : "aus");
        return setMsg({ error: "Ohne Erlaubnis kann ich keine Nachrichten senden." });
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) });
        const res = await savePushSubscriptionAction(sub.toJSON(), navigator.userAgent);
        if (res.error) {
          await sub.unsubscribe();
          return setMsg(res);
        }
        setEndpoint(sub.endpoint);
        setPhase("an");
        setMsg(res);
      } catch (e) {
        setMsg({ error: `Anmeldung fehlgeschlagen: ${(e as Error).message}` });
      }
    });

  const disable = () =>
    start(async () => {
      setMsg({});
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await removePushSubscriptionAction(sub.endpoint);
          await sub.unsubscribe();
        }
        setEndpoint(null);
        setPhase("aus");
      } catch (e) {
        setMsg({ error: (e as Error).message });
      }
    });

  if (hint) return <p className="text-sm text-amber-400">{hint}</p>;

  return (
    <div className="space-y-3">
      {phase === "pruefe" && <p className="text-sm text-loam-400">Prüfe dieses Gerät …</p>}

      {phase === "nicht-unterstuetzt" && (
        <p className="text-sm text-loam-300">
          Dieses Gerät kann hier keine Benachrichtigungen empfangen. Auf dem iPhone geht das nur, wenn die App auf dem
          Home-Bildschirm liegt: in Safari auf Teilen tippen, „Zum Home-Bildschirm“ wählen und die App von dort öffnen
          (iOS 16.4 oder neuer).
        </p>
      )}

      {phase === "blockiert" && (
        <p className="text-sm text-loam-300">
          Benachrichtigungen sind für diese App blockiert. Erlaube sie in den iPhone-Einstellungen unter
          Mitteilungen, dann Enduro One, und lade diese Seite neu.
        </p>
      )}

      {phase === "aus" && (
        <div>
          <p className="mb-3 text-sm text-loam-400">Am Morgen eine Erinnerung an heutige Einheiten und eine Nachricht, sobald dein Wochenreview da ist.</p>
          <button className="btn-primary" onClick={enable} disabled={pending}>
            {pending ? "…" : "Benachrichtigungen aktivieren"}
          </button>
        </div>
      )}

      {phase === "an" && (
        <>
          <div className="space-y-1">
            {(
              [
                ["daily", "Erinnerung am Morgen (ca. 8 Uhr, mit allen Einheiten des Tages)", mine?.notify_daily ?? true],
                ["weekly", "Wochenreview ist da (Montag)", mine?.notify_weekly ?? true],
              ] as const
            ).map(([kind, label, on]) => (
              <label key={kind} className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-[var(--color-signal-500)]"
                  defaultChecked={on}
                  disabled={!endpoint}
                  onChange={(e) => endpoint && start(async () => void (await setPushPrefAction(endpoint, kind, e.target.checked)))}
                />
                {label}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton action={sendTestPushAction} label="Testnachricht senden" className="btn-secondary" />
            <button className="btn-ghost" onClick={disable} disabled={pending}>
              Auf diesem Gerät ausschalten
            </button>
          </div>
        </>
      )}

      {msg.ok && <p className="text-xs text-emerald-400">{msg.ok}</p>}
      {msg.error && <p className="text-xs text-red-400">{msg.error}</p>}
    </div>
  );
}
