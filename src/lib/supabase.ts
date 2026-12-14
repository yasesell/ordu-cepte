import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/**
 * Anahtarlar .env dosyasından gelir (bkz. .env.example):
 *   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
 *   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
 * Anahtar yoksa uygulama örnek verilerle (çevrimdışı modda) çalışır.
 * "anon" anahtarı uygulamada bulunabilir; verileri koruyan şey veritabanındaki RLS kurallarıdır.
 * service_role anahtarını ASLA uygulamaya koyma.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const BACKEND_ENABLED = /^https:\/\/.+/.test(url) && anonKey.length > 20;

export const supabase: SupabaseClient | null = BACKEND_ENABLED
  ? createClient(url, anonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

// Uygulama ön plandayken oturum yenilemesi çalışsın
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Supabase hatalarını kullanıcıya gösterilecek Türkçe metne çevirir */
export function errorText(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (msg.startsWith('Google girişi')) return msg;
  if (/network|fetch/i.test(msg)) return 'İnternet bağlantını kontrol et.';
  if (/rate limit|too many/i.test(msg)) return 'Çok fazla deneme yaptın, biraz sonra tekrar dene.';
  // Google kimlik kodu (id_token) hataları: ayrıntıyı göster ki sorun bulunabilsin
  if (/id_token|id token|audience|nonce|DEVELOPER_ERROR|^10:|\b10\b.*google/i.test(msg)) return `Google girişi başarısız: ${msg}`;
  if (/expired|invalid.*(otp|token)/i.test(msg)) return 'Kod hatalı veya süresi dolmuş.';
  if (/provider is not enabled|unsupported provider/i.test(msg)) return 'Google ile giriş henüz açılmadı. Şimdilik e-posta ile giriş yap.';
  if (/row-level security/i.test(msg)) return 'Bu işlem için yetkin yok.';
  return msg;
}
