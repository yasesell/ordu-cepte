import LogoMark from './LogoMark';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Alert, Animated, Dimensions, Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openUrl } from '../lib/actions';
import { useApp } from '../lib/store';
import { Card, IconButton, Row, SectionTitle } from './ui';

const W = Math.min(Dimensions.get('window').width * 0.84, 380);

export const SUPPORT = {
  email: 'onurbalci52@gmail.com',
  web: 'https://yasesell.github.io/ordu-cepte',
};

export default function SideMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors, isDark, setThemeMode, account, accounts, switchAccount, logout, signedIn, backend, myShops, isAdmin } = useApp();
  const insets = useSafeAreaInsets();
  const x = useRef(new Animated.Value(-W)).current;

  useEffect(() => {
    Animated.timing(x, { toValue: visible ? 0 : -W, duration: 240, useNativeDriver: true }).start();
  }, [visible, x]);

  const go = (href: string) => {
    onClose();
    setTimeout(() => router.push(href as never), 180);
  };

  const initials = account.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toLocaleUpperCase('tr-TR');

  const nextAccount = () => {
    const idx = accounts.findIndex((a) => a.name === account.name && a.type === account.type);
    switchAccount(accounts[(idx + 1) % accounts.length]);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} />
      <Animated.View
        style={[
          styles.panel,
          { width: W, backgroundColor: colors.bg, paddingTop: insets.top + 8, transform: [{ translateX: x }] },
        ]}
      >
        <View style={styles.top}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <LogoMark size={30} onDark={isDark} />
            <Text style={[styles.brand, { color: colors.text }]}>
              Ordu <Text style={{ color: colors.accent }}>Cepte</Text>
            </Text>
          </View>
          <IconButton icon="x" onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
          {!signedIn ? (
            <Pressable onPress={() => go('/giris')}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
                <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
                  <MaterialCommunityIcons name="account-plus-outline" size={28} color={colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 19, fontWeight: '800' }}>Giriş yap</Text>
                  <Text style={{ color: colors.textDim, fontSize: 14, marginTop: 2 }}>İlan ver, sipariş et, mesajlaş</Text>
                </View>
                <Feather name="chevron-right" size={22} color={colors.textDim} />
              </Card>
            </Pressable>
          ) : (
          <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 14 }}>
            <Pressable onPress={() => go('/profil')} style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
              <Text style={{ color: colors.accent, fontSize: 22, fontWeight: '700' }}>{initials}</Text>
            </Pressable>
            <Pressable style={{ flex: 1 }} onPress={() => go('/profil')}>
              <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{account.name}</Text>
              <Text style={{ color: colors.textDim, fontSize: 15, marginTop: 2 }}>{account.type} hesap</Text>
            </Pressable>
            <IconButton icon="repeat" onPress={nextAccount} />
          </Card>
          )}

          {isAdmin && (
            <Card style={{ marginTop: 14 }}>
              <Row icon="shield-crown-outline" color="#F5A524" title="Yönetim paneli" subtitle="Kayıtlar, işletmeler, bildirimler" onPress={() => go('/yonetim')} last />
            </Card>
          )}

          {myShops.length > 0 && (
            <Card style={{ marginTop: 14 }}>
              <Row icon="store-cog-outline" color={colors.accent} title="İşletme paneli" subtitle={myShops.map((s) => s.name).join(', ')} onPress={() => go('/isletme')} last />
            </Card>
          )}

          <Card style={{ marginTop: 14 }}>
            <Row icon="clipboard-text-outline" color="#E9B44C" title="Talep ve şikâyet" subtitle="Yol, çöp, aydınlatma… fotoğraflı bildir" onPress={() => go('/talep')} />
            <Row icon="earth" color="#3D8BD0" title="Visit Ordu (English)" subtitle="Tourist guide in English" onPress={() => go('/visit')} last />
          </Card>

          <SectionTitle>Siparişlerim</SectionTitle>
          <Card>
            <Row icon="silverware-fork-knife" color="#F2994A" title="Yemek siparişlerim" onPress={() => go('/siparislerim/sofra')} />
            <Row icon="flower-outline" color="#E08CE8" title="Çiçek siparişlerim" onPress={() => go('/siparislerim/cicek')} last />
          </Card>

          <SectionTitle>Kayıtlarım</SectionTitle>
          <Card>
            <Row icon="calendar-month-outline" color="#E08CE8" title="Etkinliklerim" onPress={() => go('/kayitlarim/etkinlik')} />
            <Row icon="briefcase-outline" color="#5FD0E8" title="İş ilanlarım" onPress={() => go('/kayitlarim/is')} />
            <Row icon="shopping-outline" color="#5BD69B" title="İkinci el ilanlarım" onPress={() => go('/kayitlarim/pazar')} />
            <Row icon="package-variant-closed" color="#F2994A" title="Kayıp / buluntu ilanlarım" onPress={() => go('/kayitlarim/kayip')} />
            <Row icon="traffic-cone" color="#9AA3B8" title="Trafik bildirimlerim" onPress={() => go('/kayitlarim/trafik')} />
            <Row icon="water-outline" color="#E5484D" title="Kan çağrılarım" onPress={() => go('/kayitlarim/kan')} />
            <Row icon="heart-outline" color="#F27A8A" title="Favorilerim" onPress={() => go('/favoriler')} last />
          </Card>

          <SectionTitle>Destek</SectionTitle>
          <Card>
            <Row icon="email-outline" color="#5AB4F0" title={SUPPORT.email} onPress={() => openUrl(`mailto:${SUPPORT.email}`)} />
            <View style={{ flexDirection: 'row', gap: 10, padding: 12 }}>
              <Pressable onPress={() => openUrl(SUPPORT.web)} style={[styles.social, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                <Feather name="globe" size={24} color={colors.textDim} />
              </Pressable>
            </View>
          </Card>

          <Card style={{ marginTop: 18 }}>
            <Row
              icon="weather-night"
              color="#9B8CF2"
              title="Koyu tema"
              right={
                <Switch
                  value={isDark}
                  onValueChange={(v) => setThemeMode(v ? 'dark' : 'light')}
                  thumbColor={isDark ? colors.accent : '#fff'}
                  trackColor={{ true: colors.accentSoft, false: colors.border }}
                />
              }
            />
            <Row icon="cog-outline" color={colors.textDim} title="Ayarlar" onPress={() => go('/ayarlar')} />
            <Row
              icon={signedIn && backend ? 'logout' : 'login'}
              color={signedIn && backend ? colors.danger : colors.accent}
              title={!backend ? 'Misafir hesabına dön' : signedIn ? 'Çıkış yap' : 'Giriş yap'}
              onPress={() => {
                if (backend && !signedIn) return go('/giris');
                Alert.alert('Çıkış yap', 'Hesabından çıkmak istediğine emin misin?', [
                  { text: 'Vazgeç', style: 'cancel' },
                  { text: 'Çıkış yap', style: 'destructive', onPress: () => { logout(); onClose(); } },
                ]);
              }}
              last
            />
          </Card>
          <Text style={{ color: colors.textFaint, textAlign: 'center', marginTop: 18, fontSize: 12 }}>Ordu Cepte · sürüm 1.0.0</Text>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', top: 0, bottom: 0, left: 0, borderTopRightRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
  brand: { fontSize: 24, fontWeight: '800', letterSpacing: -0.6 },
  avatar: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  social: { width: 54, height: 54, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
