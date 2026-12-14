import React from 'react';
import { Alert, FlatList, RefreshControl, View } from 'react-native';
import CourierShare from '../components/CourierShare';
import { Text } from '../components/Text';
import { Badge, Button, Card, Empty, Screen } from '../components/ui';
import { tl, useApp, useShopOrders, type OrderStatus } from '../lib/store';
import { errorText } from '../lib/supabase';

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { Hazırlanıyor: 'Yolda', Yolda: 'Teslim edildi' };

/**
 * İşletme paneli: Supabase'de shops.owner_id alanı bu kullanıcıya atanmış
 * işletmelere gelen siparişler canlı olarak listelenir.
 */
export default function BusinessPanel() {
  const { colors, myShops, setOrderStatus } = useApp();
  const { orders, reload } = useShopOrders();
  const [refreshing, setRefreshing] = React.useState(false);

  const change = async (id: string, status: OrderStatus) => {
    try {
      await setOrderStatus(id, status);
      await reload();
    } catch (e) {
      Alert.alert('Güncellenemedi', errorText(e));
    }
  };

  if (myShops.length === 0) {
    return (
      <Screen title="İşletme paneli">
        <Empty icon="store-off-outline" title="Bağlı işletmen yok" text="İşletmeni Ordu Cepte siparişlerine eklemek için onurbalci52@gmail.com adresine yaz." />
      </Screen>
    );
  }

  const active = orders.filter((o) => o.status !== 'Teslim edildi' && o.status !== 'İptal');
  const done = orders.filter((o) => !active.includes(o));

  return (
    <Screen title="İşletme paneli">
      <FlatList
        data={[...active, ...done]}
        keyExtractor={(o) => o.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accent}
            onRefresh={async () => {
              setRefreshing(true);
              await reload();
              setRefreshing(false);
            }}
          />
        }
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          <Text style={{ color: colors.textDim, marginBottom: 4 }}>
            {myShops.map((s) => s.name).join(', ')} · {active.length} aktif sipariş
          </Text>
        }
        ListEmptyComponent={<Empty icon="receipt" title="Henüz sipariş yok" text="Yeni siparişler burada anında görünür." />}
        renderItem={({ item }) => {
          const next = NEXT[item.status];
          return (
            <Card style={{ padding: 16, opacity: next ? 1 : 0.6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>#{item.code}</Text>
                <Badge label={item.status} color={item.status === 'Teslim edildi' ? colors.success : item.status === 'İptal' ? colors.danger : colors.warning} />
              </View>
              <Text style={{ color: colors.textDim, marginTop: 4 }}>
                {item.shopName} · {new Date(item.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              </Text>
              {item.items.map((l, i) => (
                <Text key={i} style={{ color: colors.text, marginTop: 6 }}>
                  {l.qty}× {l.name}
                </Text>
              ))}
              <Text style={{ color: colors.text, marginTop: 10 }}>📍 {item.address}</Text>
              {item.note && <Text style={{ color: colors.textDim, marginTop: 4 }}>📝 {item.note}</Text>}
              <Text style={{ color: colors.accent, fontWeight: '800', marginTop: 8 }}>{tl(item.total)} · kapıda ödeme</Text>
              {item.status === 'Yolda' && <CourierShare orderId={item.id} />}
              {next && (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <Button style={{ flex: 1 }} label={next === 'Yolda' ? 'Yola çıktı' : 'Teslim edildi'} icon="check" onPress={() => change(item.id, next)} />
                  {item.status === 'Hazırlanıyor' && (
                    <Button
                      style={{ flex: 1 }}
                      variant="ghost"
                      label="İptal"
                      icon="x"
                      onPress={() =>
                        Alert.alert('Siparişi iptal et', 'Müşteri siparişin iptal edildiğini görecek.', [
                          { text: 'Vazgeç' },
                          { text: 'İptal et', style: 'destructive', onPress: () => change(item.id, 'İptal') },
                        ])
                      }
                    />
                  )}
                </View>
              )}
            </Card>
          );
        }}
      />
    </Screen>
  );
}
