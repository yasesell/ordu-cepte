import { Alert, Linking, Platform, Share } from 'react-native';

export const callPhone = (phone: string) =>
  Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Arama yapılamadı', phone));

export const openDirections = (lat: number, lng: number, label: string) => {
  const q = encodeURIComponent(label);
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${lat},${lng}&q=${q}`
      : `geo:${lat},${lng}?q=${lat},${lng}(${q})`;
  Linking.openURL(url).catch(() =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`),
  );
};

export const shareText = (message: string) => Share.share({ message }).catch(() => {});

export const openUrl = (url: string) => Linking.openURL(url).catch(() => {});

/** Etkinliği telefonun takvimine eklemek için Google Takvim'in "etkinlik oluştur" ekranını açar (izin gerekmez) */
export function addToCalendar(ev: { title: string; startsAt: number; endsAt?: number; location?: string; details?: string }) {
  const fmt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const end = ev.endsAt ?? ev.startsAt + 2 * 3600e3;
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${fmt(ev.startsAt)}/${fmt(end)}`,
    ctz: 'Europe/Istanbul',
    ...(ev.location ? { location: ev.location } : {}),
    ...(ev.details ? { details: ev.details } : {}),
  });
  return Linking.openURL(`https://calendar.google.com/calendar/render?${q.toString()}`);
}
