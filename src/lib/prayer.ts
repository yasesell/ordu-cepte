/**
 * Namaz vakti hatırlatıcısı: seçilen vakitler için telefonun kendi (yerel) bildirimleri.
 * Sunucu gerekmez. Vakitler Aladhan API'den (Diyanet yöntemi, Ordu merkezi) 7 günlük alınır;
 * uygulama her açıldığında önümüzdeki 7 gün yeniden kurulur.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { ORDU_CENTER } from '../data/items';

export const PRAYERS = [
  ['Fajr', 'İmsak'],
  ['Sunrise', 'Güneş'],
  ['Dhuhr', 'Öğle'],
  ['Asr', 'İkindi'],
  ['Maghrib', 'Akşam'],
  ['Isha', 'Yatsı'],
] as const;
export type PrayerKey = (typeof PRAYERS)[number][0];

export type PrayerReminder = { enabled: PrayerKey[]; before: number };

const KEY = 'ordu-cepte:prayer-reminder';
const CHANNEL = 'namaz';
const TAG = 'namaz-hatirlatici';

let state: PrayerReminder = { enabled: [], before: 0 };
const subs = new Set<(s: PrayerReminder) => void>();

export async function loadPrayerReminder() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = { ...state, ...JSON.parse(raw) };
  } catch {}
  subs.forEach((f) => f(state));
  return state;
}

export function usePrayerReminder() {
  const [s, setS] = useState(state);
  useEffect(() => {
    subs.add(setS);
    void loadPrayerReminder();
    return () => {
      subs.delete(setS);
    };
  }, []);
  return s;
}

/** "dd-mm-yyyy" tarihli günler için vakitler */
async function fetchWeek(): Promise<{ date: string; timings: Record<string, string> }[]> {
  const out: { date: string; timings: Record<string, string> }[] = [];
  const now = new Date();
  const months = new Set([`${now.getFullYear()}/${now.getMonth() + 1}`]);
  const in7 = new Date(now.getTime() + 7 * 86400e3);
  months.add(`${in7.getFullYear()}/${in7.getMonth() + 1}`);
  for (const ym of months) {
    const r = await fetch(
      `https://api.aladhan.com/v1/calendar/${ym}?latitude=${ORDU_CENTER.latitude}&longitude=${ORDU_CENTER.longitude}&method=13`,
    );
    const j = await r.json();
    for (const d of j?.data ?? []) out.push({ date: d.date.gregorian.date, timings: d.timings });
  }
  return out;
}

/** Önceki hatırlatıcıları siler, ayara göre önümüzdeki 7 günü kurar. Kurulan bildirim sayısını döndürür. */
export async function reschedulePrayerReminders(s: PrayerReminder = state): Promise<number> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled.filter((n) => n.content.data?.tag === TAG).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (s.enabled.length === 0) return 0;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Namaz vakitleri',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  }
  const days = await fetchWeek();
  const now = Date.now();
  let count = 0;
  for (const { date, timings } of days) {
    const [dd, mm, yyyy] = date.split('-');
    for (const [key, label] of PRAYERS) {
      if (!s.enabled.includes(key)) continue;
      const hm = (timings[key] ?? '').slice(0, 5);
      if (!/^\d{2}:\d{2}$/.test(hm)) continue;
      // Ordu saati UTC+3
      const at = Date.parse(`${yyyy}-${mm}-${dd}T${hm}:00+03:00`) - s.before * 60000;
      if (at <= now || at > now + 7 * 86400e3) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: s.before ? `${label} vaktine ${s.before} dakika` : `${label} vakti`,
          body: `Ordu · ${label} ${hm}`,
          data: { tag: TAG, link: '/namaz' },
          ...(Platform.OS === 'android' ? {} : { sound: 'default' }),
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: CHANNEL },
      });
      count++;
    }
  }
  return count;
}

export async function savePrayerReminder(s: PrayerReminder) {
  state = s;
  subs.forEach((f) => f(state));
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  return reschedulePrayerReminders(s);
}
