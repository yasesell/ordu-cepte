import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CityMap from '../../components/CityMap';
import SideMenu from '../../components/SideMenu';
import { IconButton, ModuleTile } from '../../components/ui';
import WeatherPill from '../../components/WeatherPill';
import { CHATS } from '../../data/items';
import { getModule, HOME_MODULE_IDS, moduleHref, MODULES } from '../../data/modules';
import { useApp, useItems } from '../../lib/store';

const PROMPTS = ['Yakında açık kafe var mı?', 'Nöbetçi eczane nerede?', 'Boztepe\'ye nasıl giderim?', 'Bu akşam etkinlik var mı?'];

export default function Home() {
  const { colors, backend, unreadCount } = useApp();
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');

  const pharmacies = useItems('eczane');
  const campaigns = useItems('kampanya');
  const firms = useItems('firmalar');
  const openPharmacies = pharmacies.filter((e) => e.category !== 'Kapalı').length;
  const extra = MODULES.length - HOME_MODULE_IDS.length;
  const placeholder = PROMPTS[new Date().getMinutes() % PROMPTS.length];

  const ask = () => {
    router.push({ pathname: '/sehre-sor', params: q ? { q } : {} } as never);
    setQ('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 6, paddingHorizontal: 16, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* Üst bar */}
        <View style={styles.topBar}>
          <IconButton icon="menu" filled={false} size={26} onPress={() => setMenu(true)} />
          <IconButton icon="search" filled={false} size={24} onPress={() => router.push('/ara')} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <WeatherPill />
          </View>
          <IconButton icon="bell" filled={false} size={24} badge={unreadCount || undefined} onPress={() => router.push('/bildirimler')} />
          <IconButton
            icon="message-circle"
            filled={false}
            size={24}
            badge={backend ? undefined : CHATS.reduce((t, c) => t + c.unread, 0) || undefined}
            onPress={() => router.push('/mesajlar')}
          />
        </View>

        {/* Şehre sor */}
        <View style={[styles.ask, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <MaterialCommunityIcons name="creation" size={24} color={colors.textDim} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={ask}
            returnKeyType="send"
            placeholder={`Şehre sor · ${placeholder}`}
            placeholderTextColor={colors.textDim}
            style={{ flex: 1, color: colors.text, fontSize: 15.5, paddingVertical: 10 }}
          />
          <Pressable onPress={ask} style={[styles.send, { backgroundColor: colors.accentSoft }]}>
            <Feather name="arrow-up" size={24} color={colors.text} />
          </Pressable>
        </View>

        {/* Modül ızgarası */}
        <View style={styles.grid}>
          {HOME_MODULE_IDS.map((id) => {
            const m = getModule(id)!;
            return (
              <ModuleTile
                key={id}
                name={m.name}
                icon={m.icon}
                color={m.color}
                badge={id === 'eczane' ? `${openPharmacies} Açık` : undefined}
                badgeColor={id === 'eczane' ? '#F7A1AE' : undefined}
                onPress={() => router.push(moduleHref(m) as never)}
              />
            );
          })}
          <ModuleTile name="Tümü" icon="view-grid-outline" color={colors.text} muted badge={`+${extra}`} onPress={() => router.push('/tumu')} />
        </View>

        {/* Harita */}
        <CityMap />

        {/* Öneriler */}
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Öneriler</Text>
          <Pressable onPress={() => router.push('/modul/kampanya')}>
            <Text style={{ color: colors.textDim }}>Tümünü gör ›</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {campaigns.map((k, i) => (
            <Pressable key={k.id} onPress={() => router.push(`/detay/${k.id}` as never)}>
              <LinearGradient
                colors={[['#6D2E46', '#F27A8A'], ['#1B3A4B', '#5AB4F0'], ['#3A2618', '#F2994A'], ['#2A1B4B', '#9B8CF2']][i % 4] as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.promo}
              >
                <Text style={styles.promoBadge}>{k.badge}</Text>
                <View>
                  <Text style={styles.promoTitle} numberOfLines={2}>{k.title}</Text>
                  <Text style={styles.promoSub}>{k.subtitle}</Text>
                </View>
              </LinearGradient>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Firmalar</Text>
          <Pressable onPress={() => router.push('/modul/firmalar')}>
            <Text style={{ color: colors.textDim }}>Tümünü gör ›</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {firms.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => router.push(`/detay/${f.id}` as never)}
              style={[styles.firm, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.firmIcon, { backgroundColor: colors.surface2 }]}>
                <Text style={{ color: colors.accent, fontSize: 22, fontWeight: '800' }}>{f.title[0]}</Text>
              </View>
              <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700', marginTop: 10 }}>{f.title}</Text>
              <Text numberOfLines={1} style={{ color: colors.textDim, fontSize: 12.5, marginTop: 2 }}>{f.subtitle}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </ScrollView>

      <SideMenu visible={menu} onClose={() => setMenu(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 14 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 30, paddingLeft: 18, paddingRight: 8, paddingVertical: 8, marginBottom: 24 },
  send: { width: 64, height: 50, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  promo: { width: 240, height: 140, borderRadius: 22, padding: 16, justifyContent: 'space-between' },
  promoBadge: { alignSelf: 'flex-start', color: '#fff', fontWeight: '800', backgroundColor: 'rgba(0,0,0,0.25)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  promoTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  promoSub: { color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  firm: { width: 150, padding: 14, borderRadius: 20, borderWidth: 1 },
  firmIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
