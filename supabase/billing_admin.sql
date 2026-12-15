-- =====================================================================
-- Ordu Cepte — yönetim paneli: abonelik ve gelir özeti
-- billing.sql ve features.sql'den SONRA çalıştır.
-- =====================================================================

-- Satın almanın ilk kayda geçtiği an (aylık yeni abonelik grafiği için)
alter table public.store_purchases add column if not exists created_at timestamptz not null default now();

-- Fiyatlar (TL / yıl, KDV ve Google payı dahil brüt). Play Console'da fiyat değişirse burayı da güncelle.
create or replace function private.plan_price(p_product text)
returns numeric language sql immutable as $$
  select case p_product when 'kurumsal_yillik' then 500 when 'reklamsiz_yillik' then 149.99 else 0 end::numeric
$$;

/**
 * Yöneticiye abonelik özeti:
 *  - özet: aktif kurumsal / reklamsız sayısı, tahmini yıllık brüt gelir, 30 gün içinde bitecekler
 *  - aylar: son 12 ayda her ay yeni başlayan abonelik sayısı ve brüt tutarı
 *  - liste: tüm abonelikler (ad, e-posta, ürün, durum, bitiş)
 * Kurumsal üyeliği satın alma olmadan (elle) verilmiş hesaplar da "elle" olarak listelenir.
 */
create or replace function public.admin_billing_summary()
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare
  v jsonb;
begin
  if not public.is_admin() then raise exception 'Yetkin yok'; end if;

  with subs as (
    select sp.purchase_token, sp.user_id, sp.product_id, sp.state, sp.expires_at, sp.created_at, sp.updated_at,
           (sp.expires_at > now() and coalesce(sp.state, '') in ('SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED')) as active,
           false as manual
      from store_purchases sp
    union all
    -- satın alması olmadan kurumsal yapılmış hesaplar
    select null, p.id, 'kurumsal_yillik', 'ELLE', p.corporate_until, p.corporate_until - interval '1 year', p.corporate_until,
           p.corporate_until > now(), true
      from profiles p
     where p.corporate_until is not null
       and not exists (select 1 from store_purchases s2 where s2.user_id = p.id and s2.product_id = 'kurumsal_yillik')
  ),
  rows as (
    select s.*, pr.name, u.email
      from subs s
      left join profiles pr on pr.id = s.user_id
      left join auth.users u on u.id = s.user_id
  )
  select jsonb_build_object(
    'ozet', jsonb_build_object(
      'kurumsal_aktif', (select count(*) from rows where product_id = 'kurumsal_yillik' and active),
      'reklamsiz_aktif', (select count(*) from rows where product_id = 'reklamsiz_yillik' and active),
      'elle_kurumsal', (select count(*) from rows where manual and active),
      'yillik_gelir', (select coalesce(sum(private.plan_price(product_id)), 0) from rows where active and not manual),
      'bitecek_30', (select count(*) from rows where active and expires_at < now() + interval '30 days'),
      'iptal_edilmis', (select count(*) from rows where active and state = 'SUBSCRIPTION_STATE_CANCELED'),
      'suresi_dolan', (select count(*) from rows where not active)
    ),
    'aylar', coalesce((
      select jsonb_agg(jsonb_build_object('ay', to_char(m, 'YYYY-MM'), 'adet', coalesce(c.adet, 0), 'tutar', coalesce(c.tutar, 0)) order by m)
        from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m
        left join (
          select date_trunc('month', created_at) ay, count(*) adet, sum(private.plan_price(product_id)) tutar
            from rows where not manual group by 1
        ) c on c.ay = m
    ), '[]'::jsonb),
    'liste', coalesce((
      select jsonb_agg(jsonb_build_object(
               'ad', name, 'eposta', email, 'urun', product_id, 'durum', state, 'aktif', active, 'elle', manual,
               'bitis', expires_at, 'baslangic', created_at, 'guncelleme', updated_at)
             order by active desc, expires_at asc nulls last)
        from rows
    ), '[]'::jsonb)
  ) into v;
  return v;
end $$;
revoke all on function public.admin_billing_summary() from public, anon;
grant execute on function public.admin_billing_summary() to authenticated;
