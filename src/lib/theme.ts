export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  textDim: string;
  textFaint: string;
  accent: string;
  accentSoft: string;
  danger: string;
  success: string;
  warning: string;
  overlay: string;
  mapStyle: 'dark' | 'light';
};

export const dark: Palette = {
  bg: '#0E1525',
  surface: '#141C2E',
  surface2: '#1C2539',
  border: '#26304A',
  text: '#F2F4F8',
  textDim: '#9AA3B8',
  textFaint: '#626C84',
  accent: '#6FD3C1',
  accentSoft: '#2A3655',
  danger: '#E5484D',
  success: '#1E8E5E',
  warning: '#F5A524',
  overlay: 'rgba(5,8,15,0.6)',
  mapStyle: 'dark',
};

export const light: Palette = {
  bg: '#F4F6FA',
  surface: '#FFFFFF',
  surface2: '#EEF1F6',
  border: '#DFE4EE',
  text: '#121826',
  textDim: '#5B6478',
  textFaint: '#9099AD',
  accent: '#178C7A',
  accentSoft: '#DCE4F5',
  danger: '#D93036',
  success: '#1E8E5E',
  warning: '#C97E00',
  overlay: 'rgba(10,14,25,0.35)',
  mapStyle: 'light',
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 28 };
export const space = (n: number) => n * 4;

export const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#131a2b' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#7d869c' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0e1525' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#232c42' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0a1020' }] },
];
