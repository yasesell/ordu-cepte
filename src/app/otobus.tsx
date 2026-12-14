import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { Card, Row, Screen } from '../components/ui';
import { busDayType, hasTimes, nextDepartures } from '../data/items';
import { useApp } from '../lib/store';

// Ordu Büyükşehir Belediyesi'nin resmi bağlantıları (ordu.bel.tr › Ulaşım)
const KENTKART = 'https://m.kentkart.com/cities';
const TRANSIT_MAP = 'https://app.atlas.co/shared/6wnYFUQeyTCAiYwaC1hG?loc=37.8871%2C40.9816%2C14.5951z&public=true';

const DAY_LABEL = { weekday: 'Hafta içi', saturday: 'Cumartesi', sunday: 'Pazar' } as const;

export default function Bus() {
  const { colors, busLines, backend, listingsLoading, refreshListings } = useApp();
  const [now, setNow] = useState(new Date());
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const trMins = () => {
    const d = new Date(now.getTime() + 3 * 3600e3);
    return d.getUTCHours() * 60 + d.getUTCMinutes();
  };
  const minutesTo = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m - trMins();
  };
  const day = busDayType(now);

  return (
    <Screen title="Otobüs">
      <FlatList
        data={busLines}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshControl={backend ? <RefreshControl refreshing={listingsLoading} onRefresh={refreshListings} tintColor={colors.accent} /> : undefined}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Card>
              <Row icon="bus-marker" color="#3D8BD0" title="Otobüs nerede? (Kentkart)" subtitle="Canlı konum ve durağa varış süresi" onPress={() => Linking.openURL(KENTKART)} />
              <Row icon="map-outline" color="#2F9C8F" title="Toplu taşıma haritası" subtitle="Ordu Büyükşehir Belediyesi'nin resmi hat haritası" onPress={() => Linking.openURL(TRANSIT_MAP)} last />
            </Card>
            <Text style={{ color: colors.textDim }}>
              {DAY_LABEL[day]} tarifesi. Saatler ilk duraktan kalkış saatidir; trafiğe göre değişebilir.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const timed = hasTimes(item);
          const deps = nextDepartures(item, now, 6);
          const expanded = open === item.id;
          return (
            <Pressable
              onPress={() => setOpen(expanded ? null : item.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={[styles.code, { backgroundColor: item.color }]}>
                  <Text style={{ color: '#0B1827', fontSize: item.code.length > 3 ? 14 : 17, fontWeight: '900' }}>{item.code}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{item.name}</Text>
                  <Text style={{ color: colors.textDim, marginTop: 2 }}>
                    {!timed
                      ? 'Kalkış saatleri henüz eklenmedi'
                      : deps[0]
                        ? `Sıradaki ${deps[0]} · ${minutesTo(deps[0])} dk`
                        : 'Bugün sefer kalmadı'}
                  </Text>
                </View>
                <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textDim} />
              </View>
              {expanded && (
                <View style={{ marginTop: 14 }}>
                  {timed ? (
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                      {deps.map((d) => (
                        <View key={d} style={[styles.time, { backgroundColor: colors.surface2 }]}>
                          <Text style={{ color: colors.text, fontWeight: '700' }}>{d}</Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={{ color: colors.textDim, marginBottom: 12, lineHeight: 20 }}>
                      Bu hattın tarifesi henüz girilmedi. Otobüsün nerede olduğunu Kentkart'tan görebilirsin.
                    </Text>
                  )}
                  {item.stops.map((s, i) => (
                    <View key={`${s}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ alignItems: 'center', width: 14 }}>
                        <View style={[styles.dot, { borderColor: item.color }]} />
                        {i < item.stops.length - 1 && <View style={[styles.line, { backgroundColor: item.color }]} />}
                      </View>
                      <Text style={{ color: colors.text, paddingBottom: i < item.stops.length - 1 ? 16 : 0 }}>{s}</Text>
                    </View>
                  ))}
                  {!!item.note && <Text style={{ color: colors.textFaint, marginTop: 12, fontSize: 12.5 }}>{item.note}</Text>}
                  {!item.verified && (
                    <Text style={{ color: colors.textFaint, marginTop: 8, fontSize: 12 }}>Bu hattın bilgileri henüz doğrulanmadı.</Text>
                  )}
                </View>
              )}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 20, borderWidth: 1 },
  code: { width: 52, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  time: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3 },
  line: { width: 3, flex: 1, minHeight: 18 },
});
