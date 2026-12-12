-- =====================================================================
-- Ordu Cepte — Supabase veritabanı şeması
-- Supabase panelinde: SQL Editor → New query → bu dosyanın tamamını
-- yapıştır → Run. Ardından seed.sql dosyasını aynı şekilde çalıştır.
-- =====================================================================


-- ---------- Profiller ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Ordulu',
  account_type text not null default 'Bireysel' check (account_type in ('Bireysel', 'Kurumsal')),
  phone text,
  created_at timestamptz not null default now()
);


-- ---------- İlanlar / şehir kayıtları ----------
-- Eczane, firma, haber gibi yönetici kayıtları (owner_id boş) ve
-- kullanıcı ilanları (pazar, iş, kayıp, kan...) aynı tabloda tutulur.
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  module_id text not null,
  title text not null check (char_length(title) between 3 and 140),
  subtitle text,
  body text check (char_length(body) <= 4000),
  category text,
  phone text,
  address text,
  lat double precision,
  lng double precision,
  price text,
  date_text text,
  badge text,
  badge_color text,
  meta jsonb,
  owner_id uuid references public.profiles(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists listings_module_idx on public.listings (module_id, created_at desc);
create index if not exists listings_owner_idx on public.listings (owner_id);

-- Kullanıcıların ilan verebildiği bölümler
create or replace function public.is_postable(m text) returns boolean language sql immutable set search_path = '' as $$
  select m in ('etkinlik','is','pazar','kayip','trafik','kan','emlak','vasita')
$$;

-- ---------- Favoriler ----------
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- ---------- İşletmeler ve menüler (Sofra, Çiçek) ----------
create table if not exists public.shops (
  id text primary key,
  type text not null check (type in ('sofra', 'cicek')),
  name text not null,
  cuisine text,
  rating numeric(2,1) default 5.0,
  eta text,
  min_order integer not null default 0,
  owner_id uuid references public.profiles(id) on delete set null,
  is_open boolean not null default true
);

create table if not exists public.menu_items (
  id text primary key,
  shop_id text not null references public.shops(id) on delete cascade,
  section text not null,
  name text not null,
  description text,
  price integer not null check (price >= 0),
  sort integer not null default 0,
  is_available boolean not null default true
);

-- ---------- Bekleyen işletme sahipleri ----------
-- İşletme sahibi henüz üye değilse e-postası burada bekler; ilk girişte işletme otomatik bağlanır.
-- RLS açık ve hiç kural yok: API'den okunamaz (e-postalar gizli kalır).
create table if not exists public.pending_shop_owners (
  shop_id text not null references public.shops(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  primary key (shop_id, email)
);
alter table public.pending_shop_owners enable row level security;
revoke all on public.pending_shop_owners from anon, authenticated;

-- Yeni üye kaydolunca profil açılır; bekleyen işletmesi varsa bağlanır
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
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Siparişler ----------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null default upper(substr(md5(random()::text), 1, 6)),
  user_id uuid not null references public.profiles(id) on delete cascade,
  shop_id text not null references public.shops(id),
  subtotal integer not null,
  delivery_fee integer not null default 25,
  discount integer not null default 0,
  total integer not null,
  address text not null,
  note text,
  status text not null default 'Hazırlanıyor' check (status in ('Hazırlanıyor', 'Yolda', 'Teslim edildi', 'İptal')),
  created_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id text references public.menu_items(id) on delete set null,
  name text not null,
  price integer not null,
  qty integer not null check (qty > 0)
);

-- Fiyatları sunucu hesaplar: uygulama yalnızca ürün id + adet gönderir.
create or replace function public.place_order(p_shop_id text, p_items jsonb, p_address text, p_note text, p_promo text)
returns public.orders language plpgsql security definer set search_path = public as $$
declare
  v_shop public.shops;
  v_sub integer := 0;
  v_disc integer := 0;
  v_order public.orders;
  r record;
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
  select * into v_shop from shops where id = p_shop_id and is_open;
  if not found then raise exception 'İşletme şu an kapalı'; end if;
  if char_length(coalesce(p_address, '')) < 8 then raise exception 'Adres eksik'; end if;

  for r in
    select m.id, m.name, m.price, (x->>'qty')::int as qty
    from jsonb_array_elements(p_items) x
    join menu_items m on m.id = x->>'id' and m.shop_id = p_shop_id and m.is_available
  loop
    if r.qty < 1 or r.qty > 50 then raise exception 'Geçersiz adet'; end if;
    v_sub := v_sub + r.price * r.qty;
  end loop;

  if v_sub = 0 then raise exception 'Sepet boş'; end if;
  if v_sub < v_shop.min_order then raise exception 'Minimum sepet tutarı % ₺', v_shop.min_order; end if;

  if upper(coalesce(p_promo, '')) = 'ILKSOFRA' and v_shop.type = 'sofra'
     and not exists (select 1 from orders o join shops s on s.id = o.shop_id where o.user_id = auth.uid() and s.type = 'sofra') then
    v_disc := 100;
  end if;

  insert into orders (user_id, shop_id, subtotal, discount, total, address, note)
  values (auth.uid(), p_shop_id, v_sub, v_disc, greatest(0, v_sub + 25 - v_disc), p_address, nullif(p_note, ''))
  returning * into v_order;

  insert into order_items (order_id, menu_item_id, name, price, qty)
  select v_order.id, m.id, m.name, m.price, (x->>'qty')::int
  from jsonb_array_elements(p_items) x
  join menu_items m on m.id = x->>'id' and m.shop_id = p_shop_id;

  return v_order;
end $$;

-- ---------- Mesajlaşma (ilan sahibi ↔ ilgilenen) ----------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  title text not null,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  last_message text,
  updated_at timestamptz not null default now(),
  unique (listing_id, buyer_id)
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at);

