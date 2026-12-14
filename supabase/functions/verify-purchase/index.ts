// Ordu Cepte — Google Play abonelik doğrulama (kurumsal üyelik)
// Uygulama, giriş yapmış kullanıcının oturum koduyla çağırır: { productId, purchaseToken }
// Google Play Developer API'den aboneliği sorgular; aktifse profili "Kurumsal" yapar ve bitiş tarihini yazar.
// Gerekli: FCM_SERVICE_ACCOUNT sırrındaki hizmet hesabı, Play Console > Kullanıcılar ve izinler'de
// "Finansal verileri görüntüleme" ve "Siparişleri ve abonelikleri yönetme" izniyle davet edilmiş olmalı.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

const PACKAGE = 'com.orducepte.app';
const PRODUCTS = new Set(['kurumsal_yillik', 'reklamsiz_yillik']);

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const b64url = (bytes: Uint8Array) => {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64urlJson = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));

let cached: { token: string; exp: number } | null = null;

async function accessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;
  const head = b64urlJson({ alg: 'RS256', typ: 'JWT' });
  const claim = b64urlJson({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claim}`)));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${head}.${claim}.${b64url(sig)}`,
  });
  const j = await res.json();
  if (!j.access_token) throw new Error('Google erişim kodu alınamadı');
  cached = { token: j.access_token, exp: now + (j.expires_in ?? 3600) };
  return j.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST bekleniyor' }, 405);

  // Kim çağırıyor?
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: who, error: authErr } = await sb.auth.getUser(jwt);
  if (authErr || !who?.user) return json({ error: 'Giriş yapmalısın' }, 401);
  const userId = who.user.id;

  let body: { productId?: string; purchaseToken?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Geçersiz istek' }, 400);
  }
  const productId = body.productId ?? '';
  const token = body.purchaseToken ?? '';
  if (!PRODUCTS.has(productId) || token.length < 20) return json({ error: 'Geçersiz ürün' }, 400);

  // Aynı satın alma başka bir hesaba bağlanamaz
  const { data: existing } = await sb.from('store_purchases').select('user_id').eq('purchase_token', token).maybeSingle();
  if (existing && existing.user_id !== userId) return json({ error: 'Bu satın alma başka bir hesaba bağlı' }, 409);

  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT');
  if (!raw) return json({ error: 'Doğrulama henüz kurulmadı', retry: true }, 503);
  let sa: ServiceAccount;
  try {
    sa = JSON.parse(raw);
  } catch {
    return json({ error: 'Doğrulama ayarı hatalı', retry: true }, 503);
  }

  let g: {
    subscriptionState?: string;
    lineItems?: { productId?: string; expiryTime?: string }[];
    acknowledgementState?: string;
  };
  try {
    const res = await fetch(
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`,
      { headers: { Authorization: `Bearer ${await accessToken(sa)}` } },
    );
    g = await res.json();
    if (!res.ok) {
      // 401/403: hizmet hesabı Play Console'a eklenmemiş → uygulama daha sonra tekrar dener
      const retry = res.status === 401 || res.status === 403 || res.status >= 500;
      return json({ error: 'Google Play doğrulaması başarısız', status: res.status, retry }, retry ? 503 : 400);
    }
  } catch {
    return json({ error: 'Google Play’e ulaşılamadı', retry: true }, 503);
  }

  const item = g.lineItems?.find((l) => l.productId === productId);
  const active = g.subscriptionState === 'SUBSCRIPTION_STATE_ACTIVE' || g.subscriptionState === 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD';
  const until = item?.expiryTime ?? null;

  await sb.from('store_purchases').upsert({
    purchase_token: token,
    user_id: userId,
    product_id: productId,
    state: g.subscriptionState ?? null,
    expires_at: until,
    updated_at: new Date().toISOString(),
  });

  if (!item || !active || !until) return json({ ok: false, state: g.subscriptionState ?? null });
  // Reklamsız abonelik yalnızca kayda geçer (yönetim panelindeki abonelik/gelir özeti için)
  if (productId !== 'kurumsal_yillik') return json({ ok: true, until });

  await sb.from('profiles').update({ corporate_until: until, account_type: 'Kurumsal' }).eq('id', userId);
  // Kayıtları üyelik süresince öne çıkar
  await sb.from('listings').update({ featured_until: until }).eq('owner_id', userId);
  return json({ ok: true, until });
});
