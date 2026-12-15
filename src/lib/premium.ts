import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import type { Purchase } from 'expo-iap';
import * as api from './api';

/**
 * Google Play yıllık abonelikleri. Ürünler Play Console > Para kazanma > Abonelikler altında
 * bu kimliklerle oluşturulmalı (yıllık temel plan). Fiyatlar Play Console'da belirlenir:
 *   reklamsiz_yillik → 149,99 TL / yıl  (reklamsız kullanım; Google Play hesabına bağlı)
 *   kurumsal_yillik  → 500 TL / yıl  (kurumsal hesap; sunucuda doğrulanır, Ordu Cepte hesabına bağlı)
 */
export const AD_FREE_PRODUCT = 'reklamsiz_yillik';
export const CORPORATE_PRODUCT = 'kurumsal_yillik';
export const FALLBACK_PRICE = '149,99 TL / yıl';
export const CORPORATE_FALLBACK_PRICE = '500 TL / yıl';

export const IAP_SUPPORTED = Platform.OS === 'android';

const CACHE_KEY = 'oc.adFree';

type Offer = { price: string; token: string };

type State = {
  adFree: boolean;
  adOffer: Offer | null;
  corpOffer: Offer | null;
  busy: boolean;
  message: string;
  /** kurumsal üyelik doğrulandı → profil yenilenmeli */
  corporateVersion: number;
};

let state: State = { adFree: false, adOffer: null, corpOffer: null, busy: false, message: '', corporateVersion: 0 };
const subs = new Set<(s: State) => void>();
const set = (p: Partial<State>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f(state));
};

let started = false;
let iap: typeof import('expo-iap') | null = null;

const isActive = (id: string) => (p: Purchase) => p.productId === id && p.purchaseState === 'purchased';

async function saveAdFree(on: boolean) {
  set({ adFree: on });
  try {
    await AsyncStorage.setItem(CACHE_KEY, on ? '1' : '0');
  } catch {}
}

async function finish(p: Purchase) {
  try {
    // Onaylanmayan abonelikleri Google 3 gün içinde iade eder
    await iap?.finishTransaction({ purchase: p, isConsumable: false });
  } catch {}
}

/** Kurumsal satın almayı sunucuda doğrular; ancak doğrulanınca onaylar. */
async function activateCorporate(p: Purchase, silent = false) {
  const token = p.purchaseToken;
  if (!token) return;
  const r = await api.verifyStorePurchase(CORPORATE_PRODUCT, token).catch(() => ({ ok: false, retry: true }));
  if (r.ok) {
    await finish(p);
    set({ busy: false, message: silent ? state.message : 'Kurumsal üyeliğin başladı. Hesabın artık kurumsal.', corporateVersion: state.corporateVersion + 1 });
  } else if (!silent) {
    set({
      busy: false,
      message: r.retry
        ? 'Ödemen alındı, doğrulanıyor. Hesabın kısa süre içinde kurumsal olacak; uygulamayı yeniden açtığında tekrar denenir.'
        : 'Satın alma doğrulanamadı. Sorun sürerse bize yaz.',
    });
  }
}

/** Reklamsız aboneliği (giriş yapılmışsa) sunucuda kayda geçirir; sonuç beklenmez, hata yutulur. */
function recordAdFree(p: Purchase | undefined) {
  if (p?.purchaseToken) void api.verifyStorePurchase(AD_FREE_PRODUCT, p.purchaseToken).catch(() => {});
}

async function handlePurchase(p: Purchase) {
  if (p.productId !== AD_FREE_PRODUCT && p.productId !== CORPORATE_PRODUCT) return;
  if (p.purchaseState === 'pending') {
    set({ busy: false, message: 'Ödemen onay bekliyor. Onaylanınca kendiliğinden etkinleşir.' });
    return;
  }
  if (p.purchaseState !== 'purchased') return;
  if (p.productId === CORPORATE_PRODUCT) return activateCorporate(p);
  await finish(p);
  await saveAdFree(true);
  recordAdFree(p);
  set({ busy: false, message: 'Teşekkürler! Reklamlar kaldırıldı.' });
}

