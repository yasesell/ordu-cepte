import * as Linking from 'expo-linking';
import { BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold } from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AppState, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as api from '../lib/api';
import { loadPrayerReminder, reschedulePrayerReminders } from '../lib/prayer';
import { startPremium, usePremium } from '../lib/premium';
import { usePushNotifications } from '../lib/push';
import { AppProvider, useApp } from '../lib/store';

// Teşhis: JS iş parçacığı canlı mı? Android kaydına (logcat, ReactNativeJS) birkaç saniyede bir iz bırakır.
// Donma testinde bu izler arasındaki boşluklar donmanın nerede olduğunu gösterir. Maliyeti yok denecek kadar az.
let heartbeat: ReturnType<typeof setInterval> | null = null;
function startHeartbeat() {
  if (heartbeat || Platform.OS !== 'android') return;
  heartbeat = setInterval(() => console.log('[OC] hb'), 3000);
  AppState.addEventListener('change', (s) => console.log('[OC] appstate', s));
}

function Root() {
  const { colors, isDark, notificationsOn, ready, user, backend } = useApp();
  const pathname = usePathname();
  React.useEffect(() => {
    startHeartbeat();
  }, []);
  React.useEffect(() => {
    console.log('[OC] route', pathname);
  }, [pathname]);
  usePushNotifications({ enabled: backend && notificationsOn, ready, userId: user?.id });
  // Uzun süre arka planda kalıp dönünce ekranı baştan kur (bazı telefonlarda boş ekran kalıyordu)
  const [mountKey, setMountKey] = React.useState(0);
  React.useEffect(() => {
    let hiddenAt = 0;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') hiddenAt = Date.now();
      else if (s === 'active' && hiddenAt && Date.now() - hiddenAt > 20 * 60_000) {
        hiddenAt = 0;
        console.log('[OC] uzun arka plan sonrası yeniden kurulum');
        setMountKey((k) => k + 1);
      } else if (s === 'active') hiddenAt = 0;
    });
    return () => sub.remove();
  }, []);
  React.useEffect(() => {
    void startPremium();
    // Namaz hatırlatıcılarını önümüzdeki 7 gün için yenile
    void loadPrayerReminder()
      .then((s) => (s.enabled.length ? reschedulePrayerReminders(s) : 0))
      .catch(() => {});
  }, []);
  // Google girişinden dönen bağlantıyı (fragment dahil, ham haliyle) yakala ve oturumu kur
  React.useEffect(() => {
    const handle = (url: string | null) => {
      if (url && url.includes('access_token')) api.finishOAuthRedirect(url).catch(() => {});
    };
    Linking.getInitialURL().then(handle).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, []);
  // Kurumsal üyelik doğrulanınca profili yenile
  const { corporateVersion } = usePremium();
  const { refreshProfile } = useApp();
  React.useEffect(() => {
    if (corporateVersion) void refreshProfile();
  }, [corporateVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        key={mountKey}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ilan-ekle" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="sepet" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="giris" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Figtree_800ExtraBold,
  });
  // Yazı tipleri uygulamanın içinde; yükleme anlık. Hata olursa sistem yazı tipiyle devam edilir.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: '#0A1A1E' }} />;
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

/** Ekran çizilirken hata olursa uygulama kapanmak yerine hatayı gösterir */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#0A1A1E' }} contentContainerStyle={{ padding: 24, paddingTop: 80 }}>
      <Text style={{ color: '#F2F4F8', fontSize: 22, fontWeight: '800' }}>Bir hata oluştu</Text>
      <Text selectable style={{ color: '#F27A8A', marginTop: 12, fontSize: 14 }}>{error.message}</Text>
      <Text selectable style={{ color: '#626C84', marginTop: 12, fontSize: 11 }}>{error.stack?.slice(0, 1500)}</Text>
      <Pressable onPress={retry} style={{ marginTop: 24, backgroundColor: '#12B8B0', padding: 14, borderRadius: 14, alignItems: 'center' }}>
        <Text style={{ color: '#06212A', fontWeight: '800' }}>Tekrar dene</Text>
      </Pressable>
    </ScrollView>
  );
}
