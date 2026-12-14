// Ordu Cepte — telefon bildirimi gönderici (Firebase Cloud Messaging HTTP v1)
// Veritabanı tetikleyicileri (private.send_push) bu fonksiyonu gizli anahtarla çağırır.
// Gerekli sır: FCM_SERVICE_ACCOUNT (Firebase → Proje ayarları → Hizmet hesapları → yeni özel anahtar, JSON'un tamamı)
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const b64url = (bytes: Uint8Array) => {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64urlJson = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));

let cached: { token: string; exp: number } | null = null;

/** Hizmet hesabıyla Google'dan kısa ömürlü erişim kodu alır (1 saat, önbellekli) */
async function accessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;
  const head = b64urlJson({ alg: 'RS256', typ: 'JWT' });
  const claim = b64urlJson({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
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
  if (!j.access_token) throw new Error(`Google erişim kodu alınamadı: ${JSON.stringify(j)}`);
  cached = { token: j.access_token, exp: now + (j.expires_in ?? 3600) };
  return j.access_token;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST bekleniyor' }, 405);
  const secret = req.headers.get('x-hook-secret') ?? '';

  let payload: { title?: string; body?: string; link?: string | null; user_ids?: string[] | null; filter?: Record<string, unknown> | null };
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'Geçersiz istek' }, 400);
  }
  if (!payload.title) return json({ error: 'Başlık yok' }, 400);

  // Gizli anahtar veritabanında doğrulanır; yanlışsa hedef listesi dönmez
  const { data: targets, error } = await sb.rpc('push_targets', { p_secret: secret, p_user_ids: payload.user_ids ?? null, p_filter: payload.filter ?? null });
  if (error) return json({ error: 'Yetkisiz' }, 401);
  const tokens = (targets as { token: string }[]).map((t) => t.token);
  if (tokens.length === 0) return json({ sent: 0, total: 0 });

  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT');
  if (!raw) return json({ error: 'FCM_SERVICE_ACCOUNT sırrı eklenmemiş' }, 503);
  let sa: ServiceAccount;
  try {
    sa = JSON.parse(raw);
  } catch {
    return json({ error: 'FCM_SERVICE_ACCOUNT geçerli bir JSON değil' }, 500);
  }

  const bearer = await accessToken(sa);
  const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const dead: string[] = [];
  let sent = 0;
  const errors: string[] = [];

  // Aynı anda en fazla 25 istek
  for (let i = 0; i < tokens.length; i += 25) {
    await Promise.all(
      tokens.slice(i, i + 25).map(async (token) => {
        const res = await fetch(url, {
          method: 'POST',
          headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: {
              token,
              notification: { title: payload.title, body: payload.body ?? '' },
              data: payload.link ? { link: String(payload.link) } : {},
              android: { priority: 'HIGH', notification: { channel_id: 'default', sound: 'default', color: '#12B8B0' } },
            },
          }),
        });
        if (res.ok) {
          sent++;
          return;
        }
        const j = await res.json().catch(() => ({}));
        const code: string | undefined =
          j?.error?.details?.find?.((d: { errorCode?: string }) => d.errorCode)?.errorCode ?? j?.error?.status;
        // Uygulamayı kaldırmış ya da kodu geçersizleşmiş cihazlar listeden çıkarılır
        if (res.status === 404 || code === 'UNREGISTERED') dead.push(token);
        else if (errors.length < 3) errors.push(`${res.status} ${code ?? ''}`.trim());
      }),
    );
  }

  if (dead.length) await sb.rpc('push_drop_tokens', { p_secret: secret, p_tokens: dead });
  return json({ sent, total: tokens.length, dropped: dead.length, errors });
});
