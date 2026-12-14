/**
 * Cihaz bazlı konum ve bildirim tercihleri.
 * Giriş yapmamış kullanıcılar da kullanabilsin diye telefonda saklanır ve
 * bildirim kaydıyla (push_tokens) birlikte sunucuya gönderilir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

export const DISTRICTS = [
  'Altınordu', 'Akkuş', 'Aybastı', 'Çamaş', 'Çatalpınar', 'Çaybaşı', 'Fatsa', 'Gölköy', 'Gülyalı', 'Gürgentepe',
  'İkizce', 'Kabadüz', 'Kabataş', 'Korgan', 'Kumru', 'Mesudiye', 'Perşembe', 'Ulubey', 'Ünye',
] as const;

export const CATEGORIES = [
  { key: 'kesinti', label: 'Kesintiler', hint: 'Seçtiğin ilçe ve mahalledeki elektrik, su ve doğalgaz kesintileri', icon: 'flash-off' },
  { key: 'duyuru', label: 'Duyurular', hint: 'Belediye ve kurum duyuruları, son dakika', icon: 'bullhorn-outline' },
  { key: 'haber', label: 'Haberler', hint: 'Önemli yerel haberler', icon: 'newspaper-variant-outline' },
  { key: 'etkinlik', label: 'Etkinlikler', hint: 'Konser, festival ve şehir etkinlikleri', icon: 'calendar-month-outline' },
  { key: 'hava', label: 'Hava uyarıları', hint: 'Fırtına, yoğun yağış ve sel uyarıları', icon: 'weather-lightning-rainy' },
  { key: 'siparis', label: 'Siparişlerim', hint: 'Siparişin yola çıktığında ve teslim edildiğinde', icon: 'silverware-fork-knife' },
  { key: 'mesaj', label: 'Mesajlar', hint: 'İlanların için gelen mesajlar', icon: 'chat-outline' },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]['key'];

export type PlacePrefs = {
  district: string | null;
  neighborhood: string | null;
  /** Kapatılmayan her kategori açıktır */
  off: CategoryKey[];
};

const KEY = 'ordu-cepte:place-prefs';
const DEFAULT: PlacePrefs = { district: null, neighborhood: null, off: [] };

let state: PlacePrefs = DEFAULT;
let loaded = false;
const subs = new Set<(p: PlacePrefs) => void>();

export async function loadPrefs(): Promise<PlacePrefs> {
  if (loaded) return state;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = { ...DEFAULT, ...JSON.parse(raw) };
  } catch {}
  loaded = true;
  subs.forEach((f) => f(state));
  return state;
}

export async function savePrefs(p: Partial<PlacePrefs>) {
  state = { ...state, ...p };
  subs.forEach((f) => f(state));
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

/** Sunucuya gidecek biçim: {"kesinti":true,"haber":false,…} */
export const prefsJson = (p: PlacePrefs) => Object.fromEntries(CATEGORIES.map((c) => [c.key, !p.off.includes(c.key)]));

export function usePrefs() {
  const [p, setP] = useState(state);
  useEffect(() => {
    subs.add(setP);
    void loadPrefs().then(setP);
    return () => {
      subs.delete(setP);
    };
  }, []);
  return p;
}
