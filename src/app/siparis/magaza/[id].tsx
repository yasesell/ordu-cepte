import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import Reviews from '../../../components/Reviews';
import { Text } from '../../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Empty, Screen } from '../../../components/ui';
import { tl, useApp } from '../../../lib/store';

export default function ShopMenu() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, cart, cartShop, addToCart, decFromCart, shops } = useApp();
  const insets = useSafeAreaInsets();
  const shop = shops.find((s) => s.id === id);
  if (!shop) return <Screen title="Bulunamadı"><Empty icon="store-off-outline" title="İşletme bulunamadı" /></Screen>;

  const sections = [...new Set(shop.menu.map((x) => x.section))].map((title) => ({
    title,
    data: shop.menu.filter((x) => x.section === title),
  }));
  const mine = cartShop?.id === shop.id ? cart : [];
  const qty = (itemId: string) => mine.find((l) => l.item.id === itemId)?.qty ?? 0;
  const total = mine.reduce((t, l) => t + l.qty * l.item.price, 0);
  const count = mine.reduce((t, l) => t + l.qty, 0);

  return (
    <Screen title={shop.name}>
      <SectionList
        sections={sections}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 120 }}
        stickySectionHeadersEnabled={false}
        ListFooterComponent={<Reviews target={{ shopId: shop.id }} ownerId={(shop as { ownerId?: string }).ownerId} />}
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', gap: 16, marginBottom: 4 }}>
            <Text style={{ color: '#F2C94C', fontWeight: '700' }}>{shop.ratingCount ? `★ ${shop.rating.toFixed(1)} (${shop.ratingCount})` : 'Yeni'}</Text>
            <Text style={{ color: colors.textDim }}>{shop.eta}</Text>
            <Text style={{ color: colors.textDim }}>Min. sepet {tl(shop.minOrder)}</Text>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 20, marginBottom: 10 }}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const n = qty(item.id);
          return (
            <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{item.name}</Text>
                {item.desc && <Text style={{ color: colors.textDim, marginTop: 2 }}>{item.desc}</Text>}
                <Text style={{ color: colors.accent, fontWeight: '800', marginTop: 6 }}>{item.price ? tl(item.price) : 'Ücretsiz'}</Text>
              </View>
              {n > 0 ? (
                <View style={[styles.stepper, { backgroundColor: colors.surface2 }]}>
                  <Pressable hitSlop={8} onPress={() => decFromCart(item.id)}>
                    <Feather name="minus" size={18} color={colors.text} />
                  </Pressable>
                  <Text style={{ color: colors.text, fontWeight: '800', minWidth: 18, textAlign: 'center' }}>{n}</Text>
                  <Pressable hitSlop={8} onPress={() => addToCart(shop, item)}>
                    <Feather name="plus" size={18} color={colors.text} />
                  </Pressable>
                </View>
              ) : (
                <Pressable onPress={() => addToCart(shop, item)} style={[styles.add, { backgroundColor: colors.accent }]}>
                  <Feather name="plus" size={20} color={colors.onAccent} />
                </Pressable>
              )}
            </View>
          );
        }}
      />
      {count > 0 && (
        <Pressable
          onPress={() => router.push('/sepet')}
          style={[styles.cartBar, { backgroundColor: colors.accent, bottom: insets.bottom + 16 }]}
        >
          <View style={[styles.cartCount, { backgroundColor: colors.onAccent }]}>
            <Text style={{ color: colors.accent, fontWeight: '800' }}>{count}</Text>
          </View>
          <Text style={{ color: colors.onAccent, fontWeight: '800', fontSize: 16, flex: 1 }}>Sepete git</Text>
          <Text style={{ color: colors.onAccent, fontWeight: '800', fontSize: 16 }}>{tl(total)}</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 18, borderWidth: 1, marginBottom: 10 },
  add: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 20 },
  cartBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 22 },
  cartCount: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
