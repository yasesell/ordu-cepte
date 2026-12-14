import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '../components/Text';
import { Card, Chip, Screen, SectionTitle } from '../components/ui';
import { CATEGORIES, DISTRICTS, savePrefs, usePrefs, type CategoryKey } from '../lib/prefs';
import { registerForPush } from '../lib/push';
import { useApp } from '../lib/store';

/** Mahalle ve bildirim tercihleri: hangi bildirimlerin, hangi ilçe/mahalle için geleceği */
export default function NotificationPrefs() {
  const { colors, notificationsOn } = useApp();
  const insets = useSafeAreaInsets();
  const p = usePrefs();
  const [hood, setHood] = useState<string | null>(null);
  const hoodValue = hood ?? p.neighborhood ?? '';

  // Her değişiklikten sonra tercihler sunucudaki cihaz kaydına da yazılır
  const sync = () => {
    if (notificationsOn) void registerForPush();
  };
  const setDistrict = async (d: string) => {
    await savePrefs({ district: p.district === d ? null : d });
    sync();
  };
  const saveHood = async () => {
    const v = hoodValue.trim();
    await savePrefs({ neighborhood: v || null });
    setHood(null);
    sync();
  };
  const toggle = async (k: CategoryKey, on: boolean) => {
    await savePrefs({ off: on ? p.off.filter((x) => x !== k) : [...p.off, k] });
    sync();
  };

  return (
    <Screen title="Mahallem ve bildirimler">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        {!notificationsOn && (
          <Card style={{ padding: 14, marginBottom: 6, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <MaterialCommunityIcons name="bell-off-outline" size={22} color={colors.warning} />
            <Text style={{ color: colors.textDim, flex: 1, fontSize: 13.5 }}>Anlık bildirimler kapalı. Ayarlar'dan açınca bu tercihler geçerli olur.</Text>
          </Card>
        )}

        <SectionTitle>İlçen</SectionTitle>
        <Text style={{ color: colors.textDim, fontSize: 13.5, marginBottom: 10 }}>
          Kesinti bildirimleri yalnızca seçtiğin ilçe için gelir.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {DISTRICTS.map((d) => (
            <Chip key={d} label={d} active={p.district === d} onPress={() => setDistrict(d)} />
          ))}
        </View>

        <SectionTitle>Mahallen</SectionTitle>
        <Text style={{ color: colors.textDim, fontSize: 13.5, marginBottom: 10 }}>
          Yazarsan yalnızca mahalleni etkileyen kesintiler gelir. Boş bırakırsan ilçedeki tüm kesintiler gelir.
        </Text>
        <TextInput
          value={hoodValue}
          onChangeText={setHood}
          onBlur={saveHood}
          onSubmitEditing={saveHood}
          returnKeyType="done"
          placeholder="Örn. Akyazı"
          placeholderTextColor={colors.textFaint}
          accessibilityLabel="Mahalle"
          style={{ backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, color: colors.text, paddingHorizontal: 14, height: 48 }}
        />

        <SectionTitle>Bildirim türleri</SectionTitle>
        <Card>
          {CATEGORIES.map((c, i) => (
            <View
              key={c.key}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}
            >
              <MaterialCommunityIcons name={c.icon} size={22} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{c.label}</Text>
                <Text style={{ color: colors.textDim, fontSize: 12.5, marginTop: 2 }}>{c.hint}</Text>
              </View>
              <Switch value={!p.off.includes(c.key)} onValueChange={(v) => toggle(c.key, v)} accessibilityLabel={c.label} />
            </View>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}
