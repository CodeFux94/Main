import "server-only";
import * as webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingSchema } from "@/lib/db-errors";
import { serverEnv } from "@/lib/env";

export const PUSH_MIGRATION_HINT =
  "Benachrichtigungen sind noch nicht eingerichtet: Bitte im Supabase SQL Editor supabase/migrations/0006_push.sql ausführen.";

export type PushKind = "daily" | "weekly" | "test";

export interface PushPayload {
  title: string;
  body: string;
  /** Seite, die beim Tippen geöffnet wird */
  url: string;
  /** gleiche Kennung ersetzt eine ältere Nachricht, statt sich zu stapeln */
  tag: string;
}

/** Schlüsselpaar holen; beim ersten Mal erzeugen und speichern (keine Umgebungsvariablen nötig). */
export async function getVapid(admin: SupabaseClient): Promise<{ publicKey: string; privateKey: string } | { missingSchema: true }> {
  const { data, error } = await admin.from("push_config").select("vapid_public, vapid_private").eq("id", 1).maybeSingle();
  if (error) {
    if (isMissingSchema(error)) return { missingSchema: true };
    throw new Error(error.message);
  }
  if (data) return { publicKey: data.vapid_public, privateKey: data.vapid_private };

  const keys = webpush.generateVAPIDKeys();
  const { error: insErr } = await admin.from("push_config").insert({ id: 1, vapid_public: keys.publicKey, vapid_private: keys.privateKey });
  if (insErr) {
    // parallel von einem anderen Aufruf angelegt → dessen Schlüssel verwenden
    const again = await admin.from("push_config").select("vapid_public, vapid_private").eq("id", 1).maybeSingle();
    if (again.data) return { publicKey: again.data.vapid_public, privateKey: again.data.vapid_private };
    throw new Error(insErr.message);
  }
  return { publicKey: keys.publicKey, privateKey: keys.privateKey };
}

interface SubRow {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/**
 * Nachricht an alle angemeldeten Geräte (optional nur die mit eingeschalteter Art).
 * Mit `dedupe` wird pro (Art, Bezug) höchstens einmal gesendet.
 */
export async function sendPush(
  admin: SupabaseClient,
  kind: PushKind,
  payload: PushPayload,
  opts: { ref?: string; dedupe?: boolean } = {},
): Promise<{ sent: number; removed: number; skipped?: string }> {
  const vapid = await getVapid(admin);
  if ("missingSchema" in vapid) return { sent: 0, removed: 0, skipped: "nicht eingerichtet" };

  let q = admin.from("push_subscriptions").select("endpoint, p256dh, auth");
  if (kind === "daily") q = q.eq("notify_daily", true);
  if (kind === "weekly") q = q.eq("notify_weekly", true);
  const { data: subs, error } = await q;
  if (error) throw new Error(error.message);
  if (!subs?.length) return { sent: 0, removed: 0, skipped: "kein Gerät angemeldet" };

  if (opts.dedupe && opts.ref) {
    const { error: logErr } = await admin.from("push_log").insert({ kind, ref: opts.ref });
    if (logErr) return { sent: 0, removed: 0, skipped: "bereits gesendet" };
  }

  // Der Absender (VAPID-Subject) ist deine eigene Adresse; Apple verlangt hier eine echte Mail- oder https-Adresse.
  webpush.setVapidDetails(`mailto:${serverEnv.allowedEmail()}`, vapid.publicKey, vapid.privateKey);
  const body = JSON.stringify(payload);
  let sent = 0;
  const gone: string[] = [];
  await Promise.all(
    (subs as SubRow[]).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 6 * 3600, urgency: "normal" });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(s.endpoint);
      }
    }),
  );
  if (gone.length) await admin.from("push_subscriptions").delete().in("endpoint", gone);
  if (sent) await admin.from("push_subscriptions").update({ last_ok_at: new Date().toISOString() }).in("endpoint", (subs as SubRow[]).map((s) => s.endpoint).filter((e) => !gone.includes(e)));
  return { sent, removed: gone.length };
}
