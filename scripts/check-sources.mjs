// @ts-nocheck
/** CI: nöbetçi eczane ve altın fiyatı kaynaklarına sunucudan erişilebiliyor mu? (sonuç: dist/source-check.txt) */
import { appendFileSync, mkdirSync } from 'fs';

const out = 'dist/source-check.txt';
mkdirSync('dist', { recursive: true });
async function check(name, url, marker) {
  try {
    const r = await fetch(url, { headers: { Accept: 'text/html', 'User-Agent': 'okhttp/4.12.0' } });
    const h = await r.text();
    const hits = h.match(marker)?.length ?? 0;
    const text = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 600);
    appendFileSync(out, `${name}: HTTP ${r.status}, ${hits} kayıt\n${text}\n\n`);
  } catch (e) {
    appendFileSync(out, `${name}: HATA ${String(e)}\n\n`);
  }
}
(async () => {
  await check('eczane-altinordu', 'https://ordu.eczanesistemi.net/list/701', /maps\.google/g);
  await check('eczane-unye', 'https://ordu.eczanesistemi.net/list/718', /maps\.google/g);
  await check('altin', 'https://app.ordukuyumcularsarraflar.org.tr/fiyatlar', /<td/g);
})();
