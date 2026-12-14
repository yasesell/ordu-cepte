import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

export type WidgetData = {
  temp: string | null;
  sky: string | null;
  prayer: { name: string; time: string } | null;
  pharmacy: string | null;
  updated: string;
};

const NAVY = '#10243A';
const TEAL = '#12B8B0';
const SOFT = '#9FB3C6';

/** Ana ekran widget'ı: hava, sıradaki namaz vakti ve nöbetçi eczane. Dokununca uygulama açılır. */
export function OrduWidget({ data }: { data: WidgetData }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: NAVY, borderRadius: 22, padding: 14, flexDirection: 'column', justifyContent: 'space-between' }}
    >
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between', alignItems: 'center' }}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextWidget text="Ordu " style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }} />
          <TextWidget text="Cepte" style={{ fontSize: 15, fontWeight: '800', color: TEAL }} />
        </FlexWidget>
        <TextWidget text={data.temp ? `${data.temp}° ${data.sky ?? ''}` : '—'} style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }} />
      </FlexWidget>

      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: 'orducepte://namaz' }}
        style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <TextWidget text={data.prayer ? `${data.prayer.name} vakti` : 'Namaz vakitleri'} style={{ fontSize: 13, color: SOFT }} />
        <TextWidget text={data.prayer?.time ?? '—'} style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF' }} />
      </FlexWidget>

      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: 'orducepte://modul/eczane' }}
        style={{ flexDirection: 'column', width: 'match_parent' }}
      >
        <TextWidget text="Nöbetçi eczane" style={{ fontSize: 12, color: SOFT }} />
        <TextWidget text={data.pharmacy ?? 'Listeye bakmak için dokun'} maxLines={1} truncate="END" style={{ fontSize: 14, fontWeight: '700', color: TEAL }} />
      </FlexWidget>

      <TextWidget text={`Güncellendi ${data.updated}`} style={{ fontSize: 10, color: SOFT }} />
    </FlexWidget>
  );
}
