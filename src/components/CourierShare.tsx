import * as Location from 'expo-location';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import * as api from '../lib/api';
import { useApp } from '../lib/store';
import { errorText } from '../lib/supabase';
import { Text } from './Text';

/**
 * Yoldaki sipariş için kurye (bu telefon) konumunu müşteriyle paylaşır.
 * Yalnızca bu ekran açıkken çalışır; arka planda konum toplanmaz. Teslim edilince konum sunucudan silinir.
 */
export default function CourierShare({ orderId }: { orderId: string }) {
  const { colors } = useApp();
  const [on, setOn] = useState(false);
  const [last, setLast] = useState<number | null>(null);
  const sub = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => () => sub.current?.remove(), []);

  const toggle = async (v: boolean) => {
    if (!v) {
      sub.current?.remove();
      sub.current = null;
      setOn(false);
      return;
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Konum izni gerekli', 'Kurye konumunu paylaşmak için konum iznini aç.');
      return;
    }
    setOn(true);
    sub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, timeInterval: 20000, distanceInterval: 30 },
      async (pos) => {
        try {
          await api.shareCourierLocation(orderId, pos.coords.latitude, pos.coords.longitude);
          setLast(Date.now());
        } catch (e) {
          sub.current?.remove();
          sub.current = null;
          setOn(false);
          Alert.alert('Konum paylaşılamadı', errorText(e));
        }
      },
    );
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: colors.surface2 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '700' }}>Kurye konumunu paylaş</Text>
        <Text style={{ color: colors.textDim, fontSize: 12.5, marginTop: 2 }}>
          {on ? (last ? `Paylaşılıyor · son gönderim ${new Date(last).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : 'Konum alınıyor…') : 'Müşteri siparişini haritada takip eder. Bu ekran açıkken çalışır.'}
        </Text>
      </View>
      <Switch value={on} onValueChange={toggle} accessibilityLabel="Kurye konumunu paylaş" />
    </View>
  );
}
