import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { Card, Screen } from '../components/ui';
import { ORDU_CENTER } from '../data/items';
import { useApp } from '../lib/store';

const NAMES: [string, string][] = [
  ['Fajr', 'İmsak'],
  ['Sunrise', 'Güneş'],
  ['Dhuhr', 'Öğle'],
  ['Asr', 'İkindi'],
  ['Maghrib', 'Akşam'],
  ['Isha', 'Yatsı'],
];

// Aralık ortası için yaklaşık değerler; internet varsa Aladhan (Diyanet yöntemi) ile güncellenir.
const FALLBACK: Record<string, string> = { Fajr: '06:05', Sunrise: '07:38', Dhuhr: '12:21', Asr: '14:38', Maghrib: '16:54', Isha: '18:20' };

export default function Prayer() {
  const { colors } = useApp();
  const [times, setTimes] = useState(FALLBACK);
  const [live, setLive] = useState(false);
  const now = new Date();

  useEffect(() => {
    const d = new Date();
    const date = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    fetch(`https://api.aladhan.com/v1/timings/${date}?latitude=${ORDU_CENTER.latitude}&longitude=${ORDU_CENTER.longitude}&method=13`)
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.timings) {
          setTimes(j.data.timings);
          setLive(true);
        }
      })
      .catch(() => {});
  }, []);

  const mins = now.getHours() * 60 + now.getMinutes();
  const toMin = (t: string) => {
    const [h, m] = t.slice(0, 5).split(':').map(Number);
    return h * 60 + m;
  };
  const nextKey = NAMES.find(([k]) => toMin(times[k]) > mins)?.[0] ?? 'Fajr';
  let left = toMin(times[nextKey]) - mins;
  if (left < 0) left += 1440;

  return (
    <Screen title="Namaz Vakitleri">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card style={{ padding: 22, alignItems: 'center' }}>
          <MaterialCommunityIcons name="mosque" size={40} color="#5BD69B" />
          <Text style={{ color: colors.textDim, marginTop: 10 }}>{NAMES.find(([k]) => k === nextKey)![1]} vaktine</Text>
          <Text style={{ color: colors.text, fontSize: 34, fontWeight: '900', marginTop: 4 }}>
            {Math.floor(left / 60)} sa {left % 60} dk
          </Text>
          <Text style={{ color: colors.textFaint, marginTop: 6 }}>
            Ordu · {now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}
          </Text>
        </Card>
        <Card style={{ marginTop: 16 }}>
          {NAMES.map(([k, label], i) => {
            const active = k === nextKey;
            return (
              <View key={k} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, active && { backgroundColor: colors.accentSoft }]}>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: active ? '800' : '500', flex: 1 }}>{label}</Text>
                <Text style={{ color: active ? colors.accent : colors.text, fontSize: 18, fontWeight: '800' }}>{times[k].slice(0, 5)}</Text>
              </View>
            );
          })}
        </Card>
        {!live && <Text style={{ color: colors.textFaint, marginTop: 12, textAlign: 'center' }}>Çevrimdışı: yaklaşık vakitler gösteriliyor.</Text>}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 16 },
});
