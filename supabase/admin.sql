-- =====================================================================
-- Ordu Cepte — yönetici rolü, yönetim yetkileri ve uygulama içi bildirimler
-- schema.sql'den SONRA çalıştır.
-- =====================================================================

-- ---------- Yönetici bayrağı ----------
alter table public.profiles add column if not exists is_admin boolean not null default false;

-- Kullanıcı kendi profilinde yalnızca ad / hesap türü / telefonu değiştirebilir (is_admin'i değiştiremez)
revoke update on public.profiles from authenticated;
grant update (name, account_type, phone) on public.profiles to authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Henüz üye olmamış yöneticiler: o e-postayla ilk girişte yönetici olur (API'den okunamaz)
create table if not exists public.pending_admins (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.pending_admins enable row level security;
revoke all on public.pending_admins from anon, authenticated;

-- Yeni üye: profil + bekleyen işletme sahipliği + bekleyen yöneticilik
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;

  update public.shops s set owner_id = new.id
  from public.pending_shop_owners p
  where p.shop_id = s.id and lower(p.email) = lower(new.email);
  if found then
    update public.profiles set account_type = 'Kurumsal' where id = new.id;
    delete from public.pending_shop_owners where lower(email) = lower(new.email);
  end if;

  if exists (select 1 from public.pending_admins where lower(email) = lower(new.email)) then
    update public.profiles set is_admin = true where id = new.id;
    delete from public.pending_admins where lower(email) = lower(new.email);
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------- Yönetici yetkileri (RLS) ----------
drop policy if exists "listings admin all" on public.listings;
create policy "listings admin all" on public.listings for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "shops admin all" on public.shops;
create policy "shops admin all" on public.shops for all
  using (public.is_admin()) with check (public.is_admin());
grant insert, delete on public.shops to authenticated;

drop policy if exists "menu admin all" on public.menu_items;
create policy "menu admin all" on public.menu_items for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders admin read" on public.orders;
create policy "orders admin read" on public.orders for select using (public.is_admin());

-- İşletmeye sahip ata: üyeyse hemen bağlar, değilse ilk girişini bekler
create or replace function public.assign_shop_owner(p_shop_id text, p_email text)
returns text language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid;
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  if not exists (select 1 from shops where id = p_shop_id) then raise exception 'İşletme bulunamadı'; end if;
  if p_email is null or p_email !~ '^\S+@\S+\.\S+$' then raise exception 'Geçerli bir e-posta yaz'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email));
  delete from pending_shop_owners where shop_id = p_shop_id;
  if v_uid is not null then
    update shops set owner_id = v_uid where id = p_shop_id;
    update profiles set account_type = 'Kurumsal' where id = v_uid;
    return 'atandi';
  end if;
  update shops set owner_id = null where id = p_shop_id;
  insert into pending_shop_owners (shop_id, email) values (p_shop_id, lower(trim(p_email)));
  return 'bekliyor';
end $$;
revoke all on function public.assign_shop_owner(text, text) from public, anon;
grant execute on function public.assign_shop_owner(text, text) to authenticated;

-- İşletmenin sahibini e-postasıyla gösterir (yalnızca yönetici)
create or replace function public.admin_shop_owners()
returns table (shop_id text, email text, status text) language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  return query
    select s.id, u.email::text, 'atandi'::text from shops s join auth.users u on u.id = s.owner_id
    union all
    select p.shop_id, p.email, 'bekliyor'::text from pending_shop_owners p;
end $$;
revoke all on function public.admin_shop_owners() from public, anon;
grant execute on function public.admin_shop_owners() to authenticated;

-- Panel özeti (yalnızca yönetici)
create or replace function public.admin_stats()
returns json language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;
  return json_build_object(
    'users', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'listings', (select count(*) from listings where owner_id is null),
    'user_listings', (select count(*) from listings where owner_id is not null),
    'orders_today', (select count(*) from orders where created_at::date = (now() at time zone 'Europe/Istanbul')::date),
    'orders_total', (select count(*) from orders),
    'shops', (select count(*) from shops)
  );
end $$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- ---------- Uygulama içi bildirimler ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  body text check (char_length(body) <= 1000),
  icon text not null default 'bullhorn-outline',
  color text not null default '#5AB4F0',
  link text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists notifications_created_idx on public.notifications (created_at desc);
alter table public.notifications enable row level security;

drop policy if exists "notifications read" on public.notifications;
create policy "notifications read" on public.notifications for select using (true);
drop policy if exists "notifications admin write" on public.notifications;
create policy "notifications admin write" on public.notifications for all
  using (public.is_admin()) with check (public.is_admin());

grant select on public.notifications to anon, authenticated;
grant insert, update, delete on public.notifications to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; end $$;

-- ---------- Kayıt görselleri ----------
alter table public.listings add column if not exists image_url text check (image_url is null or image_url ~ '^https://');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "listing images admin insert" on storage.objects;
create policy "listing images admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-images' and public.is_admin());
drop policy if exists "listing images admin update" on storage.objects;
create policy "listing images admin update" on storage.objects for update to authenticated
  using (bucket_id = 'listing-images' and public.is_admin());
drop policy if exists "listing images admin delete" on storage.objects;
create policy "listing images admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-images' and public.is_admin());
