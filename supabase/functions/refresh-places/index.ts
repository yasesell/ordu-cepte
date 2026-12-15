// Ordu Cepte — Google yer konumlarını yeniler
// pg_cron günde bir x-hook-secret ile çağırır. Google Haritalar kuralları:
//  - yer kimliği (place ID) süresiz saklanabilir,
//  - enlem/boylam en fazla 30 gün saklanabilir.
// Bu yüzden konumu 20 günden eski (ya da hiç alınmamış) kayıtları Places API'den yeniler; yenilenemeyen ve
// 30 günü dolan Google konumlarını siler. Gerekli sır: GOOGLE_PLACES_KEY (yalnızca Places API (New) ile sınırlı anahtar).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const DAY = 86400e3;

Deno.serve(async (req) => {
  const { data: ok } = await sb.rpc('check_hook_secret', { p_secret: req.headers.get('x-hook-secret') ?? '' });
  if (!ok) return json({ error: 'Yetkisiz' }, 401);
  const key = Deno.env.get('GOOGLE_PLACES_KEY');

  const staleBefore = new Date(Date.now() - 20 * DAY).toISOString();
  const { data: rows, error } = await sb
    .from('listings')
    .select('id, title, gmaps_place_id, coords_at, coords_source')
    .not('gmaps_place_id', 'is', null)
    .or(`coords_at.is.null,coords_at.lt.${staleBefore},coords_source.neq.google`)
    .limit(100);
  if (error) return json({ error: error.message }, 500);

  const updated: string[] = [];
  const failed: string[] = [];
  if (key) {
    for (const r of rows ?? []) {
      // Elle girilmiş konuma dokunma; OpenStreetMap konumu Google konumuyla değiştirilir
      if (r.coords_source === 'elle') continue;
      try {
        const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(r.gmaps_place_id)}`, {
          headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'location' },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) throw new Error(String(res.status));
        const loc = ((await res.json()) as { location?: { latitude: number; longitude: number } }).location;
        if (!loc) throw new Error('konum yok');
        await sb
          .from('listings')
          .update({ lat: loc.latitude, lng: loc.longitude, coords_source: 'google', coords_at: new Date().toISOString() })
          .eq('id', r.id);
        updated.push(r.title);
      } catch (e) {
        failed.push(`${r.title}: ${(e as Error).message}`);
      }
    }
  }

  // 30 günü dolan Google konumlarını sil (yenilenemediyse)
  const expired = new Date(Date.now() - 30 * DAY).toISOString();
  const { data: purged } = await sb
    .from('listings')
    .update({ lat: null, lng: null, coords_at: null })
    .eq('coords_source', 'google')
    .lt('coords_at', expired)
    .select('title');

  return json({ ok: true, keySet: !!key, updated, failed, purged: (purged ?? []).map((p) => p.title) });
});
