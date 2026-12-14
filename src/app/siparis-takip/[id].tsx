import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../components/Text';
import { Card, Empty, Screen } from '../../components/ui';
import { ORDU_CENTER } from '../../data/items';
import * as api from '../../lib/api';
import { fromDbOrder, tl, useApp, type Order } from '../../lib/store';
import { darkMapStyle } from '../../lib/theme';

const STEPS = [
  { key: 'Hazırlanıyor', label: 'Hazırlanıyor', icon: 'chef-hat' },
  { key: 'Yolda', label: 'Yolda', icon: 'moped' },
  { key: 'Teslim edildi', label: 'Teslim edildi', icon: 'check-circle-outline' },
] as const;

const agoMin = (ms: number) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  return m < 1 ? 'az önce' : `${m} dk önce`;
};

/** Sipariş takibi: durum adımları ve yoldaysa kuryenin haritadaki son konumu (15 sn'de bir yenilenir) */
export default function OrderTracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark, orders, backend } = useApp();
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<Order | undefined>(orders.find((o) => o.id === id));

  const load = useCallback(async () => {
    try {
      const o = await api.fetchOrder(id);
      if (o) setOrder(fromDbOrder(o));
    } catch {}
  }, [id]);

  useEffect(() => {
    if (!backend) return;
    void load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [backend, load]);

  if (!order) return <Screen title="Sipariş"><Empty icon="receipt" title="Sipariş bulunamadı" /></Screen>;

  const cancelled = order.status === 'İptal';
  const stepIndex = STEPS.findIndex((s) => s.key === order.status);
  const c = order.courier;

  return (
    <Screen title={`Sipariş #${order.code}`}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40, gap: 14 }}>
        <Card style={{ padding: 16 }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{order.shopName}</Text>
          <Text style={{ color: colors.textDim, marginTop: 4 }}>{order.items.map((l) => `${l.qty}× ${l.name}`).join(', ')}</Text>
          <Text style={{ color: colors.accent, fontWeight: '800', marginTop: 8 }}>{tl(order.total)} · kapıda ödeme</Text>
        </Card>

        {cancelled ? (
          <Card style={{ padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <MaterialCommunityIcons name="close-circle-outline" size={26} color={colors.danger} />
            <Text style={{ color: colors.text, flex: 1 }}>Bu sipariş işletme tarafından iptal edildi.</Text>
          </Card>
        ) : (
          <Card style={{ padding: 16, gap: 14 }}>
            {STEPS.map((s, i) => {
              const done = i <= stepIndex;
              return (
                <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[styles.step, { backgroundColor: done ? colors.accent : colors.surface2 }]}>
                    <MaterialCommunityIcons name={s.icon} size={20} color={done ? colors.onAccent : colors.textFaint} />
                  </View>
                  <Text style={{ color: done ? colors.text : colors.textFaint, fontWeight: i === stepIndex ? '800' : '500', fontSize: 15.5, flex: 1 }}>
                    {s.label}
                  </Text>
                  {i === stepIndex && order.statusAt && <Text style={{ color: colors.textFaint, fontSize: 12.5 }}>{agoMin(order.statusAt)}</Text>}
                </View>
              );
            })}
          </Card>
        )}

        {order.status === 'Yolda' && (
          <View>
            <View style={[styles.map, { borderColor: colors.border }]}>
              <MapView
                style={StyleSheet.absoluteFill}
                customMapStyle={isDark ? darkMapStyle : []}
                userInterfaceStyle={isDark ? 'dark' : 'light'}
                region={{
                  latitude: c?.lat ?? ORDU_CENTER.latitude,
                  longitude: c?.lng ?? ORDU_CENTER.longitude,
                  latitudeDelta: c ? 0.012 : 0.05,
                  longitudeDelta: c ? 0.012 : 0.05,
                }}
              >
                {c && <Marker coordinate={{ latitude: c.lat, longitude: c.lng }} title="Kurye" pinColor={colors.accent} />}
              </MapView>
            </View>
            <Text style={{ color: colors.textDim, marginTop: 8, fontSize: 13.5 }}>
              {c ? `Kuryenin son konumu · ${agoMin(c.at)}` : 'İşletme henüz kurye konumunu paylaşmadı. Sipariş yolda.'}
            </Text>
          </View>
        )}

        <Text style={{ color: colors.textFaint, fontSize: 12.5 }}>Teslim adresi: {order.address}</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  map: { height: 260, borderRadius: 20, overflow: 'hidden', borderWidth: 1 },
});
