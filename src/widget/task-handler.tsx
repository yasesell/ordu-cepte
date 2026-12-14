import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { ORDU_CENTER } from '../data/items';
import { dutyDate } from '../lib/api';
import { fetchDuty } from '../lib/duty';
import { loadPrefs } from '../lib/prefs';
import { supabase } from '../lib/supabase';
import { OrduWidget, type WidgetData } from './OrduWidget';

const PRAYERS: [string, string][] = [
  ['Fajr', 'İmsak'],
  ['Sunrise', 'Güneş'],
  ['Dhuhr', 'Öğle'],
  ['Asr', 'İkindi'],
  ['Maghrib', 'Akşam'],
  ['Isha', 'Yatsı'],
];

const skyText = (code: number) =>
  code === 0 ? 'Açık' : code <= 2 ? 'Parçalı' : code === 3 ? 'Bulutlu' : code <= 48 ? 'Sisli' : code <= 67 ? 'Yağmurlu' : code <= 77 ? 'Karlı' : code <= 82 ? 'Sağanak' : 'Fırtına';

/** Türkiye saatiyle şimdiki dakika */
const trMinutes = () => {
  const d = new Date(Date.now() + 3 * 3600e3);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
};

async function load(): Promise<WidgetData> {
  const out: WidgetData = {
    temp: null,
    sky: null,
    prayer: null,
    pharmacy: null,
    updated: new Date(Date.now() + 3 * 3600e3).toISOString().slice(11, 16),
  };
  await Promise.all([
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ORDU_CENTER.latitude}&longitude=${ORDU_CENTER.longitude}&current=temperature_2m,weather_code&timezone=Europe%2FIstanbul`)
      .then((r) => r.json())
      .then((j) => {
        out.temp = String(Math.round(j.current.temperature_2m));
        out.sky = skyText(j.current.weather_code);
      })
      .catch(() => {}),
    fetch(`https://api.aladhan.com/v1/timings/${new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10).split('-').reverse().join('-')}?latitude=${ORDU_CENTER.latitude}&longitude=${ORDU_CENTER.longitude}&method=13`)
      .then((r) => r.json())
      .then((j) => {
        const t = j?.data?.timings;
        if (!t) return;
        const now = trMinutes();
        const next = PRAYERS.find(([k]) => {
          const [h, m] = String(t[k]).slice(0, 5).split(':').map(Number);
          return h * 60 + m > now;
        }) ?? PRAYERS[0];
        out.prayer = { name: next[1], time: String(t[next[0]]).slice(0, 5) };
      })
      .catch(() => {}),
    (async () => {
      // Önce Eczacı Odası listesi (seçili ilçe), olmazsa yöneticinin girdiği liste
      try {
        const { district } = await loadPrefs();
        const { list } = await fetchDuty(district ?? 'Altınordu');
        if (list.length) {
          out.pharmacy = list.slice(0, 3).map((p) => p.name).join(', ');
          return;
        }
      } catch {}
      if (!supabase) return;
      const { data } = await supabase.from('duty_pharmacies').select('listings(title)').eq('duty_date', dutyDate()).limit(3);
      const names = ((data ?? []) as unknown as { listings: { title: string } | null }[]).map((r) => r.listings?.title).filter(Boolean);
      if (names.length) out.pharmacy = names.join(', ');
    })().catch(() => {}),
  ]);
  return out;
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
    case 'WIDGET_CLICK': {
      const data = await load();
      props.renderWidget(<OrduWidget data={data} />);
      break;
    }
    default:
      break;
  }
}
