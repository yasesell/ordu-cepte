-- =====================================================================
-- Ordu Cepte — telefon bildirimleri (Firebase Cloud Messaging)
-- admin.sql'den SONRA çalıştır. Ardından supabase/functions/send-push'u yayınla
-- ve FCM_SERVICE_ACCOUNT sırrını ekle.
-- =====================================================================

-- Gizli ayarlar (API'den erişilemez)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_config (key text primary key, value text not null);
insert into private.app_config (key, value)
values ('push_hook_secret', encode(extensions.gen_random_bytes(24), 'hex'))
on conflict (key) do nothing;
-- Kendi projende bu adresi kendi proje adresinle değiştir
insert into private.app_config (key, value)
values ('push_function_url', 'https://qmvcpwjjvdkmkndyyitt.supabase.co/functions/v1/send-push')
on conflict (key) do update set value = excluded.value;

-- Cihaz kayıtları (giriş yapmamış kullanıcılar da duyuru alır; user_id boş kalır)
create table if not exists public.push_tokens (
  token text primary key check (char_length(token) between 20 and 4096),
  user_id uuid references public.profiles(id) on delete set null,
  platform text,
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

create or replace function public.register_push_token(p_token text, p_platform text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_token is null or char_length(p_token) not between 20 and 4096 then raise exception 'Geçersiz cihaz kodu'; end if;
  insert into push_tokens (token, user_id, platform, updated_at)
  values (p_token, auth.uid(), left(p_platform, 20), now())
  on conflict (token) do update set user_id = auth.uid(), platform = excluded.platform, updated_at = now();
end $$;

create or replace function public.unregister_push_token(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from push_tokens where token = p_token;
$$;

revoke all on function public.register_push_token(text, text) from public;
revoke all on function public.unregister_push_token(text) from public;
grant execute on function public.register_push_token(text, text) to anon, authenticated;
grant execute on function public.unregister_push_token(text) to anon, authenticated;

-- Gönderici fonksiyonun kullandığı uçlar (yalnızca service_role + gizli anahtar)
create or replace function public.push_targets(p_secret text, p_user_ids uuid[])
returns table (token text) language plpgsql stable security definer set search_path = public, private as $$
begin
  if p_secret is distinct from (select value from private.app_config where key = 'push_hook_secret') then
    raise exception 'unauthorized';
  end if;
  return query
    select t.token from push_tokens t
    where p_user_ids is null or t.user_id = any (p_user_ids);
end $$;

create or replace function public.push_drop_tokens(p_secret text, p_tokens text[])
returns void language plpgsql security definer set search_path = public, private as $$
begin
  if p_secret is distinct from (select value from private.app_config where key = 'push_hook_secret') then
    raise exception 'unauthorized';
  end if;
  delete from push_tokens where token = any (p_tokens);
end $$;

revoke all on function public.push_targets(text, uuid[]) from public, anon, authenticated;
revoke all on function public.push_drop_tokens(text, text[]) from public, anon, authenticated;
grant execute on function public.push_targets(text, uuid[]) to service_role;
grant execute on function public.push_drop_tokens(text, text[]) to service_role;

-- Bildirimi gönderici fonksiyona iletir (arka planda; hata olursa asıl işlem etkilenmez)
create or replace function private.send_push(p_title text, p_body text, p_link text, p_user_ids uuid[])
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform net.http_post(
    url := (select value from private.app_config where key = 'push_function_url'),
    body := jsonb_build_object('title', p_title, 'body', coalesce(p_body, ''), 'link', p_link, 'user_ids', to_jsonb(p_user_ids)),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', (select value from private.app_config where key = 'push_hook_secret')),
    timeout_milliseconds := 10000
  );
exception when others then
  raise warning 'send_push başarısız: %', sqlerrm;
end $$;
revoke all on function private.send_push(text, text, text, uuid[]) from public, anon, authenticated;

-- 1) Yönetici duyurusu → herkese
create or replace function private.on_notification_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  perform private.send_push(new.title, new.body, new.link, null);
  return new;
end $$;
drop trigger if exists notification_push on public.notifications;
create trigger notification_push after insert on public.notifications
  for each row execute function private.on_notification_push();

-- 2) Yeni sipariş → işletme sahibine
create or replace function private.on_order_insert_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from shops where id = new.shop_id;
  if v_owner is not null then
    perform private.send_push('Yeni sipariş #' || new.code, new.total || ' ₺ · ' || left(new.address, 60), '/isletme', array[v_owner]);
  end if;
  return new;
end $$;
drop trigger if exists order_insert_push on public.orders;
create trigger order_insert_push after insert on public.orders
  for each row execute function private.on_order_insert_push();

-- 3) Sipariş durumu değişti → müşteriye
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
      array[new.user_id]
    );
  end if;
  return new;
end $$;
drop trigger if exists order_status_push on public.orders;
create trigger order_status_push after update of status on public.orders
  for each row execute function private.on_order_status_push();

-- 4) Yeni mesaj → karşı tarafa
create or replace function private.on_message_push()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare c conversations; v_to uuid; v_name text;
begin
  select * into c from conversations where id = new.conversation_id;
  v_to := case when new.sender_id = c.buyer_id then c.seller_id else c.buyer_id end;
  select name into v_name from profiles where id = new.sender_id;
  perform private.send_push(coalesce(v_name, 'Yeni mesaj') || ' · ' || left(c.title, 40), left(new.body, 140), '/sohbet/' || c.id, array[v_to]);
  return new;
end $$;
drop trigger if exists message_push on public.messages;
create trigger message_push after insert on public.messages
  for each row execute function private.on_message_push();
