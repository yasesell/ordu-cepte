-- =====================================================================
-- Ordu Cepte — özellik paketi 1
--   • İlan alanları: fotoğraflar, dış bağlantı/kaynak, başlangıç-bitiş, ilçe/mahalle
--   • Nöbetçi eczane takvimi
--   • Cihaz bazlı bildirim tercihleri + ilçe/mahalle (giriş yapmamış cihazlar da)
--   • Kesinti eklenince o ilçe/mahalledeki cihazlara bildirim
--   • Kullanıcıların kendi ilan fotoğraflarını yüklemesi
-- push.sql ve billing.sql'den SONRA çalıştır. Sonra send-push fonksiyonunu yeniden yayınla.
-- =====================================================================

-- ---------- İlan alanları ----------
alter table public.listings add column if not exists images text[] not null default '{}';
alter table public.listings add column if not exists external_url text;
alter table public.listings add column if not exists source text;
alter table public.listings add column if not exists starts_at timestamptz;
alter table public.listings add column if not exists ends_at timestamptz;
alter table public.listings add column if not exists district text;
alter table public.listings add column if not exists neighborhoods text[] not null default '{}';

do $$ begin
  alter table public.listings add constraint listings_images_max check (cardinality(images) <= 5);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.listings add constraint listings_external_url_https check (external_url is null or external_url ~ '^https?://');
exception when duplicate_object then null; end $$;

-- Aynı haber iki kez eklenmesin
-- NULL değerler birbirinden farklı sayılır; yalnızca dolu adresler tekil olur
create unique index if not exists listings_external_url_key on public.listings (external_url);
create index if not exists listings_starts_idx on public.listings (module_id, starts_at);

-- Mahalle adlarını karşılaştırmak için sadeleştirir: "Akyazı Mah." = "akyazı"
create or replace function public.norm_place(p text) returns text language sql immutable set search_path = '' as $$
  select nullif(btrim(regexp_replace(lower(translate(p, 'İI', 'iı')), '\s*(mahallesi|mahalle|mah\.?)\s*$', '')), '')
$$;

-- Kullanıcı ilanı: dış bağlantı ve kaynak kullanıcıdan alınmaz; fotoğraflar yalnızca bizim depomuzdan
create or replace function private.listing_guard()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_prefix text := (select value from private.app_config where key = 'storage_public_prefix');
begin
  if new.owner_id is not null and not public.is_admin() then
    new.external_url := null;
    new.source := null;
    if exists (select 1 from unnest(new.images) u where v_prefix is null or left(u, char_length(v_prefix)) <> v_prefix) then
      raise exception 'Fotoğraflar yalnızca uygulama içinden yüklenebilir';
    end if;
  end if;
  new.neighborhoods := coalesce((select array_agg(distinct public.norm_place(n)) from unnest(new.neighborhoods) n where public.norm_place(n) is not null), '{}');
  return new;
end $$;
drop trigger if exists listing_guard on public.listings;
create trigger listing_guard before insert or update on public.listings
  for each row execute function private.listing_guard();

insert into private.app_config (key, value)
values ('storage_public_prefix', 'https://qmvcpwjjvdkmkndyyitt.supabase.co/storage/v1/object/public/listing-images/')
on conflict (key) do update set value = excluded.value;

-- ---------- Kullanıcı ilan fotoğrafları ----------
-- Herkes yalnızca kendi klasörüne (u/<kullanıcı-id>/...) yükleyip oradan silebilir
drop policy if exists "listing images own insert" on storage.objects;
create policy "listing images own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-images' and (storage.foldername(name))[1] = 'u' and (storage.foldername(name))[2] = auth.uid()::text);
drop policy if exists "listing images own delete" on storage.objects;
create policy "listing images own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = 'u' and (storage.foldername(name))[2] = auth.uid()::text);

