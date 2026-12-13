import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import mobileAds, { AdsConsent, TestIds } from 'react-native-google-mobile-ads';

/**
 * AdMob reklamları (yalnızca Android; iOS için AdMob'da henüz uygulama yok).
 * Uygulama kimliği app.json > plugins > react-native-google-mobile-ads içinde.
 * Geliştirme sırasında Google'ın test reklamları gösterilir; kendi reklamına tıklamak hesabı riske atar.
 */
export const ADS_ENABLED = Platform.OS === 'android';

const UNITS = {
  home: 'ca-app-pub-8120873568118403/7127244490', // Ana sayfa banner
  detail: 'ca-app-pub-8120873568118403/9285010687', // Detay banner
  list: 'ca-app-pub-8120873568118403/9013227146', // Liste banner
} as const;

export type AdSlot = keyof typeof UNITS;

export const adUnit = (slot: AdSlot) => (__DEV__ ? TestIds.ADAPTIVE_BANNER : UNITS[slot]);

let ready: Promise<boolean> | null = null;

/** Gerekirse (AB kullanıcıları) izin formunu gösterir, sonra reklam SDK'sını başlatır. Bir kez çalışır. */
export function initAds(): Promise<boolean> {
  if (!ADS_ENABLED) return Promise.resolve(false);
  if (!ready) {
    ready = (async () => {
      let canRequest = true;
      try {
        canRequest = (await AdsConsent.gatherConsent()).canRequestAds;
      } catch {
        // İzin bilgisi alınamadıysa son bilinen duruma bak
        try {
          canRequest = (await AdsConsent.getConsentInfo()).canRequestAds;
        } catch {
          canRequest = true;
        }
      }
      if (!canRequest) return false;
      await mobileAds().initialize();
      return true;
    })().catch(() => false);
  }
  return ready;
}

export function useAdsReady() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    initAds().then((v) => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, []);
  return ok;
}
