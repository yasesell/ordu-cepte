-- =====================================================================
-- Ordu Cepte — Google yer konumları (Places API) için alanlar ve günlük yenileme
-- Önce refresh-places fonksiyonunu yayınla ve GOOGLE_PLACES_KEY sırrını ekle.
-- =====================================================================
alter table public.listings add column if not exists coords_source text;   -- 'osm', 'google', 'elle'
alter table public.listings add column if not exists coords_at timestamptz; -- Google konumunun alındığı an (30 gün kuralı)

-- Mevcut koordinatlar OpenStreetMap'ten ya da elle girildi
update public.listings set coords_source = 'osm' where module_id = 'hastane' and lat is not null and coords_source is null;

insert into private.app_config (key, value)
values ('places_function_url', 'https://qmvcpwjjvdkmkndyyitt.supabase.co/functions/v1/refresh-places')
on conflict (key) do update set value = excluded.value;

create or replace function private.run_places_refresh() returns void
language plpgsql security definer set search_path = public, private as $$
begin
  perform net.http_post(
    url := (select value from private.app_config where key = 'places_function_url'),
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', (select value from private.app_config where key = 'push_hook_secret')),
    timeout_milliseconds := 60000
  );
end $$;

do $$ begin
  perform cron.unschedule('ordu-places-refresh') where exists (select 1 from cron.job where jobname = 'ordu-places-refresh');
  perform cron.schedule('ordu-places-refresh', '23 3 * * *', 'select private.run_places_refresh()');
exception when others then
  raise notice 'pg_cron kurulamadı: %', sqlerrm;
end $$;

select key, value from private.app_config where key = 'places_function_url';
