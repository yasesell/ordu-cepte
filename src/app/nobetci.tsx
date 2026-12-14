import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../components/Text';
import { Badge, Card, Chip, Empty, Screen } from '../components/ui';
import { callPhone, openDirections, openUrl } from '../lib/actions';
import { DUTY_SOURCE, fetchDuty, type DutyPharmacy } from '../lib/duty';
import { DISTRICTS, savePrefs } from '../lib/prefs';
import { useApp } from '../lib/store';

/** İlçe ilçe nöbetçi eczaneler (Ordu Eczacı Odası listesi) */
export default function DutyPharmacies() {
  const { colors, dutyDistrict, refreshDuty } = useApp();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ ilce?: string }>();
  const [district, setDistrict] = useState<string>(params.ilce ?? dutyDistrict);
  const [list, setList] = useState<DutyPharmacy[] | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(false);
      try {
        const r = await fetchDuty(district, force);
        setList(r.list);
        setAt(r.at);
        setStale(r.stale);
        if (district === dutyDistrict) void refreshDuty();
      } catch {
        setList(null);
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [district, dutyDistrict, refreshDuty],
  );

  useEffect(() => {
    setList(null);
    void load();
  }, [load]);

  const time = at ? new Date(at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <Screen title="Nöbetçi eczaneler">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
        {DISTRICTS.map((d) => (
          <Chip key={d} label={d} active={district === d} onPress={() => setDistrict(d)} />
        ))}
      </ScrollView>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading && !!list} onRefresh={() => load(true)} tintColor={colors.accent} />}
      >
        {list === null && loading && <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />}
        {error && (
          <Empty icon="wifi-off" title="Liste alınamadı" text="İnternet bağlantını kontrol edip aşağı çekerek yenile." />
        )}
        {list && list.length === 0 && <Empty icon="pill-off" title={`${district} için bugün nöbetçi eczane görünmüyor`} />}

        {list?.map((p) => (
          <Card key={p.name} style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.icon, { backgroundColor: '#E05A6D22' }]}>
                <MaterialCommunityIcons name="pill" size={22} color="#E05A6D" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{p.name}</Text>
                <Text style={{ color: colors.textDim, fontSize: 13, marginTop: 2 }}>{district}</Text>
              </View>
              <Badge label={p.shift} color="#E05A6D" />
            </View>
            <Text style={{ color: colors.text, marginTop: 12, lineHeight: 20 }}>{p.address}</Text>
            {!!p.landmark && <Text style={{ color: colors.textDim, marginTop: 4, fontSize: 13.5 }}>{p.landmark}</Text>}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              {p.phone && (
                <Pressable
                  onPress={() => callPhone(p.phone!)}
                  accessibilityLabel={`${p.name} ara`}
                  style={[styles.btn, { backgroundColor: colors.success }]}
                >
                  <Feather name="phone" size={16} color="#fff" />
                  <Text style={{ color: '#fff', fontWeight: '700' }}>Ara</Text>
                </Pressable>
              )}
              {p.lat != null && p.lng != null && (
                <Pressable
                  onPress={() => openDirections(p.lat!, p.lng!, p.name)}
                  accessibilityLabel={`${p.name} yol tarifi`}
                  style={[styles.btn, { backgroundColor: colors.surface2 }]}
                >
                  <Feather name="navigation" size={16} color={colors.text} />
                  <Text style={{ color: colors.text, fontWeight: '700' }}>Yol tarifi</Text>
                </Pressable>
              )}
            </View>
          </Card>
        ))}

        {list && list.length > 0 && district !== dutyDistrict && (
          <Text
            onPress={() => void savePrefs({ district })}
            style={{ color: colors.accent, fontWeight: '700', textAlign: 'center', paddingVertical: 6 }}
          >
            {`Ana sayfada ${district} nöbetçilerini göster`}
          </Text>
        )}

        {at && (
          <Text style={{ color: colors.textFaint, fontSize: 12.5, textAlign: 'center', lineHeight: 18 }}>
            {stale ? `Bağlantı yok, ${time} itibarıyla son liste gösteriliyor.\n` : `${time} itibarıyla güncel. `}
            Kaynak:{' '}
            <Text onPress={() => openUrl(DUTY_SOURCE.url)} style={{ color: colors.accent, fontSize: 12.5 }}>
              {DUTY_SOURCE.name}
            </Text>
            {'\n'}Gitmeden önce telefonla teyit etmeni öneririz.
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btn: { flex: 1, height: 42, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