-- ---------- Nöbetçi eczane takvimi ----------
-- Nöbet sabah 08.30'da devredilir: 14 Aralık nöbeti 14 Aralık 08.30 – 15 Aralık 08.30
create table if not exists public.duty_pharmacies (
  listing_id uuid not null references public.listings(id) on delete cascade,
  duty_date date not null,
  source text not null default 'admin',
  created_at timestamptz not null default now(),
  primary key (listing_id, duty_date)
);
create index if not exists duty_pharmacies_date_idx on public.duty_pharmacies (duty_date);
alter table public.duty_pharmacies enable row level security;
drop policy if exists "duty read" on public.duty_pharmacies;
create policy "duty read" on public.duty_pharmacies for select using (true);
drop policy if exists "duty admin write" on public.duty_pharmacies;
create policy "duty admin write" on public.duty_pharmacies for all using (public.is_admin()) with check (public.is_admin());
grant select on public.duty_pharmacies to anon, authenticated;
grant insert, update, delete on public.duty_pharmacies to authenticated;

create or replace function public.current_duty_date() returns date language sql stable set search_path = '' as $$
  select ((now() at time zone 'Europe/Istanbul') - interval '8 hours 30 minutes')::date
$$;
grant execute on function public.current_duty_date() to anon, authenticated;

-- ---------- Cihaz bildirim tercihleri ----------
alter table public.push_tokens add column if not exists prefs jsonb not null default '{}';
alter table public.push_tokens add column if not exists district text;
alter table public.push_tokens add column if not exists neighborhood text;

