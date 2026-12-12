import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Badge, Empty, Screen } from '../../components/ui';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';

export default function AdminShops() {
  return (
    <AdminGuard title="İşletmeler">
      <Shops />
    </AdminGuard>
  );
}

function Shops() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  const [shops, setShops] = useState<api.AdminShop[]>([]);
  const [owners, setOwners] = useState<Record<string, { email: string; status: string }>>({});
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, o] = await Promise.all([api.adminFetchShops(), api.adminShopOwners()]);
      setShops(s);
      setOwners(Object.fromEntries(o.map((x) => [x.shop_id, x])));
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => void load(), [load]));

  return (
    <Screen title="İşletmeler">
      <FlatList
        data={shops}
        keyExtractor={(s) => s.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100, gap: 10 }}
        ListEmptyComponent={loading ? undefined : <Empty icon="storefront-outline" title="İşletme yok" />}
        renderItem={({ item }) => {
          const o = owners[item.id];
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/yonetim/isletme', params: { id: item.id } } as never)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: item.is_open ? 1 : 0.55 }}
            >
              <MaterialCommunityIcons name={item.type === 'cicek' ? 'flower-outline' : 'silverware-fork-knife'} size={24} color={item.type === 'cicek' ? '#E08CE8' : '#F2994A'} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{item.name}</Text>
                <Text style={{ color: colors.textDim, fontSize: 13, marginTop: 2 }}>
                  {item.menu.length} ürün · {o ? `${o.email}${o.status === 'bekliyor' ? ' (ilk girişi bekleniyor)' : ''}` : 'Sahibi yok'}
                </Text>
              </View>
              {!item.is_open && <Badge label="Kapalı" color={colors.danger} />}
              <Feather name="chevron-right" size={20} color={colors.textDim} />
            </Pressable>
          );
        }}
      />
      <Pressable
        onPress={() => router.push('/yonetim/isletme')}
        style={{ position: 'absolute', right: 20, bottom: insets.bottom + 24, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 15, borderRadius: 30, backgroundColor: colors.accent, elevation: 6 }}
      >
        <Feather name="plus" size={22} color={colors.onAccent} />
        <Text style={{ color: colors.onAccent, fontWeight: '800', fontSize: 15 }}>İşletme ekle</Text>
      </Pressable>
    </Screen>
  );
}
