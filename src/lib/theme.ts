/**
 * Ordu Cepte tasarım sistemi.
 * Renkler Ordu'dan: Karadeniz'in derin yeşil-mavisi (zemin), fındığın altın kahvesi (vurgu),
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
  bg: '#0A1A1E', // gece Karadeniz
  surface: '#112429',
  surface2: '#18323A',
  border: '#1F3B43',
  text: '#ECF2EF',
  textDim: '#94ABA9',
  textFaint: '#5F7A7A',
  accent: '#DDA65E', // fındık
  onAccent: '#2A1A08',
  accentSoft: '#2C2A1F',
  sea: '#3E9FA8',
  danger: '#EF6461',
  success: '#45B585',
  warning: '#E9B44C',
  overlay: 'rgba(3,10,12,0.62)',
  mapStyle: 'dark',
};

export const light: Palette = {
  bg: '#F1F4F2', // sabah sisi
  surface: '#FFFFFF',
  surface2: '#E7EDEA',
  border: '#DCE4E0',
  text: '#0D2227',
  textDim: '#53686A',
  textFaint: '#8A9C9C',
  accent: '#A8692A', // kavrulmuş fındık
  onAccent: '#FFFFFF',
  accentSoft: '#F4E7D6',
  sea: '#1F7C86',
  danger: '#D2423F',
  success: '#22895E',
  warning: '#B57B0E',
  overlay: 'rgba(8,22,26,0.38)',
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
