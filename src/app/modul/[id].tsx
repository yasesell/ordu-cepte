import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdBanner from '../../components/AdBanner';
import { adsAllowed } from '../../lib/ads';
import ItemCard from '../../components/ItemCard';
import { Chip, Empty, IconButton, Screen } from '../../components/ui';
import { getModule } from '../../data/modules';
import { usePrefs } from '../../lib/prefs';
import { useApp, useItems } from '../../lib/store';

const TIMED_LIST = ['kesinti', 'etkinlik'];

export default function ModuleList() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, backend, listingsLoading, refreshListings, requireLogin } = useApp();
  const moduleItems = useItems(id);
  const prefs = usePrefs();
  const insets = useSafeAreaInsets();
  const m = getModule(id);
  const [filter, setFilter] = useState('Tümü');
  const [q, setQ] = useState('');

  const data = useMemo(() => {
    // Kesinti ve etkinliklerde bitmiş olanlar gizlenir, en yakın olan üstte
    const now = Date.now();
    const all = TIMED_LIST.includes(id)
      ? moduleItems
          .filter((i) => !i.endsAt || i.endsAt > now)
          .sort((a, b) => (a.startsAt ?? Infinity) - (b.startsAt ?? Infinity))
      : // Kurumsal üyelerin kayıtları üstte
        [...moduleItems].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
    const needle = q.trim().toLocaleLowerCase('tr-TR');
    return all.filter(
      (i) =>
        (filter === 'Tümü' || i.category === filter) &&
        (!needle || `${i.title} ${i.subtitle ?? ''} ${i.body ?? ''}`.toLocaleLowerCase('tr-TR').includes(needle)),
    );
  }, [moduleItems, filter, q]);

  if (!m) return <Screen title="Bulunamadı"><Empty icon="alert-circle-outline" title="Modül bulunamadı" /></Screen>;

  const hasMap = data.some((d) => d.lat);

  return (
    <Screen
      title={m.name}
      right={hasMap ? <IconButton icon="map" onPress={() => router.push({ pathname: '/harita', params: { filtre: m.name } } as never)} /> : undefined}
    >
      <FlatList
        data={data}
        keyExtractor={(i) => i.id}
        refreshControl={backend ? <RefreshControl refreshing={listingsLoading} onRefresh={refreshListings} tintColor={colors.accent} /> : undefined}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 100 }}
        ListHeaderComponent={
          <View>
            <Text style={{ color: colors.textDim, marginBottom: 12 }}>{m.description}</Text>
            {id === 'kesinti' && (
              <Pressable
                onPress={() => router.push('/bildirim-tercihleri' as never)}
                style={[styles.search, { backgroundColor: colors.accentSoft, borderColor: colors.accentSoft, paddingVertical: 12, marginBottom: 12 }]}
              >
                <Feather name="map-pin" size={18} color={colors.accent} />
                <Text style={{ color: colors.text, flex: 1, fontSize: 14 }}>
                  {prefs.district
                    ? `Bildirim: ${prefs.district}${prefs.neighborhood ? ` · ${prefs.neighborhood}` : ''}`
                    : 'Mahalleni seç, kesinti olunca haber verelim'}
                </Text>
                <Feather name="chevron-right" size={18} color={colors.textDim} />
              </Pressable>
            )}
            {id === 'eczane' && (
              <Pressable
                onPress={() => router.push('/nobetci' as never)}
                style={[styles.search, { backgroundColor: colors.accentSoft, borderColor: colors.accentSoft, paddingVertical: 12, marginBottom: 12 }]}
              >
                <Feather name="moon" size={18} color={colors.accent} />
                <Text style={{ color: colors.text, flex: 1, fontSize: 14 }}>Bugünün nöbetçi eczaneleri · tüm ilçeler</Text>
                <Feather name="chevron-right" size={18} color={colors.textDim} />
              </Pressable>
            )}
            <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Feather name="search" size={18} color={colors.textFaint} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder={`${m.name} içinde ara`}
                placeholderTextColor={colors.textFaint}
                style={{ flex: 1, color: colors.text, fontSize: 15, paddingVertical: 10 }}
              />
            </View>
            {m.filters && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
                {m.filters.map((f) => (
                  <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
                ))}
              </ScrollView>
            )}
            <View style={{ height: 8 }} />
          </View>
        }
        renderItem={({ item, index }) =>
          index === 3 ? (
            <>
              <ItemCard item={item} />
              {adsAllowed(id) ? <AdBanner slot="list" parentPadding={16} /> : null}
            </>
          ) : (
            <ItemCard item={item} />
          )
        }
        ListFooterComponent={adsAllowed(id) && data.length > 0 && data.length <= 3 ? <AdBanner slot="list" parentPadding={16} /> : undefined}
        ListEmptyComponent={<Empty icon={m.icon} title="Sonuç yok" text="Filtreleri değiştirmeyi dene." />}
      />
      {m.postable && (
        <Pressable
          onPress={() => requireLogin() && router.push({ pathname: '/ilan-ekle', params: { modul: m.id } } as never)}
          style={[styles.fab, { backgroundColor: colors.accent, bottom: insets.bottom + 24 }]}
        >
          <Feather name="plus" size={22} color={colors.onAccent} />
          <Text style={{ color: colors.onAccent, fontWeight: '800', fontSize: 15 }}>{m.id === 'kan' ? 'Çağrı oluştur' : m.id === 'trafik' ? 'Bildir' : 'İlan ver'}</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14 },
  fab: { position: 'absolute', right: 20, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 15, borderRadius: 30, elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
});