create or replace function public.touch_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update conversations set last_message = new.body, updated_at = new.created_at where id = new.conversation_id;
  return new;
end $$;
drop trigger if exists on_message_insert on public.messages;
create trigger on_message_insert after insert on public.messages
  for each row execute function public.touch_conversation();

-- İlan için sohbet aç (varsa mevcut olanı döndür)
create or replace function public.start_conversation(p_listing_id uuid)
returns public.conversations language plpgsql security definer set search_path = public as $$
declare
  v_l public.listings;
  v_c public.conversations;
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
  select * into v_l from listings where id = p_listing_id;
  if v_l.owner_id is null then raise exception 'Bu kayda mesaj gönderilemez'; end if;
  if v_l.owner_id = auth.uid() then raise exception 'Kendi ilanına mesaj gönderemezsin'; end if;
  insert into conversations (listing_id, title, buyer_id, seller_id)
  values (p_listing_id, v_l.title, auth.uid(), v_l.owner_id)
  on conflict (listing_id, buyer_id) do update set updated_at = conversations.updated_at
  returning * into v_c;
  return v_c;
end $$;

-- =====================================================================
-- Güvenlik kuralları (Row Level Security)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.favorites enable row level security;
alter table public.shops enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Profiller: herkes ad görebilir, yalnızca kendi profilini düzenler
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- İlanlar: herkes aktif ilanları görür; üye yalnızca izinli bölümlere kendi adına ilan açar
drop policy if exists "listings read" on public.listings;
create policy "listings read" on public.listings for select using (is_active or owner_id = auth.uid());
drop policy if exists "listings insert own" on public.listings;
create policy "listings insert own" on public.listings for insert
  with check (auth.uid() = owner_id and public.is_postable(module_id));
drop policy if exists "listings update own" on public.listings;
create policy "listings update own" on public.listings for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "listings delete own" on public.listings;
create policy "listings delete own" on public.listings for delete using (auth.uid() = owner_id);

-- Favoriler: yalnızca kendi favorileri
drop policy if exists "favorites own" on public.favorites;
create policy "favorites own" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- İşletme ve menüler: herkes okur, işletme sahibi düzenler
drop policy if exists "shops read" on public.shops;
create policy "shops read" on public.shops for select using (true);
drop policy if exists "shops owner update" on public.shops;
create policy "shops owner update" on public.shops for update using (auth.uid() = owner_id);
drop policy if exists "menu read" on public.menu_items;
create policy "menu read" on public.menu_items for select using (true);
drop policy if exists "menu owner write" on public.menu_items;
create policy "menu owner write" on public.menu_items for all
  using (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));

-- Siparişler: müşteri kendi siparişlerini, işletme sahibi kendi işletmesine gelenleri görür.
-- Ekleme yalnızca place_order() fonksiyonu üzerinden yapılır.
drop policy if exists "orders read" on public.orders;
create policy "orders read" on public.orders for select using (
  auth.uid() = user_id or exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid())
);
drop policy if exists "orders shop update" on public.orders;
create policy "orders shop update" on public.orders for update
  using (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
drop policy if exists "order items read" on public.order_items;
create policy "order items read" on public.order_items for select using (
  exists (select 1 from orders o where o.id = order_id)
);

-- Sohbetler: yalnızca iki taraf
drop policy if exists "conversations participants" on public.conversations;
create policy "conversations participants" on public.conversations for select
  using (auth.uid() in (buyer_id, seller_id));
drop policy if exists "messages read" on public.messages;
create policy "messages read" on public.messages for select using (
  exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id))
);
drop policy if exists "messages send" on public.messages;
create policy "messages send" on public.messages for insert with check (
  auth.uid() = sender_id and
  exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id))
);

-- Fonksiyon yetkileri
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_conversation() from public, anon, authenticated;
revoke all on function public.place_order(text, jsonb, text, text, text) from public, anon;
grant execute on function public.place_order(text, jsonb, text, text, text) to authenticated;
revoke all on function public.start_conversation(uuid) from public, anon;
grant execute on function public.start_conversation(uuid) to authenticated;

-- Hesap silme (App Store ve Play Store kuralları gereği uygulama içinden yapılabilmeli)
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Data API erişimi (asıl koruma yukarıdaki RLS kurallarıdır)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.listings, public.shops, public.menu_items to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.listings, public.favorites to authenticated;
grant select, update on public.shops, public.orders to authenticated;
grant select, insert, update, delete on public.menu_items to authenticated;
grant select on public.order_items, public.conversations to authenticated;
grant select, insert on public.messages to authenticated;

-- Canlı güncellemeler (mesajlar ve sipariş durumu)
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; end $$;
