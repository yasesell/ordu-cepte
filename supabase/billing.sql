-- =====================================================================
-- Ordu Cepte — ücretli kurumsal üyelik (Google Play aboneliği, yıllık)
-- admin.sql'den SONRA çalıştır.
-- Kurumsal hesap: geçerli kurumsal üyeliği olanlar, işletme sahipleri ve yöneticiler.
-- =====================================================================

alter table public.profiles add column if not exists corporate_until timestamptz;

-- Hesap türü artık doğrudan değiştirilemez; set_account_type() üzerinden değişir
revoke update on public.profiles from authenticated;
grant update (name, phone) on public.profiles to authenticated;

-- Doğrulanmış mağaza satın almaları (yalnızca sunucu yazar)
create table if not exists public.store_purchases (
  purchase_token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  state text,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.store_purchases enable row level security;
revoke all on public.store_purchases from anon, authenticated;
grant select on public.store_purchases to authenticated;
drop policy if exists "kendi satın almalarım" on public.store_purchases;
create policy "kendi satın almalarım" on public.store_purchases for select to authenticated using (user_id = auth.uid());

create or replace function public.can_be_corporate(p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select corporate_until > now() or is_admin from profiles where id = p_uid), false)
      or exists (select 1 from shops where owner_id = p_uid)
$$;
revoke all on function public.can_be_corporate(uuid) from public, anon, authenticated;

-- Bireysel'e her zaman geçilebilir; Kurumsal için üyelik (ya da işletme sahipliği) gerekir
create or replace function public.set_account_type(p_type text)
returns text language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Giriş yapmalısın'; end if;
  if p_type = 'Bireysel' then
    update profiles set account_type = 'Bireysel' where id = v_uid;
    return 'Bireysel';
  elsif p_type = 'Kurumsal' then
    if not can_be_corporate(v_uid) then
      raise exception 'Kurumsal hesap için yıllık kurumsal üyelik gerekiyor' using errcode = 'P0001', hint = 'kurumsal_gerekli';
    end if;
    update profiles set account_type = 'Kurumsal' where id = v_uid;
    return 'Kurumsal';
  end if;
  raise exception 'Geçersiz hesap türü';
end $$;
revoke all on function public.set_account_type(text) from public, anon;
grant execute on function public.set_account_type(text) to authenticated;

-- Süresi dolan kurumsal üyelikleri bireysele düşürür (uygulama açılışında çağrılır)
create or replace function public.sync_account_type()
returns text language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_type text;
begin
  if v_uid is null then return null; end if;
  select account_type into v_type from profiles where id = v_uid;
  if v_type = 'Kurumsal' and not can_be_corporate(v_uid) then
    update profiles set account_type = 'Bireysel' where id = v_uid;
    return 'Bireysel';
  end if;
  return v_type;
end $$;
revoke all on function public.sync_account_type() from public, anon;
grant execute on function public.sync_account_type() to authenticated;
