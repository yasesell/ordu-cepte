import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CityMap from '../../components/CityMap';
import OrduSkyline from '../../components/OrduSkyline';
import SideMenu from '../../components/SideMenu';
import { Text } from '../../components/Text';
import { IconButton, ModuleTile, SectionTitle } from '../../components/ui';
import WeatherPill from '../../components/WeatherPill';
import { BUS_LINES, CHATS, nextDepartures } from '../../data/items';
import { getModule, moduleHref, MODULES } from '../../data/modules';
import { callPhone, openDirections } from '../../lib/actions';
import { useApp, useItems } from '../../lib/store';
import { fonts } from '../../lib/theme';

/** Ana sayfada öne çıkan 7 hizmet; geri kalanı "Tümü" altında */
const QUICK = ['eczane', 'otobus', 'taksi', 'sofra', 'pazar', 'is', 'etkinlik'];

const greeting = (h: number) => (h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : h < 22 ? 'İyi akşamlar' : 'İyi geceler');

export default function Home() {
  const { colors, backend, unreadCount, account, signedIn } = useApp();
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState(false);
  const now = new Date();
  const minuteKey = now.getHours() * 60 + now.getMinutes();

  const pharmacies = useItems('eczane');
  const campaigns = useItems('kampanya');
  const firms = useItems('firmalar');
  const onDuty = pharmacies.find((p) => p.category === 'Nöbetçi') ?? pharmacies[0];
  const openCount = pharmacies.filter((e) => e.category !== 'Kapalı').length;

  // Tüm hatlar içinde en yakın kalkış (dakikada bir yeniden hesaplanır)
  const nextBus = useMemo(() => {
    let best: { code: string; name: string; inMin: number; color: string } | null = null;
    for (const l of BUS_LINES) {
      const t = nextDepartures(l, new Date(), 1)[0];
      if (!t) continue;
      const [h, m] = t.split(':').map(Number);
      const inMin = (h * 60 + m - minuteKey + 1440) % 1440;
      if (!best || inMin < best.inMin) best = { code: l.code, name: l.name, inMin, color: l.color };
    }
    return best;
  }, [minuteKey]);

  const firstName = signedIn && account.name !== 'Misafir' ? account.name.split(' ')[0] : '';
  const extra = MODULES.length - QUICK.length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Başlık: selamlama, şehir, hava; arkada Boztepe silüeti */}
        <View style={{ paddingTop: insets.top + 4, paddingBottom: 64 }}>
          <OrduSkyline height={140} />
          <View style={styles.topBar}>
            <IconButton icon="menu" filled={false} size={23} onPress={() => setMenu(true)} />
            <View style={{ flex: 1 }} />
            <IconButton icon="search" filled={false} size={21} onPress={() => router.push('/ara')} />
            <IconButton icon="bell" filled={false} size={21} badge={unreadCount || undefined} onPress={() => router.push('/bildirimler')} />
            <IconButton
              icon="message-circle"
              filled={false}
              size={21}
              badge={backend ? undefined : CHATS.reduce((t, c) => t + c.unread, 0) || undefined}
              onPress={() => router.push('/mesajlar')}
            />
          </View>
          <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
            <Text style={{ color: colors.textDim, fontSize: 15 }}>
              {greeting(now.getHours())}
              {firstName ? `, ${firstName}` : ''}
            </Text>
            <Text style={[styles.city, { color: colors.text }]}>Ordu</Text>
            <WeatherPill />
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: -40 }}>
          {/* Şehre sor */}
          <Pressable
            onPress={() => router.push('/sehre-sor')}
            style={({ pressed }) => [styles.ask, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.85 }]}
          >
            <MaterialCommunityIcons name="creation" size={22} color={colors.accent} />
            <Text style={{ flex: 1, color: colors.textDim, fontSize: 15.5 }}>Şehre sor: nöbetçi eczane nerede?</Text>
            <View style={[styles.askGo, { backgroundColor: colors.accent }]}>
              <Feather name="arrow-up" size={18} color={colors.onAccent} />
            </View>
          </Pressable>

          {/* Hizmetler */}
          <View style={styles.grid}>
            {QUICK.map((id) => {
              const m = getModule(id)!;
              return (
                <ModuleTile
                  key={id}
                  name={m.name}
                  icon={m.icon}
                  color={m.color}
                  badge={id === 'eczane' && openCount ? `${openCount} açık` : undefined}
                  badgeColor={id === 'eczane' ? colors.success : undefined}
                  onPress={() => router.push(moduleHref(m) as never)}
                />
              );
            })}
            <ModuleTile name="Tümü" icon="dots-grid" color={colors.text} muted badge={`+${extra}`} onPress={() => router.push('/tumu')} />
          </View>

          {/* Şu an: nöbetçi eczane ve sıradaki otobüs */}
          <SectionTitle style={{ marginTop: 6 }}>Şu an</SectionTitle>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {onDuty && (
              <Pressable
                onPress={() => router.push(`/detay/${onDuty.id}` as never)}
                style={[styles.nowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.nowHead}>
                  <View style={[styles.nowDot, { backgroundColor: colors.danger }]} />
                  <Text style={{ color: colors.textDim, fontSize: 13, fontWeight: '600' }}>Nöbetçi eczane</Text>
                </View>
                <Text numberOfLines={1} style={[styles.nowTitle, { color: colors.text }]}>{onDuty.title}</Text>
                <Text numberOfLines={2} style={{ color: colors.textDim, fontSize: 13, marginTop: 2, minHeight: 34 }}>{onDuty.address ?? onDuty.subtitle}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  {onDuty.phone && (
                    <Pressable onPress={() => callPhone(onDuty.phone!)} style={[styles.nowBtn, { backgroundColor: colors.success }]}>
                      <Feather name="phone" size={15} color="#fff" />
                    </Pressable>
                  )}
                  {onDuty.lat && onDuty.lng && (
                    <Pressable onPress={() => openDirections(onDuty.lat!, onDuty.lng!, onDuty.title)} style={[styles.nowBtn, { backgroundColor: colors.surface2 }]}>
                      <Feather name="navigation" size={15} color={colors.text} />
                    </Pressable>
                  )}
                </View>
              </Pressable>
            )}
            {nextBus && (
              <Pressable
                onPress={() => router.push('/otobus')}
                style={[styles.nowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.nowHead}>
                  <View style={[styles.nowDot, { backgroundColor: colors.sea }]} />
                  <Text style={{ color: colors.textDim, fontSize: 13, fontWeight: '600' }}>Sıradaki otobüs</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 6 }}>
                  <Text style={{ color: colors.text, fontSize: 34, fontFamily: fonts.displayHeavy, letterSpacing: -1 }}>{nextBus.inMin}</Text>
                  <Text style={{ color: colors.textDim, fontSize: 15, fontWeight: '600' }}>dk</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <View style={[styles.busCode, { backgroundColor: nextBus.color }]}>
                    <Text style={{ color: '#0A1A1E', fontWeight: '800', fontSize: 12 }}>{nextBus.code}</Text>
                  </View>
                  <Text numberOfLines={1} style={{ color: colors.textDim, fontSize: 13, flex: 1 }}>{nextBus.name}</Text>
                </View>
              </Pressable>
            )}
          </View>

          {/* Harita */}
          <SectionTitle action="Tam ekran" onAction={() => router.push('/harita')}>Yakınında</SectionTitle>
          <CityMap />

          {campaigns.length > 0 && (
            <SectionTitle action="Tümü" onAction={() => router.push('/modul/kampanya')}>Fırsatlar</SectionTitle>
          )}
        </View>

        {/* Kampanyalar */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
          {campaigns.map((k) => (
            <Pressable
              key={k.id}
              onPress={() => router.push(`/detay/${k.id}` as never)}
              style={[styles.promo, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.promoBadge, { backgroundColor: colors.accentSoft }]}>
                <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 15 }}>{k.badge ?? '%'}</Text>
              </View>
              <Text numberOfLines={2} style={{ color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 14 }}>{k.title}</Text>
              <Text numberOfLines={1} style={{ color: colors.textDim, fontSize: 13, marginTop: 4 }}>{k.subtitle}</Text>
              {k.date && <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 'auto' }}>{k.date}</Text>}
            </Pressable>
          ))}
        </ScrollView>

        {/* Firmalar */}
        <View style={{ paddingHorizontal: 16 }}>
          <SectionTitle action="Rehber" onAction={() => router.push('/modul/firmalar')}>Ordu'dan işletmeler</SectionTitle>
          <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {firms.slice(0, 5).map((f, i) => (
              <Pressable
                key={f.id}
                onPress={() => router.push(`/detay/${f.id}` as never)}
                style={({ pressed }) => [styles.firm, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, pressed && { backgroundColor: colors.surface2 }]}
              >
                <View style={[styles.firmMark, { backgroundColor: colors.surface2 }]}>
                  <Text style={{ color: colors.text, fontSize: 17, fontFamily: fonts.display }}>{f.title[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>{f.title}</Text>
                  <Text numberOfLines={1} style={{ color: colors.textDim, fontSize: 13, marginTop: 1 }}>{f.subtitle}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.textFaint} />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <SideMenu visible={menu} onClose={() => setMenu(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 2 },
  city: { fontSize: 44, fontFamily: fonts.displayHeavy, letterSpacing: -1.5, lineHeight: 50, marginBottom: 6 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 18, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, marginBottom: 22, elevation: 3, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  askGo: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  nowCard: { flex: 1, padding: 14, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  nowHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nowDot: { width: 7, height: 7, borderRadius: 4 },
  nowTitle: { fontSize: 17, fontWeight: '700', marginTop: 8 },
  nowBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  busCode: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  promo: { width: 210, height: 168, borderRadius: 20, padding: 14, borderWidth: StyleSheet.hairlineWidth },
  promoBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  list: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  firm: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  firmMark: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
