import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../components/Text';
import { Card, Row, Screen, SectionTitle } from '../components/ui';
import { callPhone } from '../lib/actions';
import { useApp } from '../lib/store';

/** Tourist mode: an English guide to Ordu for visitors */
const SIGHTS = [
  {
    name: 'Boztepe',
    where: 'City centre · 7 min by cable car',
    text: 'Hilltop viewpoint about 530 m above the city with a wide view of Ordu and the Black Sea. Take the cable car (teleferik) from the seafront; paragliders launch from here in good weather.',
    q: 'Boztepe Ordu',
  },
  {
    name: 'Taşbaşı Culture Centre',
    where: 'City centre',
    text: 'A 19th-century Greek Orthodox church (1853), restored and now used for exhibitions and concerts. Close to the seafront.',
    q: 'Taşbaşı Kültür Merkezi Ordu',
  },
  {
    name: 'Paşaoğlu Mansion',
    where: 'City centre · Ethnography Museum',
    text: 'A late Ottoman mansion turned museum, with local costumes, household objects and crafts from the region.',
    q: 'Paşaoğlu Konağı Etnografya Müzesi Ordu',
  },
  {
    name: 'Cape Jason (Yason Burnu)',
    where: 'Perşembe · about 30 km west',
    text: 'Rocky cape with a lighthouse and a small historic church. A favourite spot for sunsets over the Black Sea.',
    q: 'Yason Burnu Perşembe',
  },
  {
    name: 'Çambaşı Plateau',
    where: 'Kabadüz · about 60 km south',
    text: 'High plateau with a ski centre in winter and highland festivals and cool meadows in summer.',
    q: 'Çambaşı Yaylası Kabadüz',
  },
];

const PHRASES: [string, string][] = [
  ['Hello', 'Merhaba'],
  ['Thank you', 'Teşekkür ederim'],
  ['Please', 'Lütfen'],
  ['How much is it?', 'Ne kadar?'],
  ['Where is …?', '… nerede?'],
  ['The bill, please', 'Hesap, lütfen'],
  ['I need help!', 'Yardım edin!'],
  ['Hazelnut', 'Fındık'],
];

const mapsSearch = (q: string) => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`);

export default function Visit() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <Screen title="Visit Ordu">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>
        <Text style={{ color: colors.textDim, fontSize: 15, lineHeight: 22 }}>
          Ordu sits on the Black Sea coast of Türkiye, between green hills and the sea. It is the world's leading hazelnut region. Here is what visitors need most.
        </Text>

        <Card style={{ padding: 14, marginTop: 14, flexDirection: 'row', gap: 12, alignItems: 'center', borderColor: colors.danger }}>
          <MaterialCommunityIcons name="phone-alert" size={26} color={colors.danger} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>Emergency: 112</Text>
            <Text style={{ color: colors.textDim, fontSize: 13 }}>Ambulance, police and fire. Free from any phone.</Text>
          </View>
          <Text onPress={() => callPhone('112')} style={{ color: colors.danger, fontWeight: '800', padding: 8 }}>Call</Text>
        </Card>

        <SectionTitle>Top sights</SectionTitle>
        {SIGHTS.map((s) => (
          <Card key={s.name} style={{ padding: 16, marginBottom: 10, gap: 4 }}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{s.name}</Text>
            <Text style={{ color: colors.accent, fontSize: 13, fontWeight: '600' }}>{s.where}</Text>
            <Text style={{ color: colors.text, lineHeight: 21, marginTop: 4 }}>{s.text}</Text>
            <Text onPress={() => mapsSearch(s.q)} style={{ color: colors.accent, fontWeight: '700', marginTop: 6, alignSelf: 'flex-start', paddingVertical: 4 }}>
              Show on map
            </Text>
          </Card>
        ))}

        <SectionTitle>Getting around</SectionTitle>
        <Card>
          <Row icon="airplane" color="#3D8BD0" title="Ordu–Giresun Airport (OGU)" subtitle="Built on the sea, about 20 km east of the centre" onPress={() => mapsSearch('Ordu-Giresun Havalimanı')} />
          <Row icon="bus" color="#2F9C8F" title="City buses" subtitle="Lines and live bus locations (Kentkart)" onPress={() => router.push('/otobus')} />
          <Row icon="taxi" color="#E2A324" title="Taxis" subtitle="Taxi stands you can call with one tap" onPress={() => router.push('/modul/taksi' as never)} last />
        </Card>

        <SectionTitle>Stay and eat</SectionTitle>
        <Card>
          <Row icon="bed-outline" color="#7A6DE3" title="Hotels and guest houses" subtitle="Listed in Turkish; tap to call or get directions" onPress={() => router.push('/modul/otel' as never)} />
          <Row icon="silverware-fork-knife" color="#E07B39" title="Food delivery" subtitle="Order from local restaurants, pay at the door" onPress={() => router.push('/siparis/sofra' as never)} />
          <Row icon="pill" color="#E05A6D" title="Pharmacies on duty" subtitle="Open at night and on holidays (Nöbetçi)" onPress={() => router.push('/modul/eczane' as never)} last />
        </Card>

        <SectionTitle>Useful Turkish</SectionTitle>
        <Card>
          {PHRASES.map(([en, tr], i) => (
            <View key={en} style={{ flexDirection: 'row', padding: 14, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
              <Text style={{ color: colors.textDim, flex: 1 }}>{en}</Text>
              <Text style={{ color: colors.text, fontWeight: '700' }}>{tr}</Text>
            </View>
          ))}
        </Card>

        <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 16, lineHeight: 18 }}>
          Opening hours and prices change; check with the venue before you go. The rest of the app is in Turkish.
        </Text>
      </ScrollView>
    </Screen>
  );
}
