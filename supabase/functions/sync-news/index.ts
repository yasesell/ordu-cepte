// Ordu Cepte — haber kaynaklarından (RSS / Atom) başlıkları çeker
// Zamanlayıcı (pg_cron) 30 dakikada bir x-hook-secret ile çağırır; yönetici "Şimdi çek" ile de çağırabilir.
// Her haber "haberler" bölümüne başlık + kısa özet + kaynağa bağlantı olarak eklenir (tam metin kopyalanmaz).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-hook-secret',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

type Feed = { id: string; name: string; url: string; category: string | null };
type Entry = { title: string; link: string; summary: string; image: string | null; date: string | null };

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&');
const stripTags = (s: string) => decode(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decode(m[1]).trim() : '';
};
const attr = (block: string, name: string, a: string) => {
  const m = block.match(new RegExp(`<${name}\\s[^>]*${a}=["']([^"']+)["']`, 'i'));
  return m ? decode(m[1]) : null;
};

function parse(xml: string): Entry[] {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  return blocks.map((b) => {
    const link = tag(b, 'link') || attr(b, 'link', 'href') || tag(b, 'guid');
    const rawSummary = tag(b, 'description') || tag(b, 'summary') || tag(b, 'content');
    const image =
      attr(b, 'enclosure', 'url') ||
      attr(b, 'media:content', 'url') ||
      attr(b, 'media:thumbnail', 'url') ||
      (rawSummary.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ?? null);
    return {
      title: stripTags(tag(b, 'title')).slice(0, 140),
      link: link.trim(),
      summary: stripTags(rawSummary).slice(0, 280),
      image: image && image.startsWith('https://') ? image : null,
      date: tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date') || null,
    };
  });
}

async function isAdminCaller(req: Request) {
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jwt) return false;
  const { data } = await sb.auth.getUser(jwt);
  if (!data?.user) return false;
  const { data: p } = await sb.from('profiles').select('is_admin').eq('id', data.user.id).maybeSingle();
  return !!p?.is_admin;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const secret = req.headers.get('x-hook-secret');
  const { data: ok } = secret ? await sb.rpc('check_hook_secret', { p_secret: secret }) : { data: false };
  if (!ok && !(await isAdminCaller(req))) return json({ error: 'Yetkisiz' }, 401);

  const { data: feeds, error } = await sb.from('news_feeds').select('id, name, url, category').eq('is_active', true);
  if (error) return json({ error: error.message }, 500);

  const weekAgo = Date.now() - 7 * 86400e3;
  const report: Record<string, number | string> = {};
  for (const f of (feeds ?? []) as Feed[]) {
    try {
      const res = await fetch(f.url, { headers: { 'User-Agent': 'OrduCepte/1.0 (+https://yasesell.github.io/ordu-cepte/)' }, signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const entries = parse(await res.text())
        .filter((e) => e.title.length >= 3 && /^https?:\/\//.test(e.link))
        .map((e) => ({ ...e, ts: e.date ? Date.parse(e.date) : NaN }))
        .filter((e) => Number.isNaN(e.ts) || e.ts > weekAgo)
        .slice(0, 20);
      const rows = entries.map((e) => ({
        module_id: 'haberler',
        title: e.title,
        subtitle: f.name,
        body: e.summary || null,
        category: f.category ?? 'Gündem',
        image_url: e.image,
        external_url: e.link,
        source: f.name,
        owner_id: null,
        ...(Number.isNaN(e.ts) ? {} : { created_at: new Date(e.ts).toISOString() }),
      }));
      if (rows.length) {
        const { error: upErr } = await sb.from('listings').upsert(rows, { onConflict: 'external_url', ignoreDuplicates: true });
        if (upErr) throw new Error(upErr.message);
      }
      await sb.from('news_feeds').update({ last_fetched_at: new Date().toISOString(), last_error: null, last_count: rows.length }).eq('id', f.id);
      report[f.name] = rows.length;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await sb.from('news_feeds').update({ last_fetched_at: new Date().toISOString(), last_error: msg.slice(0, 200) }).eq('id', f.id);
      report[f.name] = `hata: ${msg}`;
    }
  }
  // 30 günden eski otomatik haberleri temizle
  await sb.from('listings').delete().eq('module_id', 'haberler').not('source', 'is', null).lt('created_at', new Date(Date.now() - 30 * 86400e3).toISOString());
  return json({ ok: true, report });
});
