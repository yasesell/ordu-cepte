import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { Screen } from '../components/ui';
import { BUS_LINES, nextDepartures } from '../data/items';
import { useApp } from '../lib/store';

export default function Bus() {
  const { colors } = useApp();
  const [now, setNow] = useState(new Date());
  const [open, setOpen] = useState<string | null>(BUS_LINES[0].id);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const minutesTo = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    let diff = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
    if (diff < 0) diff += 24 * 60;
    return diff;
  };

  return (
    <Screen title="Otobüs">
      <FlatList
        data={BUS_LINES}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={<Text style={{ color: colors.textDim }}>Kalkışlar ilk duraktan, tahminidir.</Text>}
        renderItem={({ item }) => {
          const deps = nextDepartures(item, now);
          const expanded = open === item.id;
          return (
            <Pressable onPress={() => setOpen(expanded ? null : item.id)} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={[styles.code, { backgroundColor: item.color }]}>
                  <Text style={{ color: '#0E1525', fontSize: 18, fontWeight: '900' }}>{item.code}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{item.name}</Text>
                  <Text style={{ color: colors.textDim, marginTop: 2 }}>
                    {deps[0] ? `Sıradaki ${deps[0]} · ${minutesTo(deps[0])} dk` : 'Bugün sefer kalmadı'}
                  </Text>
                </View>
                <Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textDim} />
              </View>
              {expanded && (
                <View style={{ marginTop: 14 }}>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                    {deps.map((d) => (
                      <View key={d} style={[styles.time, { backgroundColor: colors.surface2 }]}>
                        <Text style={{ color: colors.text, fontWeight: '700' }}>{d}</Text>
                      </View>
                    ))}
                  </View>
                  {item.stops.map((s, i) => (
                    <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ alignItems: 'center', width: 14 }}>
                        <View style={[styles.dot, { borderColor: item.color }]} />
                        {i < item.stops.length - 1 && <View style={[styles.line, { backgroundColor: item.color }]} />}
                      </View>
                      <Text style={{ color: colors.text, paddingBottom: i < item.stops.length - 1 ? 16 : 0 }}>{s}</Text>
                    </View>
                  ))}
                  <Text style={{ color: colors.textFaint, marginTop: 12, fontSize: 12.5 }}>
                    {item.firstHour}:00 – {item.lastHour % 24}:00 arası, {item.every} dakikada bir
                  </Text>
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
  code: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  time: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3 },
  line: { width: 3, flex: 1, minHeight: 18 },
});
