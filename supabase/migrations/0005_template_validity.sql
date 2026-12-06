-- Enduro One 2027 – Standardwoche mit Gültigkeit (gültig ab / bis)
-- und Tausch ab 7.12.2026: Mi Kraft B, Do Intervalle
-- (Laufintervalle direkt nach dem Beintag fühlen sich nicht gut an).
-- Ausführen im Supabase Dashboard → SQL Editor (nach 0004_session_changes.sql).
-- Kann gefahrlos mehrfach ausgeführt werden. Vergangene Wochen bleiben unverändert.

alter table public.week_template add column if not exists valid_from date;
alter table public.week_template add column if not exists valid_until date;

alter table public.week_template drop constraint if exists week_template_valid_range_check;
alter table public.week_template add constraint week_template_valid_range_check
  check (valid_from is null or valid_until is null or valid_until >= valid_from);

-- Gleicher Typ am gleichen Wochentag ist jetzt erlaubt, wenn die Gültigkeit sich unterscheidet
alter table public.week_template drop constraint if exists week_template_weekday_session_type_key;
create unique index if not exists week_template_weekday_type_from_idx
  on public.week_template (weekday, session_type, coalesce(valid_from, date '1900-01-01'));

-- Tausch: alte Einträge enden am 6.12.2026 …
update public.week_template set valid_until = date '2026-12-06'
where valid_until is null and valid_from is null
  and ((weekday = 3 and session_type = 'intervals') or (weekday = 4 and session_type = 'strength'));

-- … und gelten ab 7.12.2026 am getauschten Tag (Titel, Uhrzeit und Dauer werden übernommen)
insert into public.week_template (weekday, session_type, title, start_time, duration_min, duration_max, valid_from)
select case when session_type = 'intervals' then 4 else 3 end, session_type, title, start_time, duration_min, duration_max, date '2026-12-07'
from public.week_template old
where old.valid_until = date '2026-12-06'
  and ((old.weekday = 3 and old.session_type = 'intervals') or (old.weekday = 4 and old.session_type = 'strength'))
  and not exists (
    select 1 from public.week_template n
    where n.session_type = old.session_type
      and n.weekday = case when old.session_type = 'intervals' then 4 else 3 end
      and n.valid_from = date '2026-12-07'
  );
