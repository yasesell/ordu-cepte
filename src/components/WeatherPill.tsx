import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { IconName } from '../data/modules';
import { ORDU_CENTER } from '../data/items';
import { useApp } from '../lib/store';

type Day = { date: string; max: number; min: number; code: number };
type Weather = { temp: number; code: number; days: Day[] };

// Open-Meteo: anahtarsız, ücretsiz hava durumu servisi. Erişilemezse örnek veri gösterilir.
const FALLBACK: Weather = {
  temp: 7,
  code: 3,
  days: [
    { date: 'Bugün', max: 9, min: 4, code: 3 },
    { date: 'Cmt', max: 10, min: 5, code: 61 },
    { date: 'Paz', max: 8, min: 3, code: 61 },
    { date: 'Pzt', max: 6, min: 1, code: 71 },
    { date: 'Sal', max: 9, min: 2, code: 1 },
  ],
};

export function describe(code: number): { text: string; icon: IconName } {
  if (code === 0) return { text: 'Açık', icon: 'weather-sunny' };
  if (code <= 2) return { text: 'Parçalı bulutlu', icon: 'weather-partly-cloudy' };
  if (code === 3) return { text: 'Bulutlu', icon: 'weather-cloudy' };
  if (code <= 48) return { text: 'Sisli', icon: 'weather-fog' };
  if (code <= 67) return { text: 'Yağmurlu', icon: 'weather-rainy' };
  if (code <= 77) return { text: 'Karlı', icon: 'weather-snowy' };
  if (code <= 82) return { text: 'Sağanak', icon: 'weather-pouring' };
  return { text: 'Fırtına', icon: 'weather-lightning-rainy' };
}

const DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export function useWeather() {
  const [w, setW] = useState<Weather>(FALLBACK);
  useEffect(() => {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${ORDU_CENTER.latitude}&longitude=${ORDU_CENTER.longitude}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FIstanbul&forecast_days=5`;
    fetch(url)
      .then((r) => r.json())
      .then((j) => {
        setW({
          temp: Math.round(j.current.temperature_2m),
          code: j.current.weather_code,
          days: (j.daily.time as string[]).map((t, i) => ({
            date: i === 0 ? 'Bugün' : DAYS[new Date(t).getDay()],
            max: Math.round(j.daily.temperature_2m_max[i]),
            min: Math.round(j.daily.temperature_2m_min[i]),
            code: j.daily.weather_code[i],
          })),
        });
      })
      .catch(() => {});
  }, []);
  return w;
}

export default function WeatherPill() {
  const { colors } = useApp();
  const w = useWeather();
  const [open, setOpen] = useState(false);
  const d = describe(w.code);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={[styles.pill, { backgroundColor: colors.surface2 }]}>
        <MaterialCommunityIcons name={d.icon} size={28} color={colors.textDim} />
        <View>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700' }}>{w.temp}°</Text>
          <Text style={{ color: colors.textDim, fontSize: 12 }}>{d.text}</Text>
        </View>
        <Feather name="chevron-down" size={18} color={colors.textDim} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 4 }}>Ordu · 5 günlük tahmin</Text>
          <Text style={{ color: colors.textDim, marginBottom: 12 }}>Şu an {w.temp}°, {d.text.toLocaleLowerCase('tr-TR')}</Text>
          {w.days.map((day) => {
            const dd = describe(day.code);
            return (
              <View key={day.date} style={[styles.dayRow, { borderColor: colors.border }]}>
                <Text style={{ color: colors.text, width: 60, fontWeight: '600' }}>{day.date}</Text>
                <MaterialCommunityIcons name={dd.icon} size={22} color={colors.accent} />
                <Text style={{ color: colors.textDim, flex: 1, marginLeft: 10 }}>{dd.text}</Text>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{day.max}°</Text>
                <Text style={{ color: colors.textFaint, marginLeft: 8 }}>{day.min}°</Text>
              </View>
            );
          })}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 28 },
  sheet: { position: 'absolute', top: 120, left: 20, right: 20, borderRadius: 24, padding: 20, borderWidth: 1 },
  dayRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
