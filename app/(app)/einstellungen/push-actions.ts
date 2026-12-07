"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingSchema } from "@/lib/db-errors";
import { PUSH_MIGRATION_HINT, sendPush } from "@/lib/push";
import type { FormResult } from "@/components/action-form";

const subscription = z.object({
  endpoint: z.url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(300), auth: z.string().min(5).max(100) }),
});

export async function savePushSubscriptionAction(raw: unknown, userAgent: string): Promise<FormResult> {
  const { supabase } = await requireUser();
  const parsed = subscription.safeParse(raw);
  if (!parsed.success) return { error: "Das Gerät hat keine gültige Anmeldung geliefert." };
  const { error } = await supabase.from("push_subscriptions").upsert(
    { endpoint: parsed.data.endpoint, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth, user_agent: userAgent.slice(0, 200) },
    { onConflict: "endpoint" },
  );
  if (error) return { error: isMissingSchema(error) ? PUSH_MIGRATION_HINT : error.message };
  revalidatePath("/einstellungen");
  return { ok: "Benachrichtigungen sind aktiv." };
}

export async function removePushSubscriptionAction(endpoint: string): Promise<FormResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) return { error: error.message };
  revalidatePath("/einstellungen");
  return { ok: "Benachrichtigungen sind aus." };
}

export async function setPushPrefAction(endpoint: string, kind: "daily" | "weekly", on: boolean): Promise<FormResult> {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("push_subscriptions")
    .update(kind === "daily" ? { notify_daily: on } : { notify_weekly: on })
    .eq("endpoint", endpoint);
  if (error) return { error: error.message };
  revalidatePath("/einstellungen");
  return {};
}

export async function sendTestPushAction(): Promise<FormResult> {
  await requireUser();
  try {
    const r = await sendPush(createAdminClient(), "test", {
      title: "Enduro One",
      body: "So sehen deine Benachrichtigungen aus.",
      url: "/einstellungen",
      tag: "test",
    });
    if (r.skipped) return { error: r.skipped === "kein Gerät angemeldet" ? "Noch kein Gerät angemeldet." : PUSH_MIGRATION_HINT };
    return r.sent > 0 ? { ok: "Testnachricht gesendet." } : { error: "Senden hat nicht geklappt. Bitte Benachrichtigungen aus- und wieder einschalten." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
