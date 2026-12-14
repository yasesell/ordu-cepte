/**
 * Nöbetçi eczaneler: Ordu Eczacı Odası'nın yayımladığı nöbet listesinden (ordu.eczanesistemi.net) okunur.
 * Her ilçenin listesi ayrı bir sayfadır; telefonda 30 dakika saklanır, böylece odanın sitesine yük bindirmeyiz.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Item } from '../data/items';

export const DUTY_SOURCE = { name: 'Ordu Eczacı Odası', url: 'https://ordueczaciodasi.org.tr/nobetci-eczaneler/' };

/** İlçe → nöbet sisteminin liste numarası */
export const DUTY_LIST_ID: Record<string, number> = {
  Altınordu: 701, Akkuş: 700, Aybastı: 702, Çamaş: 703, Çatalpınar: 704, Çaybaşı: 705, Fatsa: 706, Gölköy: 707,
  Gülyalı: 708, Gürgentepe: 709, İkizce: 710, Kabadüz: 711, Kabataş: 712, Korgan: 713, Kumru: 714, Mesudiye: 715,
  Perşembe: 716, Ulubey: 717, Ünye: 718,
};

export type DutyPharmacy = {
  name: string;
  /** "Gündüz-gece", "Gece" gibi */
  shift: string;
  address: string;
  /** Tarif: "Özel Umut Hastanesi Karşısı" */
  landmark?: string;
  phone?: string;
  lat?: number;
  lng?: number;
};

const TTL = 30 * 60 * 1000;
const cacheKey = (d: string) => `ordu-cepte:duty:${d}`;

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/\s+/g, ' ')
    .trim();

const lowerTr = (s: string) => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
const upperFirst = (w: string) => (w[0] === 'i' ? 'İ' : w[0] === 'ı' ? 'I' : w[0].toUpperCase()) + w.slice(1);
/** "ŞEYHOĞLU ECZANESİ" → "Şeyhoğlu Eczanesi" */
export const titleTr = (s: string) => lowerTr(s).split(' ').map((w) => (w ? upperFirst(w) : w)).join(' ');

/** Sayfadaki her eczane: harita bağlantısı (başlık) + adres paragrafı + tarif ve telefon paragrafı */
export function parseDutyHtml(html: string): DutyPharmacy[] {
  const out: DutyPharmacy[] = [];
  const re = /<a[^>]*href="([^"]*maps\.google[^"]*)"[^>]*>([\s\S]*?)<\/a>\s*<p[^>]*>([\s\S]*?)<\/p>(?:\s*<p[^>]*>([\s\S]*?)<\/p>)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const [, href, head, addr, extra = ''] = m;
    const title = decode(head);
    const i = title.indexOf(':');
    const shift = i > 0 ? titleTr(title.slice(0, i).trim()) : 'Nöbetçi';
    const name = titleTr((i > 0 ? title.slice(i + 1) : title).trim());
    const ll = decodeURIComponent(href.replace(/&amp;/g, '&')).match(/[?&]q=\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
    const tel = extra.match(/href="tel:([^"]+)"/);
    const landmark = decode(extra.replace(/<a[\s\S]*?<\/a>/g, '')).replace(/^\(\s*|\s*\)\s*-?\s*$/g, '').replace(/\s*\)\s*-\s*$/, '').trim();
    if (!name) continue;
    out.push({
      name,
      shift,
      address: decode(addr),
      landmark: landmark || undefined,
      phone: tel ? tel[1].replace(/\s+/g, '') : undefined,
      lat: ll ? +ll[1] : undefined,
      lng: ll ? +ll[2] : undefined,
    });
  }
  return out;
}

/** İlçenin bugünkü nöbetçi eczaneleri. Ağ yoksa son kayıtlı liste döner (eskiyse `stale: true`). */
export async function fetchDuty(district: string, force = false): Promise<{ list: DutyPharmacy[]; at: number; stale: boolean }> {
  const id = DUTY_LIST_ID[district] ?? DUTY_LIST_ID.Altınordu;
  let cached: { list: DutyPharmacy[]; at: number } | null = null;
  try {
    const raw = await AsyncStorage.getItem(cacheKey(district));
    if (raw) cached = JSON.parse(raw);
  } catch {}
  if (cached && !force && Date.now() - cached.at < TTL) return { ...cached, stale: false };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch(`https://ordu.eczanesistemi.net/list/${id}`, { signal: ctrl.signal, headers: { Accept: 'text/html' } });
    clearTimeout(timer);
    if (!res.ok) throw new Error(String(res.status));
    const list = parseDutyHtml(await res.text());
    if (list.length === 0 && cached) throw new Error('empty');
    const fresh = { list, at: Date.now() };
    AsyncStorage.setItem(cacheKey(district), JSON.stringify(fresh)).catch(() => {});
    return { ...fresh, stale: false };
  } catch (e) {
    if (cached) return { ...cached, stale: true };
    throw e;
  }
}

const slug = (s: string) => lowerTr(s).replace(/[^a-z0-9çğıöşü]+/g, '-').replace(/^-|-$/g, '');

/** Uygulamanın kart, harita ve detay ekranlarında gösterilecek biçim */
export const dutyToItems = (district: string, list: DutyPharmacy[]): Item[] =>
  list.map((p) => ({
    id: `nobet-${slug(district)}-${slug(p.name)}`,
    moduleId: 'eczane',
    title: p.name,
    subtitle: `Nöbetçi · ${p.shift}`,
    category: 'Nöbetçi',
    badge: 'NÖBETÇİ',
    badgeColor: '#E05A6D',
    phone: p.phone,
    address: p.address,
    body: p.landmark ? `Tarif: ${p.landmark}` : undefined,
    lat: p.lat,
    lng: p.lng,
    district,
    source: DUTY_SOURCE.name,
    externalUrl: DUTY_SOURCE.url,
    meta: [
      { label: 'Nöbet', value: p.shift },
      { label: 'İlçe', value: district },
    ],
  }));
