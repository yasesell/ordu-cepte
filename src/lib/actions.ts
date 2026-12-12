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