drop function if exists public.register_push_token(text, text);
create or replace function public.register_push_token(
  p_token text, p_platform text,
  p_prefs jsonb default null, p_district text default null, p_neighborhood text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_token is null or char_length(p_token) not between 20 and 4096 then raise exception 'Geçersiz cihaz kodu'; end if;
  insert into push_tokens (token, user_id, platform, prefs, district, neighborhood, updated_at)
  values (p_token, auth.uid(), left(p_platform, 20), coalesce(p_prefs, '{}'), left(p_district, 40), public.norm_place(left(p_neighborhood, 60)), now())
  on conflict (token) do update set
    user_id = auth.uid(), platform = excluded.platform, updated_at = now(),
    prefs = coalesce(p_prefs, push_tokens.prefs),
    district = case when p_prefs is null then push_tokens.district else excluded.district end,
    neighborhood = case when p_prefs is null then push_tokens.neighborhood else excluded.neighborhood end;
end $$;
revoke all on function public.register_push_token(text, text, jsonb, text, text) from public;
grant execute on function public.register_push_token(text, text, jsonb, text, text) to anon, authenticated;

-- Hedef cihazlar: kullanıcı listesi + isteğe bağlı süzgeç {category, district, neighborhoods[]}
-- Bir kategori kapatılmadıkça açıktır. Kesinti bildirimleri yalnızca ilçesi eşleşen cihazlara gider.
drop function if exists public.push_targets(text, uuid[]);
create or replace function public.push_targets(p_secret text, p_user_ids uuid[], p_filter jsonb default null)
returns table (token text) language plpgsql stable security definer set search_path = public, private as $$
declare
  v_cat text := p_filter->>'category';
  v_district text := p_filter->>'district';
  v_hoods text[] := coalesce((select array_agg(public.norm_place(x)) from jsonb_array_elements_text(p_filter->'neighborhoods') x), '{}');
begin
  if p_secret is distinct from (select value from private.app_config where key = 'push_hook_secret') then
    raise exception 'unauthorized';
  end if;
  return query
    select t.token from push_tokens t
    where (p_user_ids is null or t.user_id = any (p_user_ids))
      and (v_cat is null or coalesce((t.prefs->>v_cat)::boolean, true))
      and (v_cat is distinct from 'kesinti' or (t.district is not null and t.district = v_district))
      and (cardinality(v_hoods) = 0 or t.neighborhood is null or t.neighborhood = any (v_hoods))
      and (v_district is null or v_cat = 'kesinti' or t.district is null or t.district = v_district);
end $$;
revoke all on function public.push_targets(text, uuid[], jsonb) from public, anon, authenticated;
grant execute on function public.push_targets(text, uuid[], jsonb) to service_role;

-- Gönderici: süzgeç de iletilir
drop function if exists private.send_push(text, text, text, uuid[]);
create or replace function private.send_push(p_title text, p_body text, p_link text, p_user_ids uuid[], p_filter jsonb default null)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform net.http_post(
    url := (select value from private.app_config where key = 'push_function_url'),
    body := jsonb_build_object('title', p_title, 'body', coalesce(p_body, ''), 'link', p_link, 'user_ids', to_jsonb(p_user_ids), 'filter', p_filter),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', (select value from private.app_config where key = 'push_hook_secret')),
    timeout_milliseconds := 10000
  );
exception when others then
  raise warning 'send_push başarısız: %', sqlerrm;
end $$;
revoke all on function private.send_push(text, text, text, uuid[], jsonb) from public, anon, authenticated;

-- ---------- Bildirim kategorileri ----------
alter table public.notifications add column if not exists category text not null default 'duyuru';
do $$ begin
  alter table public.notifications add constraint notifications_category_chk check (category in ('duyuru', 'haber', 'etkinlik', 'kesinti', 'hava'));
exception when duplicate_object then null; end $$;
alter table public.notifications add column if not exists district text;

create or replace function private.on_notification_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  perform private.send_push(new.title, new.body, new.link, null,
    jsonb_build_object('category', new.category, 'district', new.district));
  return new;
end $$;

-- Sipariş ve mesaj bildirimleri de kişinin tercihine uyar
create or replace function private.on_order_insert_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from shops where id = new.shop_id;
  if v_owner is not null then
    perform private.send_push('Yeni sipariş #' || new.code, new.total || ' ₺ · ' || left(new.address, 60), '/isletme', array[v_owner], '{"category":"siparis"}');
  end if;
  return new;
end $$;

create or replace function private.on_order_status_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_shop text; v_type text;
begin
  if new.status is distinct from old.status then
    select name, type into v_shop, v_type from shops where id = new.shop_id;
    perform private.send_push(
      case new.status
        when 'Yolda' then 'Siparişin yolda'
        when 'Teslim edildi' then 'Siparişin teslim edildi'
        when 'İptal' then 'Siparişin iptal edildi'
        else 'Sipariş durumu: ' || new.status end,
      v_shop || ' · #' || new.code,
      '/siparislerim/' || coalesce(v_type, 'sofra'),
      array[new.user_id], '{"category":"siparis"}');
  end if;
  return new;
end $$;

create or replace function private.on_message_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare c conversations; v_to uuid; v_name text;
begin
  select * into c from conversations where id = new.conversation_id;
  v_to := case when new.sender_id = c.buyer_id then c.seller_id else c.buyer_id end;
  select name into v_name from profiles where id = new.sender_id;
  perform private.send_push(coalesce(v_name, 'Yeni mesaj') || ' · ' || left(c.title, 40), left(new.body, 140), '/sohbet/' || c.id, array[v_to], '{"category":"mesaj"}');
  return new;
end $$;

-- ---------- Kesinti eklenince bildirim ----------
create or replace function private.on_outage_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  if new.module_id = 'kesinti' and new.district is not null and (new.ends_at is null or new.ends_at > now()) then
    perform private.send_push(
      coalesce(new.category, 'Planlı') || ' kesintisi · ' || new.district,
      left(new.title || coalesce(' · ' || to_char(new.starts_at at time zone 'Europe/Istanbul', 'DD.MM HH24:MI'), ''), 140),
      '/detay/' || new.id, null,
      jsonb_build_object('category', 'kesinti', 'district', new.district, 'neighborhoods', to_jsonb(new.neighborhoods)));
  end if;
  return new;
end $$;
drop trigger if exists outage_push on public.listings;
create trigger outage_push after insert on public.listings
  for each row execute function private.on_outage_push();

-- ---------- Haber kaynakları (RSS / Atom) ----------
create table if not exists public.news_feeds (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  url text not null unique check (url ~ '^https?://'),
  category text,
  is_active boolean not null default true,
  last_fetched_at timestamptz,
  last_count int,
  last_error text,
  created_at timestamptz not null default now()
);
alter table public.news_feeds enable row level security;
drop policy if exists "feeds admin" on public.news_feeds;
create policy "feeds admin" on public.news_feeds for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.news_feeds to authenticated;

-- Zamanlanmış işlerin kendini tanıtması için (yalnızca sunucu fonksiyonları kullanır)
create or replace function public.check_hook_secret(p_secret text) returns boolean
language sql stable security definer set search_path = private as $$
  select p_secret is not null and p_secret = (select value from private.app_config where key = 'push_hook_secret')
$$;
revoke all on function public.check_hook_secret(text) from public, anon, authenticated;
grant execute on function public.check_hook_secret(text) to service_role;

insert into private.app_config (key, value)
values ('news_function_url', 'https://qmvcpwjjvdkmkndyyitt.supabase.co/functions/v1/sync-news')
on conflict (key) do update set value = excluded.value;

create or replace function private.run_news_sync() returns void
language plpgsql security definer set search_path = public, private as $$
begin
  if not exists (select 1 from news_feeds where is_active) then return; end if;
  perform net.http_post(
    url := (select value from private.app_config where key = 'news_function_url'),
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', (select value from private.app_config where key = 'push_hook_secret')),
    timeout_milliseconds := 60000
  );
end $$;

-- 30 dakikada bir (pg_cron yoksa bu bölüm atlanır; Supabase panelinden Database > Extensions > pg_cron açılabilir)
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('ordu-news-sync') where exists (select 1 from cron.job where jobname = 'ordu-news-sync');
  perform cron.schedule('ordu-news-sync', '*/30 * * * *', 'select private.run_news_sync()');
exception when others then
  raise notice 'pg_cron kurulamadı, haberler yalnızca elle çekilecek: %', sqlerrm;
end $$;

-- ---------- Otobüs hatları ----------
create table if not exists public.bus_lines (
  code text primary key check (char_length(code) between 1 and 10),
  name text not null check (char_length(name) between 3 and 80),
  stops text[] not null default '{}',
  color text,
  weekday_times text[] not null default '{}',
  saturday_times text[] not null default '{}',
  sunday_times text[] not null default '{}',
  verified boolean not null default false,
  note text,
  sort int not null default 100,
  updated_at timestamptz not null default now()
);
alter table public.bus_lines enable row level security;
drop policy if exists "bus read" on public.bus_lines;
create policy "bus read" on public.bus_lines for select using (true);
drop policy if exists "bus admin write" on public.bus_lines;
create policy "bus admin write" on public.bus_lines for all using (public.is_admin()) with check (public.is_admin());
grant select on public.bus_lines to anon, authenticated;
grant insert, update, delete on public.bus_lines to authenticated;

-- Başlangıç listesi: otobusnezaman.com'daki Ordu hatları (saatsiz, doğrulanmadı)
insert into public.bus_lines (code, name, sort) values
  ('21', 'Çakırtepe – Otogar', 10),
  ('21A', 'Otogar – Çakırtepe – Döşemedibi', 20),
  ('21DH', 'Çakırtepe – Devlet Hastanesi', 30),
  ('22', 'Gölevi Güvenevler Sk – Bayramca', 40),
  ('22DH', 'Gölevi Güvenevler Sk – Devlet Hastanesi', 50),
  ('23', 'Memurkent – Fatsa Sanayi', 60),
  ('23DH', 'Memurkent – Devlet Hastanesi', 70),
  ('24', 'Sanayi – İkizce Sapağı', 80),
  ('24DH', 'İkizce Sapağı – Devlet Hastanesi', 90),
  ('24A', 'Sanayi Saraçlı Mh – Belediye Caddesi', 100),
  ('24B', 'İkizce Sapağı – Şeyh Yunus Emre', 110),
  ('24C', 'İkizce Sapağı – Karşıyaka', 120),
  ('52', 'Şehir Hastanesi – Merkez', 130),
  ('52A', 'Şehir Hastanesi – Orsan', 140),
  ('52B', 'Siteler – Merkez', 150),
  ('52C', 'Sıraca – Şehir Hast – Merkez', 160),
  ('53A', 'Kumbaşı (Cezaevi Köp.) – Şehir Hastanesi', 170),
  ('54', 'Çorbacıoğlu – Doğakent', 180),
  ('54B', 'Kirazlimanı – Devlet Hast.', 190),
  ('57', 'TOKİ – Şehir Hastanesi', 200),
  ('58', 'TOKİ – Merkez', 210),
  ('58A', 'TOKİ – Şirinevler – Merkez', 220),
  ('61', 'Atasanayi – Eski Araştırma Hast.', 230),
  ('61A', 'Atasanayi – Gözükan Mevkii', 240),
  ('61B', 'Atasanayi – Şehir Hastanesi', 250),
  ('62', 'Yeni Otogar – Merkez', 260),
  ('62A', 'Şehir Hastanesi – Merkez', 270),
  ('63', 'Durugöl – Merkez', 280),
  ('64', 'Akyazı (M.Y.O.) – Doğakent', 290),
  ('64A', 'Akyazı (M.Y.O.) – Orsan', 300),
  ('64B', 'Akyazı (M.Y.O.) – Devlet Hast.', 310),
  ('67', 'Şehir Hastanesi – Şadırvan', 320),
  ('67A', 'Karapınar – Şadırvan', 330),
  ('67B', 'OSB – Güzelyalı', 340),
  ('67C', 'Merkez – Yeşiltepe', 350),
  ('68', 'Selimiye – Orsan', 360),
  ('68A', 'Selimiye – Orsan Kuyu Sapağı', 370),
  ('81', 'Uzunisa – Zübeyde Hanım C. 344 Sokak', 380),
  ('81A', 'Delikkaya – Zübeyde Hanım C. 344 Sokak', 390),
  ('82', 'Kökenli – Zübeyde Hanım C. 344 Sokak', 400),
  ('83', 'Alembey – Zübeyde Hanım Cad. 344 Sokak', 410),
  ('84', 'Eskipazar – Zübeyde Hanım Cad. 344 Sokak', 420),
  ('84A', 'Hatipli – Zübeyde Hanım C. 344 Sokak', 430),
  ('84B', '4. Etap Memurkent – Zübeyde Hanım C. 344 Sokak', 440),
  ('86', '2-3. Etap Memurkent – Zübeyde Hanım C. 344 Sokak', 450),
  ('87', '1. Etap Memurkent – Fatma Hatun Sokak', 460),
  ('88', 'Karacaömer – Fatma Hatun Sokak', 470),
  ('92', 'Teleferik – Boztepe', 480),
  ('93', 'Ters Ev – Ters Ev', 490),
  ('94', 'Telesiyej – Çambaşı', 500),
  ('95', 'Teleferik – Rıhtım', 510),
  ('96', 'Rıhtım – Rıhtım', 520),
  ('97', 'Boztepe Tesis WC – Boztepe Tesis WC', 530)
on conflict (code) do nothing;

-- ---------- İşletme sayfaları (kurumsal üyeler) ve öne çıkarma ----------
-- Kurumsal üyeler Firmalar, Kampanya ve Konaklama bölümlerinde kendi kayıtlarını açıp yönetebilir.
create or replace function public.is_business_module(m text) returns boolean language sql immutable set search_path = '' as $$
  select m in ('firmalar', 'kampanya', 'otel')
$$;

create or replace function public.i_am_corporate() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.can_be_corporate(auth.uid())
$$;
revoke all on function public.i_am_corporate() from public, anon;
grant execute on function public.i_am_corporate() to authenticated;

drop policy if exists "listings insert own" on public.listings;
create policy "listings insert own" on public.listings for insert
  with check (auth.uid() = owner_id and (public.is_postable(module_id) or (public.is_business_module(module_id) and public.i_am_corporate())));

-- Kurumsal üyenin kayıtları üyelik süresince "Kurumsal" rozetiyle ve listenin üstünde görünür
alter table public.listings add column if not exists featured_until timestamptz;
create index if not exists listings_featured_idx on public.listings (module_id, featured_until);

create or replace function private.listing_business_rules()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_count int;
begin
  if new.owner_id is null or public.is_admin() then return new; end if;
  -- Öne çıkarma süresini kullanıcı belirleyemez: kurumsal üyeliğin bitiş tarihi
  select corporate_until into new.featured_until from profiles where id = new.owner_id;
  if new.featured_until is not null and new.featured_until < now() then new.featured_until := null; end if;
  if tg_op = 'INSERT' and public.is_business_module(new.module_id) then
    select count(*) into v_count from listings where owner_id = new.owner_id and public.is_business_module(module_id) and is_active;
    if v_count >= 10 then raise exception 'En fazla 10 işletme kaydı ve kampanya açabilirsin. Eskilerden birini sil.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists listing_business_rules on public.listings;
create trigger listing_business_rules before insert or update on public.listings
  for each row execute function private.listing_business_rules();

-- ---------- Yorum ve puan ----------
-- Bir kişi bir işletmeye ya da kayda bir kez puan verir (sonra düzenleyebilir).
alter table public.listings add column if not exists rating_avg numeric(2,1);
alter table public.listings add column if not exists rating_count int not null default 0;
alter table public.shops add column if not exists rating_count int not null default 0;

create or replace function public.is_reviewable(m text) returns boolean language sql immutable set search_path = '' as $$
  select m in ('firmalar', 'usta', 'otel', 'veteriner', 'gezi', 'taksi', 'hastane', 'otopark')
$$;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete cascade,
  shop_id text references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text check (char_length(body) <= 1000),
  target text generated always as (coalesce('l:' || listing_id::text, 's:' || shop_id)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((listing_id is null) <> (shop_id is null))
);
create unique index if not exists reviews_one_per_user on public.reviews (user_id, target);
create index if not exists reviews_target_idx on public.reviews (target, created_at desc);
alter table public.reviews enable row level security;

drop policy if exists "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select using (true);
drop policy if exists "reviews insert own" on public.reviews;
create policy "reviews insert own" on public.reviews for insert to authenticated with check (
  user_id = auth.uid()
  and (
    (listing_id is not null and exists (
      select 1 from public.listings l
      where l.id = listing_id and public.is_reviewable(l.module_id) and l.owner_id is distinct from auth.uid()))
    or (shop_id is not null and exists (
      select 1 from public.shops s where s.id = shop_id and s.owner_id is distinct from auth.uid()))
  ));
drop policy if exists "reviews update own" on public.reviews;
create policy "reviews update own" on public.reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "reviews delete own or admin" on public.reviews;
create policy "reviews delete own or admin" on public.reviews for delete to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.reviews to anon, authenticated;
grant insert, delete on public.reviews to authenticated;
grant update (rating, body, updated_at) on public.reviews to authenticated;

create or replace function private.refresh_rating()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_listing uuid := coalesce(new.listing_id, old.listing_id); v_shop text := coalesce(new.shop_id, old.shop_id);
begin
  if v_listing is not null then
    update listings set
      rating_avg = (select round(avg(rating)::numeric, 1) from reviews where listing_id = v_listing),
      rating_count = (select count(*) from reviews where listing_id = v_listing)
    where id = v_listing;
  end if;
  if v_shop is not null then
    update shops set
      rating = coalesce((select round(avg(rating)::numeric, 1) from reviews where shop_id = v_shop), 0),
      rating_count = (select count(*) from reviews where shop_id = v_shop)
    where id = v_shop;
  end if;
  return null;
end $$;
drop trigger if exists reviews_refresh_rating on public.reviews;
create trigger reviews_refresh_rating after insert or update or delete on public.reviews
  for each row execute function private.refresh_rating();

-- Örnek verideki uydurma puanları sıfırla: puan artık yalnızca gerçek yorumlardan gelir
update public.shops set rating = 0 where rating_count = 0;

-- ---------- Sipariş ve kurye takibi ----------
alter table public.orders add column if not exists courier_lat double precision;
alter table public.orders add column if not exists courier_lng double precision;
alter table public.orders add column if not exists courier_at timestamptz;
alter table public.orders add column if not exists status_at timestamptz;

-- İşletme sahibi, "Yolda" olan siparişin kurye konumunu günceller
create or replace function public.update_courier_location(p_order uuid, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_lat not between 40 and 42 or p_lng not between 36 and 39 then raise exception 'Konum Ordu dışında'; end if;
  update orders o set courier_lat = p_lat, courier_lng = p_lng, courier_at = now()
  from shops s
  where o.id = p_order and s.id = o.shop_id and s.owner_id = auth.uid() and o.status = 'Yolda';
  if not found then raise exception 'Bu sipariş için konum paylaşılamaz'; end if;
end $$;
revoke all on function public.update_courier_location(uuid, double precision, double precision) from public, anon;
grant execute on function public.update_courier_location(uuid, double precision, double precision) to authenticated;

-- Durum değişince zamanı tut; teslim edilince ya da iptalde konumu sil (gizlilik)
create or replace function private.order_status_time()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  if new.status is distinct from old.status then
    new.status_at := now();
    if new.status <> 'Yolda' then
      new.courier_lat := null; new.courier_lng := null; new.courier_at := null;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists order_status_time on public.orders;
create trigger order_status_time before update of status on public.orders
  for each row execute function private.order_status_time();

-- ---------- Hava uyarıları ----------
create table if not exists public.weather_alert_log (
  day date not null,
  kind text not null,
  created_at timestamptz not null default now(),
  primary key (day, kind)
);
alter table public.weather_alert_log enable row level security;
revoke all on public.weather_alert_log from anon, authenticated;

insert into private.app_config (key, value)
values ('weather_function_url', 'https://qmvcpwjjvdkmkndyyitt.supabase.co/functions/v1/weather-alerts')
on conflict (key) do update set value = excluded.value;

create or replace function private.run_weather_alerts() returns void
language plpgsql security definer set search_path = public, private as $$
begin
  perform net.http_post(
    url := (select value from private.app_config where key = 'weather_function_url'),
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', (select value from private.app_config where key = 'push_hook_secret')),
    timeout_milliseconds := 30000
  );
end $$;

do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('ordu-weather-alerts') where exists (select 1 from cron.job where jobname = 'ordu-weather-alerts');
  perform cron.schedule('ordu-weather-alerts', '7 * * * *', 'select private.run_weather_alerts()');
exception when others then
  raise notice 'pg_cron kurulamadı, hava uyarıları otomatik çalışmayacak: %', sqlerrm;
end $$;

-- ---------- Şehir talepleri ve şikâyetler ----------
create table if not exists public.city_reports (
  id uuid primary key default gen_random_uuid(),
  code text not null default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('Yol ve kaldırım', 'Çöp ve temizlik', 'Aydınlatma', 'Su ve kanalizasyon', 'Park ve yeşil alan', 'Gürültü', 'Diğer')),
  description text not null check (char_length(description) between 10 and 1500),
  images text[] not null default '{}' check (cardinality(images) <= 3),
  lat double precision,
  lng double precision,
  address text check (char_length(address) <= 200),
  district text,
  status text not null default 'Alındı' check (status in ('Alındı', 'İnceleniyor', 'Belediyeye iletildi', 'Çözüldü', 'Reddedildi')),
  admin_note text check (char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists city_reports_user_idx on public.city_reports (user_id, created_at desc);
create index if not exists city_reports_status_idx on public.city_reports (status, created_at desc);
alter table public.city_reports enable row level security;

drop policy if exists "reports read own or admin" on public.city_reports;
create policy "reports read own or admin" on public.city_reports for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "reports insert own" on public.city_reports;
create policy "reports insert own" on public.city_reports for insert to authenticated with check (user_id = auth.uid() and status = 'Alındı' and admin_note is null);
drop policy if exists "reports admin update" on public.city_reports;
create policy "reports admin update" on public.city_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "reports delete own or admin" on public.city_reports;
create policy "reports delete own or admin" on public.city_reports for delete to authenticated using (user_id = auth.uid() or public.is_admin());
grant select, insert, delete on public.city_reports to authenticated;
grant update (status, admin_note, updated_at) on public.city_reports to authenticated;

-- Fotoğraflar yalnızca bizim depomuzdan; günde en fazla 5 talep
create or replace function private.city_report_guard()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_prefix text := (select value from private.app_config where key = 'storage_public_prefix');
begin
  if exists (select 1 from unnest(new.images) u where v_prefix is null or left(u, char_length(v_prefix)) <> v_prefix) then
    raise exception 'Fotoğraflar yalnızca uygulama içinden yüklenebilir';
  end if;
  if (select count(*) from city_reports where user_id = new.user_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Bir günde en fazla 5 talep gönderebilirsin';
  end if;
  return new;
end $$;
drop trigger if exists city_report_guard on public.city_reports;
create trigger city_report_guard before insert on public.city_reports
  for each row execute function private.city_report_guard();

-- Durum değişince talep sahibine bildirim
create or replace function private.on_city_report_status()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  if new.status is distinct from old.status then
    new.updated_at := now();
    perform private.send_push(
      'Talebin: ' || new.status,
      '#' || new.code || ' · ' || new.category || coalesce(' · ' || left(new.admin_note, 100), ''),
      '/talep', array[new.user_id], null);
  end if;
  return new;
end $$;
drop trigger if exists city_report_status on public.city_reports;
create trigger city_report_status before update of status on public.city_reports
  for each row execute function private.on_city_report_status();
