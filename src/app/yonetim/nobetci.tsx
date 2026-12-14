import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Text, TextInput } from '../../components/Text';
import { Button, Card, Chip, Screen } from '../../components/ui';
import * as api from '../../lib/api';
import { useApp, useItems } from '../../lib/store';
import { errorText } from '../../lib/supabase';

export default function DutyAdmin() {
  return (
    <AdminGuard title="Nöbetçi eczaneler">
      <DutyEditor />
    </AdminGuard>
  );
}

const fmt = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' });

function DutyEditor() {
  const { colors, refreshListings } = useApp();
  const insets = useSafeAreaInsets();
  const pharmacies = useItems('eczane');
  const [offset, setOffset] = useState(0);
  const date = api.dutyDate(offset);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    setLoaded(false);
    try {
      setSelected(new Set(await api.fetchDutyListingIds(date)));
    } catch (e) {
      Alert.alert('Liste alınamadı', errorText(e));
    } finally {
      setLoaded(true);
    }
  }, [date]);
  useEffect(() => void load(), [load]);

  const list = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr-TR');
    return [...pharmacies]
      .filter((p) => !s || `${p.title} ${p.address ?? ''}`.toLocaleLowerCase('tr-TR').includes(s))
      .sort((a, b) => Number(selected.has(b.id)) - Number(selected.has(a.id)) || a.title.localeCompare(b.title, 'tr'));
  }, [pharmacies, q, selected]);

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const save = async () => {
    setBusy(true);
    try {
      await api.adminSetDuty(date, [...selected]);
      await refreshListings();
      Alert.alert('Kaydedildi', `${fmt(date)} için ${selected.size} nöbetçi eczane kaydedildi.`);
    } catch (e) {
      Alert.alert('Kaydedilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Nöbetçi eczaneler">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 100 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textDim, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>
          Nöbet sabah 08.30'da devredilir. Seçtiğin eczaneler o gün 08.30'dan ertesi sabah 08.30'a kadar "Nöbetçi" görünür.
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <Chip label="Bugün" active={offset === 0} onPress={() => setOffset(0)} />
          <Chip label="Yarın" active={offset === 1} onPress={() => setOffset(1)} />
          <Chip label="2 gün sonra" active={offset === 2} onPress={() => setOffset(2)} />
        </View>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 10 }}>
          {fmt(date)} · {selected.size} seçili
        </Text>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Eczane ara"
          placeholderTextColor={colors.textFaint}
          style={{ backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, color: colors.text, paddingHorizontal: 14, height: 46, marginBottom: 12 }}
        />
        <Card>
          {!loaded ? (
            <Text style={{ color: colors.textDim, padding: 16 }}>Yükleniyor…</Text>
          ) : list.length === 0 ? (
            <Text style={{ color: colors.textDim, padding: 16 }}>Eczane kaydı yok. Önce Şehir kayıtları → Eczane'den eczaneleri ekle.</Text>
          ) : (
            list.map((p, i) => {
              const on = selected.has(p.id);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => toggle(p.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}
                >
                  <MaterialCommunityIcons name={on ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={on ? colors.accent : colors.textFaint} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '600' }}>{p.title}</Text>
                    {!!p.address && <Text style={{ color: colors.textDim, fontSize: 13 }} numberOfLines={1}>{p.address}</Text>}
                  </View>
                </Pressable>
              );
            })
          )}
        </Card>
      </ScrollView>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 16 }}>
        <Button label={busy ? 'Kaydediliyor…' : 'Nöbet listesini kaydet'} icon="check" disabled={busy || !loaded} onPress={save} />
      </View>
    </Screen>
  );
}
