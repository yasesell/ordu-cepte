/**
 * Telefon bildirimleri (Firebase Cloud Messaging).
 * Cihazın FCM kodu Supabase'deki push_tokens tablosuna kaydedilir; gönderimi
 * supabase/functions/send-push yapar. Firebase dosyası (google-services.json)
 * yoksa ya da izin verilmezse sessizce devre dışı kalır, uygulama etkilenmez.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { loadPrefs, prefsJson } from './prefs';
import { supabase } from './supabase';

const TOKEN_KEY = 'ordu-cepte:push-token';

// Uygulama açıkken gelen bildirim de üstte görünsün
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Duyurular ve siparişler',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    lightColor: '#12B8B0',
  });
}

/** İzin ister, cihaz kodunu alır ve Supabase'e kaydeder. Başarılıysa kodu döndürür. */
export async function registerForPush(): Promise<string | null> {
  if (!supabase || !Device.isDevice) return null;
  try {
    await ensureChannel();
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;
    const { data: token } = await Notifications.getDevicePushTokenAsync();
    if (typeof token !== 'string') return null;
    const prefs = await loadPrefs();
    let { error } = await supabase.rpc('register_push_token', {
      p_token: token,
      p_platform: Platform.OS,
      p_prefs: prefsJson(prefs),
      p_district: prefs.district,
      p_neighborhood: prefs.neighborhood,
    });
    // Sunucu henüz eski sürümdeyse tercihsiz kaydet
    if (error) ({ error } = await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS }));
    if (error) return null;
    await AsyncStorage.setItem(TOKEN_KEY, token).catch(() => {});
    return token;
  } catch {
    // Firebase yapılandırılmamış ya da cihaz desteklemiyor
    return null;
  }
}

export async function unregisterPush() {
  if (!supabase) return;
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (!token) return;
    await supabase.rpc('unregister_push_token', { p_token: token });
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {}
}

const openLink = (response: Notifications.NotificationResponse | null) => {
  const link = response?.notification.request.content.data?.link;
  if (typeof link === 'string' && link.startsWith('/')) {
    // Uygulama yeni açılıyorsa yönlendirme hazır olana kadar kısa bekle
    setTimeout(() => router.push(link as never), 300);
  }
};

/**
 * Kök bileşende bir kez kullanılır: bildirim açıksa cihazı kaydeder (giriş/çıkışta
 * kaydı hesaba bağlar), kapalıysa kaydı siler ve bildirime dokununca ilgili ekranı açar.
 */
export function usePushNotifications({ enabled, ready, userId }: { enabled: boolean; ready: boolean; userId?: string }) {
  const handledInitial = useRef(false);

  useEffect(() => {
    if (!ready) return;
    if (enabled) registerForPush();
    else unregisterPush();
  }, [enabled, ready, userId]);

  useEffect(() => {
    // Cihaz kodu yenilenirse tekrar kaydet
    const tokenSub = Notifications.addPushTokenListener(() => {
      if (enabled) registerForPush();
    });
    return () => tokenSub.remove();
  }, [enabled]);

  useEffect(() => {
    if (!handledInitial.current) {
      handledInitial.current = true;
      openLink(Notifications.getLastNotificationResponse());
    }
    const sub = Notifications.addNotificationResponseReceivedListener(openLink);
    return () => sub.remove();
  }, []);
}
