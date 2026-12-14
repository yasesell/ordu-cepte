import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { Card, Chip, Screen, SectionTitle } from '../components/ui';
import { savePrayerReminder, usePrayerReminder, type PrayerKey } from '../lib/prayer';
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
  const reminder = usePrayerReminder();
  const [times, setTimes] = useState(FALLBACK);

  const ensurePermission = async () => {
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') Alert.alert('Bildirim izni gerekli', 'Hatırlatıcı için telefon ayarlarından Ordu Cepte bildirimlerine izin ver.');
    return status === 'granted';
  };
  const apply = async (next: { enabled: PrayerKey[]; before: number }) => {
    if (next.enabled.length && !(await ensurePermission())) return;
    try {
      await savePrayerReminder(next);
    } catch {
      Alert.alert('Hatırlatıcı kurulamadı', 'İnternet bağlantını kontrol edip tekrar dene.');
    }
  };
  const toggleReminder = (k: PrayerKey) =>
    apply({ ...reminder, enabled: reminder.enabled.includes(k) ? reminder.enabled.filter((x) => x !== k) : [...reminder.enabled, k] });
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
                <Pressable
                  onPress={() => toggleReminder(k as PrayerKey)}
                  hitSlop={10}
                  style={{ marginLeft: 14 }}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: reminder.enabled.includes(k as PrayerKey) }}
                  accessibilityLabel={`${label} hatırlatıcısı`}
                >
                  <MaterialCommunityIcons
                    name={reminder.enabled.includes(k as PrayerKey) ? 'bell-ring' : 'bell-outline'}
                    size={22}
                    color={reminder.enabled.includes(k as PrayerKey) ? colors.accent : colors.textFaint}
                  />
                </Pressable>
              </View>
            );
          })}
        </Card>
        <SectionTitle>Hatırlatıcı</SectionTitle>
        <Text style={{ color: colors.textDim, marginBottom: 10, lineHeight: 20 }}>
          {reminder.enabled.length
            ? 'Zil simgesi açık vakitlerde telefonuna bildirim gelir. İnternet olmasa da çalışır.'
            : 'Bir vaktin yanındaki zil simgesine dokun; o vakitte telefonuna bildirim gelsin.'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[0, 10, 15, 30].map((m) => (
            <Chip key={m} label={m ? `${m} dk önce` : 'Vaktinde'} active={reminder.before === m} onPress={() => apply({ ...reminder, before: m })} />
          ))}
        </View>
        {!live && <Text style={{ color: colors.textFaint, marginTop: 12, textAlign: 'center' }}>Çevrimdışı: yaklaşık vakitler gösteriliyor.</Text>}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 16 },
});
