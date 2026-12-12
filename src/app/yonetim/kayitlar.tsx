import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Badge, Chip, Empty, Screen } from '../../components/ui';
import type { Item } from '../../data/items';
import { getModule, MODULES } from '../../data/modules';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

/** Yöneticinin kayıt ekleyebildiği bölümler (sipariş ve özel ekranlı modüller hariç) */
const ADMIN_MODULES = MODULES.filter((m) => m.kind === 'list');

export default function AdminRecords() {
  return (
    <AdminGuard title="Şehir kayıtları">
      <Records />
    </AdminGuard>
  );
}

function Records() {
  const params = useLocalSearchParams<{ kullanici?: string; modul?: string }>();
  const userMode = params.kullanici === '1';
  const { colors, listings, listingsLoading, refreshListings } = useApp();
  const insets = useSafeAreaInsets();
  const [moduleId, setModuleId] = useState(params.modul ?? (userMode ? 'tumu' : 'eczane'));
  const [q, setQ] = useState('');

  const data = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase('tr-TR');
    return listings.filter(
      (i) =>
        (userMode ? !!i.ownerId : !i.ownerId) &&
        (moduleId === 'tumu' || i.moduleId === moduleId) &&
        (!needle || `${i.title} ${i.subtitle ?? ''}`.toLocaleLowerCase('tr-TR').includes(needle)),
    );
  }, [listings, userMode, moduleId, q]);

  const remove = (it: Item) =>
    Alert.alert(userMode ? 'İlanı kaldır' : 'Kaydı sil', `"${it.title}" kalıcı olarak silinecek. Bu geri alınamaz.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () =>
          api
            .deleteListing(it.id)
            .then(refreshListings)
            .catch((e) => Alert.alert('Silinemedi', errorText(e))),
      },
    ]);

  const chips = userMode
    ? [{ id: 'tumu', name: 'Tümü' }, ...MODULES.filter((m) => m.postable)]
    : ADMIN_MODULES;

  return (
    <Screen title={userMode ? 'İlan denetimi' : 'Şehir kayıtları'}>
      <View style={{ paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14 }}>
          <Feather name="search" size={18} color={colors.textFaint} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Ara"
            placeholderTextColor={colors.textFaint}
            style={{ flex: 1, color: colors.text, fontSize: 15, paddingVertical: 10 }}
          />
        </View>
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: 16, paddingBottom: 8 }}>
          {chips.map((m) => (
            <Chip key={m.id} label={m.name} active={m.id === moduleId} onPress={() => setModuleId(m.id)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={data}
        keyExtractor={(i) => i.id}
        refreshControl={<RefreshControl refreshing={listingsLoading} onRefresh={refreshListings} tintColor={colors.accent} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 100, gap: 8 }}
        ListEmptyComponent={<Empty icon="file-search-outline" title="Kayıt yok" text={userMode ? 'Bu bölümde kullanıcı ilanı yok.' : 'Sağ alttaki düğmeyle ekleyebilirsin.'} />}
        renderItem={({ item }) => {
          const m = getModule(item.moduleId);
          return (
            <Pressable
              onPress={() =>
                userMode
                  ? router.push(`/detay/${item.id}` as never)
                  : router.push({ pathname: '/yonetim/kayit', params: { id: item.id } } as never)
              }
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}
            >
              <MaterialCommunityIcons name={m?.icon ?? 'file-outline'} size={22} color={m?.color ?? colors.accent} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{item.title}</Text>
                <Text numberOfLines={1} style={{ color: colors.textDim, fontSize: 13 }}>
                  {[userMode ? m?.name : null, item.subtitle, item.date].filter(Boolean).join(' · ')}
                </Text>
              </View>
              {item.badge && <Badge label={item.badge} color={item.badgeColor} />}
              <Pressable hitSlop={10} onPress={() => remove(item)}>
                <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.danger} />
              </Pressable>
            </Pressable>
          );
        }}
      />
      {!userMode && moduleId !== 'tumu' && (
        <Pressable
          onPress={() => router.push({ pathname: '/yonetim/kayit', params: { modul: moduleId } } as never)}
          style={{ position: 'absolute', right: 20, bottom: insets.bottom + 24, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 15, borderRadius: 30, backgroundColor: colors.accent, elevation: 6 }}
        >
          <Feather name="plus" size={22} color={colors.onAccent} />
          <Text style={{ color: colors.onAccent, fontWeight: '800', fontSize: 15 }}>Ekle</Text>
        </Pressable>
      )}
    </Screen>
  );
}
