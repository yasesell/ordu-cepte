/**
 * Altın fiyatları: Ordu Kuyumcular ve Sarraflar Derneği'nin yayımladığı tablo.
 * Sayfa bir tablo ve "İşlem Tarihi" satırından oluşur; telefonda 5 dakika saklanır.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const GOLD_SOURCE = { name: 'Ordu Kuyumcular ve Sarraflar Derneği', url: 'https://ordukuyumcularsarraflar.org.tr/' };
const URL_ = 'https://app.ordukuyumcularsarraflar.org.tr/fiyatlar';
const KEY = 'ordu-cepte:gold';
const TTL = 5 * 60 * 1000;

export type GoldRow = { name: string; buy: number; sell: number };
export type GoldPrices = { rows: GoldRow[]; updated: string | null; at: number };

const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const lowerTr = (s: string) => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
const titleTr = (s: string) =>
  lowerTr(s)
    .split(' ')
    .map((w) => (w ? (w[0] === 'i' ? 'İ' : w[0].toUpperCase()) + w.slice(1) : w))
    .join(' ');
/** "6057.32" ya da "6.057,32" → 6057.32 */
const num = (s: string) => {
  const t = s.replace(/[^\d.,]/g, '');
  const n = /,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  return Number(n);
};

export function parseGoldHtml(html: string): Omit<GoldPrices, 'at'> {
  const rows: GoldRow[] = [];
  const tr = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let m: RegExpExecArray | null;
  while ((m = tr.exec(html))) {
    const cells = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => strip(c[1]));
    if (cells.length < 3) continue;
    const buy = num(cells[1]);
    const sell = num(cells[2]);
    if (!cells[0] || !isFinite(buy) || !isFinite(sell) || buy <= 0) continue;
    rows.push({ name: titleTr(cells[0]), buy, sell });
  }
  const d = strip(html).match(/İşlem Tarihi\s*:\s*([\d.\-/]+\s+[\d:]+)/i);
  return { rows, updated: d ? d[1] : null };
}

export async function fetchGold(force = false): Promise<GoldPrices & { stale: boolean }> {
  let cached: GoldPrices | null = null;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) cached = JSON.parse(raw);
  } catch {}
  if (cached && !force && Date.now() - cached.at < TTL) return { ...cached, stale: false };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch(URL_, { signal: ctrl.signal, headers: { Accept: 'text/html' } });
    clearTimeout(timer);
    if (!res.ok) throw new Error(String(res.status));
    const parsed = parseGoldHtml(await res.text());
    if (parsed.rows.length === 0) throw new Error('empty');
    const fresh = { ...parsed, at: Date.now() };
    AsyncStorage.setItem(KEY, JSON.stringify(fresh)).catch(() => {});
    return { ...fresh, stale: false };
  } catch (e) {
    if (cached) return { ...cached, stale: true };
    throw e;
  }
}

export const tl = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
