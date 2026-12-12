import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/**
 * kind:
 *  - list     : genel liste + detay ekranı (src/app/modul/[id].tsx)
 *  - order    : sipariş akışı (Sofra, Çiçek)
 *  - custom   : kendi ekranı olan modüller (route alanı ile)
 */
export type ModuleDef = {
  id: string;
  name: string;
  icon: IconName;
  color: string;
  kind: 'list' | 'order' | 'custom';
  route?: string;
  description: string;
  filters?: string[];
  /** Kullanıcının ilan ekleyebildiği modüller */
  postable?: boolean;
  /** Haritada gösterilir mi */
  onMap?: boolean;
  /** Haritadaki filtre grubu */
  mapGroup?: 'yer' | 'firma';
};

export const MODULES: ModuleDef[] = [
  { id: 'eczane', name: 'Eczane', icon: 'pill', color: '#F27A8A', kind: 'list', description: 'Nöbetçi ve açık eczaneler', filters: ['Tümü', 'Nöbetçi', 'Açık'], onMap: true, mapGroup: 'yer' },
  { id: 'otobus', name: 'Otobüs', icon: 'bus', color: '#5AB4F0', kind: 'custom', route: '/otobus', description: 'Hatlar, duraklar ve kalkış saatleri' },
  { id: 'taksi', name: 'Taksi', icon: 'taxi', color: '#F2C94C', kind: 'list', description: 'Taksi durakları, tek dokunuşla ara', onMap: true, mapGroup: 'yer' },
  { id: 'usta', name: 'Usta', icon: 'hammer-wrench', color: '#F2C94C', kind: 'list', description: 'Elektrikçi, tesisatçı, boyacı ve daha fazlası', filters: ['Tümü', 'Elektrik', 'Tesisat', 'Boya', 'Marangoz', 'Klima'] },
  { id: 'firmalar', name: 'Firmalar', icon: 'storefront-outline', color: '#5FD0E8', kind: 'list', description: 'Ordu rehberi: işletmeler ve hizmetler', filters: ['Tümü', 'Kafe', 'Restoran', 'Güzellik', 'Market', 'Hizmet'], onMap: true, mapGroup: 'firma' },
  { id: 'haberler', name: 'Haberler', icon: 'newspaper-variant-outline', color: '#5AB4F0', kind: 'list', description: 'Ordu\'dan son dakika haberler', filters: ['Tümü', 'Gündem', 'Spor', 'Ekonomi', 'Kültür'] },
  { id: 'kampanya', name: 'Kampanya', icon: 'sale', color: '#F27A8A', kind: 'list', description: 'Şehirdeki indirim ve fırsatlar' },
  { id: 'etkinlik', name: 'Etkinlik', icon: 'calendar-month-outline', color: '#E08CE8', kind: 'list', description: 'Konser, tiyatro, festival', filters: ['Tümü', 'Konser', 'Tiyatro', 'Festival', 'Spor'], postable: true },
  { id: 'is', name: 'İş İlanları', icon: 'briefcase-outline', color: '#5FD0E8', kind: 'list', description: 'Ordu\'da iş fırsatları', filters: ['Tümü', 'Tam zamanlı', 'Yarı zamanlı', 'Stajyer'], postable: true },
  { id: 'pazar', name: 'Pazar', icon: 'shopping-outline', color: '#5BD69B', kind: 'list', description: 'İkinci el al-sat', filters: ['Tümü', 'Elektronik', 'Ev', 'Giyim', 'Bebek', 'Spor'], postable: true },
  { id: 'sofra', name: 'Sofra', icon: 'silverware-fork-knife', color: '#F2994A', kind: 'order', description: 'Yemek siparişi' },
  { id: 'topluluk', name: 'Topluluklar', icon: 'account-group-outline', color: '#5BD6C1', kind: 'list', description: 'Kulüpler, gruplar, gönüllüler' },
  { id: 'asistan', name: 'Asistan', icon: 'creation', color: '#9B8CF2', kind: 'custom', route: '/sehre-sor', description: 'Şehre sor: yapay zekâ asistanı' },
  { id: 'cicek', name: 'Çiçek', icon: 'flower-outline', color: '#E08CE8', kind: 'order', description: 'Çiçek siparişi ve gönderim' },
  // +16
  { id: 'kayip', name: 'Kayıp / Buluntu', icon: 'package-variant-closed', color: '#F2994A', kind: 'list', description: 'Kaybettiğini bul, bulduğunu bildir', filters: ['Tümü', 'Kayıp', 'Buluntu'], postable: true },
  { id: 'trafik', name: 'Trafik', icon: 'traffic-cone', color: '#9AA3B8', kind: 'list', description: 'Yol durumu, kaza ve çalışma bildirimleri', filters: ['Tümü', 'Kaza', 'Yol çalışması', 'Yoğunluk'], postable: true, onMap: true, mapGroup: 'yer' },
  { id: 'kan', name: 'Kan Çağrısı', icon: 'water-outline', color: '#E5484D', kind: 'list', description: 'Acil kan ihtiyaçları', filters: ['Tümü', 'A Rh+', 'A Rh-', 'B Rh+', '0 Rh+', '0 Rh-', 'AB Rh+'], postable: true },
  { id: 'gezi', name: 'Gezilecek Yerler', icon: 'map-marker-star-outline', color: '#5BD69B', kind: 'list', description: 'Boztepe\'den yaylalara Ordu', onMap: true, mapGroup: 'yer' },
  { id: 'hastane', name: 'Hastaneler', icon: 'hospital-building', color: '#F27A8A', kind: 'list', description: 'Hastane ve sağlık merkezleri', onMap: true, mapGroup: 'yer' },
  { id: 'acil', name: 'Acil Numaralar', icon: 'phone-alert-outline', color: '#E5484D', kind: 'list', description: 'Tek dokunuşla acil arama' },
  { id: 'duyuru', name: 'Duyurular', icon: 'bullhorn-outline', color: '#5AB4F0', kind: 'list', description: 'Belediye ve kurum duyuruları' },
  { id: 'kesinti', name: 'Kesintiler', icon: 'flash-off', color: '#F2C94C', kind: 'list', description: 'Su ve elektrik kesintileri', filters: ['Tümü', 'Elektrik', 'Su', 'Doğalgaz'] },
  { id: 'vefat', name: 'Vefat İlanları', icon: 'flower-tulip-outline', color: '#9AA3B8', kind: 'list', description: 'Taziye ve cenaze bilgileri' },
  { id: 'namaz', name: 'Namaz Vakitleri', icon: 'mosque', color: '#5BD69B', kind: 'custom', route: '/namaz', description: 'Ordu namaz vakitleri' },
  { id: 'otopark', name: 'Otopark', icon: 'parking', color: '#5AB4F0', kind: 'list', description: 'Otoparklar ve doluluk', onMap: true, mapGroup: 'yer' },
  { id: 'emlak', name: 'Emlak', icon: 'home-city-outline', color: '#5FD0E8', kind: 'list', description: 'Satılık ve kiralık', filters: ['Tümü', 'Satılık', 'Kiralık'], postable: true },
  { id: 'vasita', name: 'Vasıta', icon: 'car-outline', color: '#F2994A', kind: 'list', description: 'Otomobil, motosiklet', postable: true },
  { id: 'veteriner', name: 'Veteriner', icon: 'paw', color: '#5BD6C1', kind: 'list', description: 'Veteriner klinikleri, sahiplendirme', filters: ['Tümü', 'Klinik', 'Sahiplendirme'] },
  { id: 'otel', name: 'Konaklama', icon: 'bed-outline', color: '#9B8CF2', kind: 'list', description: 'Otel ve pansiyonlar', onMap: true, mapGroup: 'firma' },
  { id: 'sinema', name: 'Sinema', icon: 'filmstrip', color: '#E08CE8', kind: 'list', description: 'Vizyondaki filmler ve seanslar' },
];

export const HOME_MODULE_IDS = [
  'eczane', 'otobus', 'taksi', 'usta', 'firmalar',
  'haberler', 'kampanya', 'etkinlik', 'is', 'pazar',
  'sofra', 'topluluk', 'asistan', 'cicek',
];

export const getModule = (id: string) => MODULES.find((m) => m.id === id);

export const moduleHref = (m: ModuleDef) => {
  if (m.kind === 'custom' && m.route) return m.route;
  if (m.kind === 'order') return `/siparis/${m.id}`;
  return `/modul/${m.id}`;
};
