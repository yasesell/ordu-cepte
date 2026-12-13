import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import type { Purchase } from 'expo-iap';

/**
 * Reklamsız kullanım: Google Play'de yıllık abonelik.
 * Ürün Play Console > Para kazanma > Abonelikler altında bu kimlikle oluşturulmalı
 * (yıllık temel plan, fiyat 50 TL). Fiyat uygulamada değil, Play Console'da belirlenir.
 */
export const AD_FREE_PRODUCT = 'reklamsiz_yillik';
export const FALLBACK_PRICE = '50 TL / yıl';

export const IAP_SUPPORTED = Platform.OS === 'android';

const CACHE_KEY = 'oc.adFree';

type State = {
  adFree: boolean;
  price: string | null;
  offerToken: string | null;
  available: boolean; // ürün mağazadan alınabildi mi
  busy: boolean;
  message: string;
};

let state: State = { adFree: false, price: null, offerToken: null, available: false, busy: false, message: '' };
const subs = new Set<(s: State) => void>();
const set = (p: Partial<State>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f(state));
};

let started = false;
let iap: typeof import('expo-iap') | null = null;

const isAdFreePurchase = (p: Purchase) => p.productId === AD_FREE_PRODUCT && p.purchaseState === 'purchased';

async function saveAdFree(on: boolean) {
  set({ adFree: on });
  try {
    await AsyncStorage.setItem(CACHE_KEY, on ? '1' : '0');
  } catch {}
}

async function handlePurchase(p: Purchase) {
  if (!iap || p.productId !== AD_FREE_PRODUCT) return;
  if (p.purchaseState === 'pending') {
    set({ busy: false, message: 'Ödemen onay bekliyor. Onaylanınca reklamlar kendiliğinden kalkar.' });
    return;
  }
  if (p.purchaseState !== 'purchased') return;
  try {
    // Onaylanmayan abonelikler Google tarafından 3 gün içinde iade edilir
    await iap.finishTransaction({ purchase: p, isConsumable: false });
  } catch {}
  await saveAdFree(true);
  set({ busy: false, message: 'Teşekkürler! Reklamlar kaldırıldı.' });
}

/** Uygulama açılışında bir kez: önbellekteki durumu yükler, mağazadan doğrular, fiyatı çeker. */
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

    // Aboneliği hâlâ aktif mi? (iptal edilip süresi dolanlar listede çıkmaz)
    const owned = await iap.getAvailablePurchases();
    const active = owned.find(isAdFreePurchase);
    await saveAdFree(!!active);
    if (active && !(active as { isAcknowledgedAndroid?: boolean | null }).isAcknowledgedAndroid) void handlePurchase(active);

    const products = (await iap.fetchProducts({ skus: [AD_FREE_PRODUCT], type: 'subs' })) ?? [];
    const sub = products.find((x) => x.id === AD_FREE_PRODUCT) as
      | { subscriptionOffers?: { displayPrice: string; offerTokenAndroid?: string | null }[]; displayPrice?: string }
      | undefined;
    const offer = sub?.subscriptionOffers?.find((o) => o.offerTokenAndroid);
    if (sub && offer?.offerTokenAndroid) {
      set({ available: true, price: `${offer.displayPrice} / yıl`, offerToken: offer.offerTokenAndroid });
    }
  } catch {
    // Google Play yoksa ya da uygulama Play'den yüklenmediyse satın alma kapalı kalır
  }
}

export async function buyAdFree() {
  if (!iap || !state.available || !state.offerToken) {
    set({ message: 'Satın alma şu an kullanılamıyor. Uygulama Google Play’den yüklendiğinde açılır.' });
    return;
  }
  set({ busy: true, message: '' });
  try {
    await iap.requestPurchase({
      type: 'subs',
      request: { google: { skus: [AD_FREE_PRODUCT], subscriptionOffers: [{ sku: AD_FREE_PRODUCT, offerToken: state.offerToken }] } },
    });
    // Sonuç purchaseUpdatedListener / purchaseErrorListener ile gelir
  } catch {
    set({ busy: false, message: 'Satın alma başlatılamadı. Biraz sonra tekrar dene.' });
  }
}

export async function restoreAdFree() {
  if (!iap) {
    set({ message: 'Geri yükleme şu an kullanılamıyor.' });
    return;
  }
  set({ busy: true, message: '' });
  try {
    const owned = await iap.getAvailablePurchases();
    const active = owned.find(isAdFreePurchase);
    await saveAdFree(!!active);
    set({ busy: false, message: active ? 'Aboneliğin bulundu, reklamlar kaldırıldı.' : 'Bu Google hesabında aktif bir reklamsız abonelik bulunamadı.' });
  } catch {
    set({ busy: false, message: 'Geri yükleme yapılamadı. İnternet bağlantını kontrol et.' });
  }
}

export async function manageAdFree() {
  try {
    await iap?.deepLinkToSubscriptions({ skuAndroid: AD_FREE_PRODUCT });
  } catch {}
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
