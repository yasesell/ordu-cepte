import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { IconButton, Screen } from '../../components/ui';
import { getModule } from '../../data/modules';
import { useApp } from '../../lib/store';

export default function ShopList() {
  const { tip } = useLocalSearchParams<{ tip: 'sofra' | 'cicek' }>();
  const { colors, cart, shops: allShops } = useApp();
  const m = getModule(tip)!;
  const shops = allShops.filter((s) => s.type === tip);
  const count = cart.reduce((t, l) => t + l.qty, 0);

  return (
    <Screen
      title={m.name}
      right={<IconButton icon="shopping-bag" badge={count || undefined} onPress={() => router.push('/sepet')} />}
    >
      <FlatList
        data={shops}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          <View style={[styles.banner, { backgroundColor: m.color + '22', borderColor: m.color + '55' }]}>
            <MaterialCommunityIcons name={m.icon} size={30} color={m.color} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>
                {tip === 'sofra' ? 'İlk siparişe 100 ₺ indirim' : 'Aynı gün teslimat'}
              </Text>
              <Text style={{ color: colors.textDim, marginTop: 2 }}>
                {tip === 'sofra' ? 'Kod: ILKSOFRA' : 'Ordu merkez ve ilçelere'}
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/siparis/magaza/${item.id}` as never)}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.logo, { backgroundColor: m.color + '22' }]}>
              <Text style={{ color: m.color, fontSize: 24, fontWeight: '800' }}>{item.name[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{item.name}</Text>
              <Text style={{ color: colors.textDim, marginTop: 2 }}>{item.cuisine}</Text>
              <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
                <Text style={{ color: '#F2C94C', fontWeight: '700' }}>{item.ratingCount ? `★ ${item.rating.toFixed(1)}` : 'Yeni'}</Text>
                <Text style={{ color: colors.textDim }}>{item.eta}</Text>
                <Text style={{ color: colors.textDim }}>Min. {item.minOrder} ₺</Text>
              </View>
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 4 },
  card: { flexDirection: 'row', gap: 14, padding: 14, borderRadius: 22, borderWidth: 1 },
  logo: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
