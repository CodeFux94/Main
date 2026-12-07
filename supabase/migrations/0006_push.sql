-- Enduro One 2027 – Etappe 6: Benachrichtigungen (Web Push für iPhone & Co.)
-- Ausführen im Supabase Dashboard → SQL Editor (nach 0005_template_validity.sql).
-- Kann gefahrlos mehrfach ausgeführt werden.

-- Angemeldete Geräte (ein Eintrag pro Browser/PWA-Installation)
create table if not exists public.push_subscriptions (
  endpoint       text primary key,
  p256dh         text not null,
  auth           text not null,
  user_agent     text,
  notify_daily   boolean not null default true,   -- Erinnerung am Morgen
  notify_weekly  boolean not null default true,   -- Wochenreview ist da
  created_at     timestamptz not null default now(),
  last_ok_at     timestamptz
);

-- Schlüsselpaar für den Versand (wird beim ersten Aktivieren automatisch erzeugt).
-- Nur über den Secret Key lesbar: RLS an, absichtlich ohne Policy.
create table if not exists public.push_config (
  id           int primary key check (id = 1),
  vapid_public  text not null,
  vapid_private text not null,
  created_at   timestamptz not null default now()
);

-- Versandprotokoll: verhindert doppelte Nachrichten (z. B. bei erneutem Cron-Lauf)
create table if not exists public.push_log (
  kind     text not null,      -- 'daily' | 'weekly' | 'test'
  ref      text not null,      -- Datum bzw. Wochenbeginn
  sent_at  timestamptz not null default now(),
  primary key (kind, ref)
);

alter table public.push_subscriptions enable row level security;
alter table public.push_config enable row level security;
alter table public.push_log enable row level security;

drop policy if exists owner_all on public.push_subscriptions;
create policy owner_all on public.push_subscriptions for all to authenticated using (true) with check (true);
-- push_config und push_log: keine Policy → nur serverseitig mit Secret Key erreichbar
