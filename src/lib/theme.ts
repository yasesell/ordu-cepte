/**
 * Ordu Cepte tasarım sistemi.
 * Renkler logodan: gece lacivert (zemin), Karadeniz turkuazı (vurgu),
 * çay bahçeleri ve yayla yeşili (olumlu durumlar), sabah sisi (açık tema zemini).
 */
export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  textDim: string;
  textFaint: string;
  accent: string;
  /** Vurgu rengi zeminli öğelerin üstündeki yazı rengi */
  onAccent: string;
  accentSoft: string;
  sea: string;
  danger: string;
  success: string;
  warning: string;
  overlay: string;
  mapStyle: 'dark' | 'light';
};

export const dark: Palette = {
  bg: '#0B1827', // gece lacivert
  surface: '#112236',
  surface2: '#182D45',
  border: '#213854',
  text: '#EAF0F4',
  textDim: '#98A9BA',
  textFaint: '#63778C',
  accent: '#12B8B0', // Karadeniz turkuazı
  onAccent: '#06212A',
  accentSoft: '#123340',
  sea: '#3E9FA8',
  danger: '#EF6461',
  success: '#45B585',
  warning: '#E9B44C',
  overlay: 'rgba(3,8,14,0.62)',
  mapStyle: 'dark',
};

export const light: Palette = {
  bg: '#EEF3F5', // sabah sisi
  surface: '#FFFFFF',
  surface2: '#E4ECF0',
  border: '#D8E2E8',
  text: '#10243A',
  textDim: '#506274',
  textFaint: '#8899A8',
  accent: '#0C7F7A', // koyu turkuaz
  onAccent: '#FFFFFF',
  accentSoft: '#DCF0EE',
  sea: '#1F7C86',
  danger: '#D2423F',
  success: '#22895E',
  warning: '#B57B0E',
  overlay: 'rgba(8,18,30,0.38)',
  mapStyle: 'light',
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28 };
export const space = (n: number) => n * 4;

/** Yazı tipleri: başlıklarda karakterli Bricolage Grotesque, metinde okunaklı Figtree */
export const fonts = {
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  displayMedium: 'BricolageGrotesque_600SemiBold',
  body: 'Figtree_400Regular',
  bodyMedium: 'Figtree_500Medium',
  bodySemi: 'Figtree_600SemiBold',
  bodyBold: 'Figtree_700Bold',
  bodyHeavy: 'Figtree_800ExtraBold',
};

export const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#10262b' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7f9a99' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0a1a1e' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c3a41' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#071418' }] },
];