const offerOf = (products: unknown[], id: string): Offer | null => {
  const sub = (products as { id: string; subscriptionOffers?: { displayPrice: string; offerTokenAndroid?: string | null }[] }[]).find(
    (x) => x.id === id,
  );
  const o = sub?.subscriptionOffers?.find((x) => x.offerTokenAndroid);
  return o?.offerTokenAndroid ? { price: `${o.displayPrice} / yıl`, token: o.offerTokenAndroid } : null;
};

/** Uygulama açılışında bir kez: önbelleği yükler, mağazadan doğrular, fiyatları çeker. */
export async function startPremium() {
  if (started) return;
  started = true;
  try {
    if ((await AsyncStorage.getItem(CACHE_KEY)) === '1') set({ adFree: true });
  } catch {}
  if (!IAP_SUPPORTED) return;
  try {
    iap = await import('expo-iap');
    await iap.initConnection();
    iap.purchaseUpdatedListener((p) => void handlePurchase(p));
    iap.purchaseErrorListener((e) => {
      const cancelled = String(e?.code) === 'user-cancelled';
      set({ busy: false, message: cancelled ? '' : 'Satın alma tamamlanamadı. Biraz sonra tekrar dene.' });
    });

    // Abonelikler hâlâ aktif mi? (iptal edilip süresi dolanlar listede çıkmaz)
    const owned = await iap.getAvailablePurchases();
    const ad = owned.find(isActive(AD_FREE_PRODUCT));
    await saveAdFree(!!ad);
    if (ad && !(ad as { isAcknowledgedAndroid?: boolean | null }).isAcknowledgedAndroid) void finish(ad);
    recordAdFree(ad);
    // Kurumsal abonelik varsa sunucuda yeniden doğrula (yenilenen yılın bitiş tarihi de böyle güncellenir)
    const corp = owned.find(isActive(CORPORATE_PRODUCT));
    if (corp) void activateCorporate(corp, true);

    const products = (await iap.fetchProducts({ skus: [AD_FREE_PRODUCT, CORPORATE_PRODUCT], type: 'subs' })) ?? [];
    set({ adOffer: offerOf(products, AD_FREE_PRODUCT), corpOffer: offerOf(products, CORPORATE_PRODUCT) });
  } catch {
    // Google Play yoksa ya da uygulama Play'den yüklenmediyse satın alma kapalı kalır
  }
}

async function buy(id: string, offer: Offer | null) {
  if (!iap || !offer) {
    set({ message: 'Satın alma şu an kullanılamıyor. Uygulama Google Play’den yüklendiğinde açılır.' });
    return;
  }
  set({ busy: true, message: '' });
  try {
    await iap.requestPurchase({
      type: 'subs',
      request: { google: { skus: [id], subscriptionOffers: [{ sku: id, offerToken: offer.token }] } },
    });
    // Sonuç purchaseUpdatedListener / purchaseErrorListener ile gelir
  } catch {
    set({ busy: false, message: 'Satın alma başlatılamadı. Biraz sonra tekrar dene.' });
  }
}

export const buyAdFree = () => buy(AD_FREE_PRODUCT, state.adOffer);
export const buyCorporate = () => buy(CORPORATE_PRODUCT, state.corpOffer);

export async function restorePurchases() {
  if (!iap) {
    set({ message: 'Geri yükleme şu an kullanılamıyor.' });
    return;
  }
  set({ busy: true, message: '' });
  try {
    const owned = await iap.getAvailablePurchases();
    const ad = owned.find(isActive(AD_FREE_PRODUCT));
    const corp = owned.find(isActive(CORPORATE_PRODUCT));
    await saveAdFree(!!ad);
    if (corp) await activateCorporate(corp);
    else set({ busy: false, message: ad ? 'Aboneliğin bulundu, reklamlar kaldırıldı.' : 'Bu Google hesabında aktif bir abonelik bulunamadı.' });
  } catch {
    set({ busy: false, message: 'Geri yükleme yapılamadı. İnternet bağlantını kontrol et.' });
  }
}

export async function manageSubscription(id: string) {
  try {
    await iap?.deepLinkToSubscriptions({ skuAndroid: id });
  } catch {}
}

export function clearPremiumMessage() {
  set({ message: '' });
}

export function usePremium() {
  const [s, setS] = useState(state);
  useEffect(() => {
    subs.add(setS);
    setS(state);
    return () => {
      subs.delete(setS);
    };
  }, []);
  return s;
}
