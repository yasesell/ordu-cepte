import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../components/Text';
import { Card, Empty, Screen } from '../components/ui';
import { openUrl } from '../lib/actions';
import { fetchGold, GOLD_SOURCE, tl, type GoldPrices } from '../lib/gold';
import { useApp } from '../lib/store';

const GOLD = '#D4A72C';

/** Ordu Kuyumcular ve Sarraflar Derneği'nin güncel altın fiyatları */
export default function GoldPricesScreen() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<(GoldPrices & { stale: boolean }) | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (force = false) => {
    setLoading(true);
    setError(false);
    try {
      setData(await fetchGold(force));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // ekran açıkken 5 dakikada bir ve uygulamaya dönünce yenile
    const t = setInterval(() => void load(), 5 * 60 * 1000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void load());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [load]);

  const [main, ...rest] = data?.rows ?? [];

  return (
    <Screen title="Altın fiyatları">
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading && !!data} onRefresh={() => load(true)} tintColor={colors.accent} />}
      >
        {!data && loading && <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />}
        {!data && error && <Empty icon="wifi-off" title="Fiyatlar alınamadı" text="İnternet bağlantını kontrol edip aşağı çekerek yenile." />}

        {main && (
          <Card style={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.icon, { backgroundColor: GOLD + '26' }]}>
                <MaterialCommunityIcons name="gold" size={22} color={GOLD} />
              </View>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800', flex: 1 }}>{main.name} (gram)</Text>
            </View>
            <View style={{ flexDirection: 'row', marginTop: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textDim, fontSize: 13 }}>Alış</Text>
                <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800', marginTop: 2 }}>{tl(main.buy)} ₺</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textDim, fontSize: 13 }}>Satış</Text>
                <Text style={{ color: GOLD, fontSize: 26, fontWeight: '800', marginTop: 2 }}>{tl(main.sell)} ₺</Text>
              </View>
            </View>
          </Card>
        )}

        {rest.length > 0 && (
          <Card style={{ paddingVertical: 6 }}>
            <View style={[styles.row, { borderBottomColor: colors.border }]}>
              <Text style={[styles.head, { color: colors.textFaint, flex: 1.4 }]}>Cins</Text>
              <Text style={[styles.head, styles.num, { color: colors.textFaint }]}>Alış</Text>
              <Text style={[styles.head, styles.num, { color: colors.textFaint }]}>Satış</Text>
            </View>
            {rest.map((r, i) => (
              <View key={r.name} style={[styles.row, { borderBottomColor: colors.border, borderBottomWidth: i === rest.length - 1 ? 0 : StyleSheet.hairlineWidth }]}>
                <Text style={{ color: colors.text, fontWeight: '700', flex: 1.4 }}>{r.name}</Text>
                <Text style={[styles.num, { color: colors.text }]}>{tl(r.buy)}</Text>
                <Text style={[styles.num, { color: colors.text, fontWeight: '700' }]}>{tl(r.sell)}</Text>
              </View>
            ))}
          </Card>
        )}

        {data && (
          <Text style={{ color: colors.textFaint, fontSize: 12.5, textAlign: 'center', lineHeight: 18 }}>
            {data.stale ? 'Bağlantı yok, son alınan fiyatlar gösteriliyor.\n' : ''}
            {data.updated ? `Son işlem: ${data.updated}. ` : ''}Fiyatlar Türk lirası ve bilgi amaçlıdır.
            {'\n'}Kaynak:{' '}
            <Text onPress={() => openUrl(GOLD_SOURCE.url)} style={{ color: colors.accent, fontSize: 12.5 }}>
              {GOLD_SOURCE.name}
            </Text>
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth },
  head: { fontSize: 12.5, fontWeight: '700' },
  num: { flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
