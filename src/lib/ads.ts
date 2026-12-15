import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import mobileAds, { AdEventType, AdsConsent, InterstitialAd, TestIds } from 'react-native-google-mobile-ads';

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

const INTERSTITIAL = 'ca-app-pub-8120873568118403/8152691177'; // Geçiş: detaydan dönüş

/** Hiç reklam gösterilmeyen modüller (acil durum ve yas) */
export const NO_ADS = new Set(['acil', 'kan', 'vefat']);
/** Geçiş reklamı gösterilmeyen modüller (sağlık ve acil bilgi) */
const NO_INTERSTITIAL = new Set([...NO_ADS, 'hastane', 'eczane', 'kesinti', 'duyuru']);

export const adsAllowed = (moduleId?: string) => !moduleId || !NO_ADS.has(moduleId);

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

// ---- Geçiş reklamı ----
// Kurallar: en az 4 detay görüntülemesinde bir, iki gösterim arası en az 4 dakika,
// uygulama açıldıktan sonraki ilk 90 saniyede hiç; yalnızca detaydan geri dönerken.
const EVERY = 4;
const GAP_MS = 4 * 60_000;
const WARMUP_MS = 90_000;
const startedAt = Date.now();
let inter: InterstitialAd | null = null;
let interLoaded = false;
let views = 0;
let lastShown = 0;

function ensureInterstitial() {
  if (inter) return;
  inter = InterstitialAd.createForAdRequest(__DEV__ ? TestIds.INTERSTITIAL : INTERSTITIAL);
  inter.addAdEventListener(AdEventType.LOADED, () => {
    interLoaded = true;
  });
  inter.addAdEventListener(AdEventType.CLOSED, () => {
    interLoaded = false;
    inter?.load();
  });
  inter.addAdEventListener(AdEventType.ERROR, () => {
    interLoaded = false;
    setTimeout(() => inter?.load(), 120_000);
  });
  inter.load();
}

/** Detay ekranı açıldığında: reklamı arka planda hazırlar. */
export function prepareInterstitial(eligible: boolean) {
  if (!ADS_ENABLED || !eligible) return;
  initAds().then((ok) => ok && ensureInterstitial());
}

/** Detay ekranından çıkarken: kurallar uygunsa geçiş reklamını gösterir. */
export function maybeShowInterstitial(moduleId: string | undefined, eligible: boolean) {
  if (!ADS_ENABLED || !eligible || !moduleId || NO_INTERSTITIAL.has(moduleId)) return;
  views += 1;
  const now = Date.now();
  if (views < EVERY || now - lastShown < GAP_MS || now - startedAt < WARMUP_MS || !interLoaded || !inter) return;
  views = 0;
  lastShown = now;
  interLoaded = false;
  const ad = inter;
  setTimeout(() => ad.show().catch(() => {}), 350);
}
