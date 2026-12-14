import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { Screen, ModuleTile, SectionTitle } from '../../components/ui';
import { moduleHref, MODULES } from '../../data/modules';
import { useApp } from '../../lib/store';

const GROUPS: { title: string; ids: string[] }[] = [
  { title: 'Şehir hizmetleri', ids: ['eczane', 'otobus', 'taksi', 'hastane', 'acil', 'otopark', 'namaz', 'kesinti', 'duyuru', 'trafik'] },
  { title: 'Alışveriş & sipariş', ids: ['altin', 'sofra', 'cicek', 'firmalar', 'kampanya', 'pazar', 'emlak', 'vasita'] },
  { title: 'İlanlar & topluluk', ids: ['is', 'kayip', 'kan', 'topluluk', 'vefat', 'veteriner', 'usta'] },
  { title: 'Keşfet', ids: ['haberler', 'etkinlik', 'gezi', 'otel', 'sinema', 'asistan'] },
];

export default function AllModules() {
  const { colors } = useApp();
  const [q, setQ] = useState('');
  const needle = q.trim().toLocaleLowerCase('tr-TR');

  return (
    <Screen title="Tüm hizmetler" back={false}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Hizmet ara…"
          placeholderTextColor={colors.textFaint}
          style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, color: colors.text, fontSize: 15 }}
        />
        {GROUPS.map((g) => {
          const mods = g.ids
            .map((id) => MODULES.find((m) => m.id === id)!)
            .filter((m) => !needle || m.name.toLocaleLowerCase('tr-TR').includes(needle) || m.description.toLocaleLowerCase('tr-TR').includes(needle));
          if (!mods.length) return null;
          return (
            <View key={g.title}>
              <SectionTitle>{g.title}</SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {mods.map((m) => (
                  <ModuleTile key={m.id} name={m.name} icon={m.icon} color={m.color} onPress={() => router.push(moduleHref(m) as never)} />
                ))}
              </View>
            </View>
          );
        })}
        {needle !== '' && GROUPS.every((g) => g.ids.every((id) => !MODULES.find((m) => m.id === id)!.name.toLocaleLowerCase('tr-TR').includes(needle))) && (
          <Text style={{ color: colors.textDim, textAlign: 'center', marginTop: 30 }}>Sonuç bulunamadı</Text>
        )}
      </ScrollView>
    </Screen>
  );
}
