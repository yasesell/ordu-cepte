import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { Text } from '../../components/Text';
import { Badge, Button, Card, Chip, Empty, Screen } from '../../components/ui';
import { tl, useApp, type Order } from '../../lib/store';

/** Çevrimdışı modda durum, sipariş saatine göre tahmin edilir; backend'de işletme günceller (canlı). */
const statusOf = (o: Order, backend: boolean) => {
  if (backend) return o.status;
  const min = (Date.now() - o.createdAt) / 60000;
  return min < 15 ? 'Hazırlanıyor' : min < 40 ? 'Yolda' : 'Teslim edildi';
};

export default function MyOrders() {
  const { tip } = useLocalSearchParams<{ tip: 'sofra' | 'cicek' }>();
  const { colors, orders, backend, signedIn, refreshOrders } = useApp();
  const [refreshing, setRefreshing] = React.useState(false);
  const list = orders.filter((o) => o.type === tip);

  const statusColor = (s: string) => (s === 'Teslim edildi' ? colors.success : s === 'İptal' ? colors.danger : colors.warning);

  return (
    <Screen title={tip === 'cicek' ? 'Çiçek siparişlerim' : 'Yemek siparişlerim'}>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
        <Chip label="Yemek" active={tip === 'sofra'} onPress={() => router.setParams({ tip: 'sofra' })} />
        <Chip label="Çiçek" active={tip === 'cicek'} onPress={() => router.setParams({ tip: 'cicek' })} />
      </View>
      <FlatList
        data={list}
        keyExtractor={(o) => o.id}
        refreshControl={
          backend ? (
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.accent}
              onRefresh={async () => {
                setRefreshing(true);
                await refreshOrders();
                setRefreshing(false);
              }}
            />
          ) : undefined
        }
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40, gap: 12 }}
        ListEmptyComponent={
          signedIn ? (
            <View>
              <Empty icon={tip === 'cicek' ? 'flower-outline' : 'silverware-fork-knife'} title="Henüz siparişin yok" />
              <Button label={tip === 'cicek' ? 'Çiçek sipariş et' : 'Yemek sipariş et'} icon="arrow-right" onPress={() => router.push(`/siparis/${tip}` as never)} />
            </View>
          ) : (
            <View>
              <Empty icon="account-lock-outline" title="Giriş yapmadın" text="Siparişlerini görmek için giriş yap." />
              <Button label="Giriş yap" icon="log-in" onPress={() => router.push('/giris')} />
            </View>
          )
        }
        renderItem={({ item }) => {
          const s = statusOf(item, backend);
          return (
            <Card style={{ padding: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, flex: 1 }}>{item.shopName}</Text>
                <Badge label={s} color={statusColor(s)} />
              </View>
              <Text style={{ color: colors.textDim, marginTop: 6 }}>{item.items.map((l) => `${l.qty}× ${l.name}`).join(', ')}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                <Text style={{ color: colors.textFaint }}>
                  #{item.code} · {new Date(item.createdAt).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </Text>
                <Text style={{ color: colors.accent, fontWeight: '800' }}>{tl(item.total)}</Text>
              </View>
              {backend && (s === 'Hazırlanıyor' || s === 'Yolda') && (
                <Button
                  style={{ marginTop: 12 }}
                  variant="ghost"
                  icon="map-pin"
                  label={s === 'Yolda' ? 'Kuryeyi haritada gör' : 'Siparişi takip et'}
                  onPress={() => router.push(`/siparis-takip/${item.id}` as never)}
                />
              )}
            </Card>
          );
        }}
      />
    </Screen>
  );
}
