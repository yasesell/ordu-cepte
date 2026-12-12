import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { TextInput } from '../components/Text';
import ItemCard from '../components/ItemCard';
import { Empty, ModuleTile, Screen, SectionTitle } from '../components/ui';
import { moduleHref, MODULES } from '../data/modules';
import { useApp } from '../lib/store';

export default function Search() {
  const { colors, listings } = useApp();
  const [q, setQ] = useState('');
  const needle = q.trim().toLocaleLowerCase('tr-TR');

  const mods = useMemo(() => (needle ? MODULES.filter((m) => m.name.toLocaleLowerCase('tr-TR').includes(needle)) : []), [needle]);
  const results = useMemo(
    () =>
      needle.length < 2
        ? []
        : listings.filter((i) => `${i.title} ${i.subtitle ?? ''} ${i.body ?? ''} ${i.address ?? ''}`.toLocaleLowerCase('tr-TR').includes(needle)).slice(0, 40),
    [needle, listings],
  );

  return (
    <Screen title="Ara">
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Feather name="search" size={20} color={colors.textDim} />
        <TextInput
          autoFocus
          value={q}
          onChangeText={setQ}
          placeholder="Eczane, firma, ilan, etkinlik…"
          placeholderTextColor={colors.textFaint}
          style={{ flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 }}
        />
      </View>
      <FlatList
        data={results}
        keyExtractor={(i) => i.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          mods.length > 0 ? (
            <View>
              <SectionTitle>Hizmetler</SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {mods.map((m) => (
                  <ModuleTile key={m.id} name={m.name} icon={m.icon} color={m.color} onPress={() => router.push(moduleHref(m) as never)} />
                ))}
              </View>
              {results.length > 0 && <SectionTitle>Sonuçlar</SectionTitle>}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => <ItemCard item={item} showModule />}
        ListEmptyComponent={needle.length >= 2 && mods.length === 0 ? <Empty icon="magnify" title="Sonuç bulunamadı" /> : undefined}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1 },
});
