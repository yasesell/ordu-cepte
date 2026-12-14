// Ordu Cepte — hava uyarıları
// pg_cron saatte bir x-hook-secret ile çağırır. Ordu merkezi için önümüzdeki 24 saatin tahminini (Open-Meteo)
// eşiklerle karşılaştırır; aşılırsa "hava" kategorisinde bildirim ekler (aynı tür uyarı günde en fazla bir kez).
// Not: Bu otomatik tahmin uyarısıdır; resmi MGM uyarısının yerine geçmez.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const ORDU = { lat: 40.9839, lng: 37.8764 };

type Hourly = { time: string[]; wind_gusts_10m: number[]; precipitation: number[]; snowfall: number[]; temperature_2m: number[] };

const hh = (iso: string) => iso.slice(11, 16);

Deno.serve(async (req) => {
  const { data: ok } = await sb.rpc('check_hook_secret', { p_secret: req.headers.get('x-hook-secret') ?? '' });
  if (!ok) return json({ error: 'Yetkisiz' }, 401);

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${ORDU.lat}&longitude=${ORDU.lng}` +
    '&hourly=wind_gusts_10m,precipitation,snowfall,temperature_2m&forecast_hours=24&timezone=Europe%2FIstanbul';
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) return json({ error: `Open-Meteo ${res.status}` }, 502);
  const h = ((await res.json()) as { hourly: Hourly }).hourly;

  const alerts: { kind: string; title: string; body: string }[] = [];

  const gustMax = Math.max(...h.wind_gusts_10m);
  if (gustMax >= 70) {
    const at = h.time[h.wind_gusts_10m.indexOf(gustMax)];
    alerts.push({ kind: 'ruzgar', title: 'Kuvvetli rüzgâr bekleniyor', body: `Ordu'da saat ${hh(at)} civarı rüzgârın hamlesi ${Math.round(gustMax)} km/sa'e ulaşabilir. Çatı ve balkonlardaki eşyalara dikkat.` });
  }
  const rain24 = h.precipitation.reduce((a, b) => a + b, 0);
  const rainMax = Math.max(...h.precipitation);
  if (rain24 >= 30 || rainMax >= 10) {
    const at = h.time[h.precipitation.indexOf(rainMax)];
    alerts.push({ kind: 'yagis', title: 'Kuvvetli yağış bekleniyor', body: `Önümüzdeki 24 saatte ${Math.round(rain24)} mm yağış bekleniyor; en yoğun saat ${hh(at)} civarı. Dere yataklarından ve su baskını riski olan yerlerden uzak durun.` });
  }
  const snow24 = h.snowfall.reduce((a, b) => a + b, 0);
  if (snow24 >= 5) {
    alerts.push({ kind: 'kar', title: 'Kar yağışı bekleniyor', body: `Önümüzdeki 24 saatte yaklaşık ${Math.round(snow24)} cm kar bekleniyor. Yola çıkacaksan zincir ve kış lastiği bulundur.` });
  }
  const tMin = Math.min(...h.temperature_2m);
  if (tMin <= -5) {
    alerts.push({ kind: 'don', title: 'Don ve buzlanma uyarısı', body: `Sıcaklık ${Math.round(tMin)} °C'ye düşebilir. Yollarda buzlanmaya dikkat.` });
  }

  const today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  const sent: string[] = [];
  for (const a of alerts) {
    // Aynı tür uyarı aynı gün tekrar gönderilmez
    const { error } = await sb.from('weather_alert_log').insert({ day: today, kind: a.kind });
    if (error) continue;
    await sb.from('notifications').insert({
      title: a.title,
      body: `${a.body} (Otomatik tahmin; resmi uyarılar için MGM.)`,
      icon: 'weather-lightning-rainy',
      color: '#E9B44C',
      link: null,
      category: 'hava',
    });
    sent.push(a.kind);
  }
  return json({ ok: true, checked: { gustMax, rain24, rainMax, snow24, tMin }, sent });
});
