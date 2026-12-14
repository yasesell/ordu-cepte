import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { router } from 'expo-router';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import { BUS_LINES, ITEMS, NOTIFICATIONS, SHOPS, type BusLine, type Item, type MenuItem, type Shop } from '../data/items';
import * as api from './api';
import { dutyToItems, fetchDuty } from './duty';
import { usePrefs } from './prefs';
import { BACKEND_ENABLED, supabase } from './supabase';
import { dark, light, type Palette } from './theme';

export type CartLine = { item: MenuItem; qty: number };
export type OrderStatus = 'Hazırlanıyor' | 'Yolda' | 'Teslim edildi' | 'İptal';
export type Order = {
  id: string;
  code: string;
  type: 'sofra' | 'cicek';
  shopId: string;
  shopName: string;
  items: { name: string; price: number; qty: number }[];
  total: number;
  discount: number;
  address: string;
  note?: string;
  status: OrderStatus;
  createdAt: number;
  userId?: string;
  /** Kurye konumu (yalnızca "Yolda" iken) */
  courier?: { lat: number; lng: number; at: number };
  statusAt?: number;
};
export type Account = { name: string; type: 'Bireysel' | 'Kurumsal' };
export type AppShop = Shop & { ownerId?: string };

/** Telefonda saklanan veriler. Backend kapalıyken ilan/sipariş/favoriler de burada tutulur. */
type Local = {
  themeMode: 'dark' | 'light' | 'system';
  notificationsOn: boolean;
  favorites: string[];
  myItems: Item[];
  orders: Order[];
  account: Account;
  accounts: Account[];
  /** Zil ekranının en son açıldığı an (okunmamış sayısı için) */
  seenNotificationsAt: number;
};

const DEFAULTS: Local = {
  themeMode: 'dark',
  notificationsOn: true,
  favorites: [],
  myItems: [],
  orders: [],
  account: { name: 'Misafir', type: 'Bireysel' },
  accounts: [
    { name: 'Misafir', type: 'Bireysel' },
    { name: 'İşletmem', type: 'Kurumsal' },
  ],
  seenNotificationsAt: 0,
};

/** Çevrimdışı modda gösterilen örnek bildirimler */
const SAMPLE_NOTIFICATIONS: api.AppNotification[] = NOTIFICATIONS.map((n, i) => ({
  id: n.id,
  title: n.title,
  body: n.body,
  icon: n.icon,
  color: n.color,
  link: null,
  created_at: new Date(Date.now() - (i + 1) * 3600_000).toISOString(),
}));

const KEY = 'ordu-cepte:v1';
const DELIVERY = 25;

type Ctx = {
  ready: boolean;
  backend: boolean;
  colors: Palette;
  isDark: boolean;
  themeMode: Local['themeMode'];
  setThemeMode: (m: Local['themeMode']) => void;
  notificationsOn: boolean;
  setNotificationsOn: (v: boolean) => void;

  // hesap
  user: { id: string; email?: string } | null;
  signedIn: boolean;
  account: Account;
  accounts: Account[];
  switchAccount: (a: Account) => void;
  /** Kurumsal üyeliğin bitiş tarihi (ISO) */
  corporateUntil: string | null;
  refreshProfile: () => Promise<void>;
  updateAccountName: (name: string) => Promise<void>;
  /** Giriş gerektiren işlemlerden önce çağrılır; giriş yoksa giriş ekranını açar */
  requireLogin: () => boolean;
  logout: () => Promise<void>;
  clearLocalData: () => Promise<void>;

  // içerik
  listings: Item[];
  listingsLoading: boolean;
  refreshListings: () => Promise<void>;
  /** Otobüs hatları (sunucudan; bağlantı yoksa yerel liste) */
  busLines: BusLine[];
  /** Nöbetçi eczanelerin gösterildiği ilçe */
  dutyDistrict: string;
  refreshDuty: (force?: boolean) => Promise<void>;
  myItems: Item[];
  addMyItem: (it: Omit<Item, 'id' | 'mine' | 'createdAt'>) => Promise<Item>;
  removeMyItem: (id: string) => Promise<void>;
  favorites: string[];
  toggleFavorite: (id: string) => void;

  // sipariş
  shops: AppShop[];
  myShops: AppShop[];
  orders: Order[];
  refreshOrders: () => Promise<void>;
  cartShop: Shop | null;
  cart: CartLine[];
  addToCart: (shop: Shop, item: MenuItem) => void;
  decFromCart: (itemId: string) => void;
  clearCart: () => void;
  placeOrder: (address: string, note?: string, promo?: string) => Promise<Order>;
  setOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;

  // bildirimler ve yönetim
  notifications: api.AppNotification[];
  unreadCount: number;
  seenAt: number;
  markNotificationsSeen: () => void;
  refreshNotifications: () => Promise<void>;
  isAdmin: boolean;
};

const AppContext = createContext<Ctx | null>(null);

export const fromDbOrder = (o: api.DbOrder): Order => ({
  id: o.id,
  code: o.code,
  type: o.type,
  shopId: o.shop_id,
  shopName: o.shopName,
  items: o.items,
  total: o.total,
  discount: o.discount,
  address: o.address,
  note: o.note ?? undefined,
  status: o.status,
  createdAt: new Date(o.created_at).getTime(),
  userId: o.user_id,
  courier:
    o.courier_lat != null && o.courier_lng != null && o.courier_at
      ? { lat: o.courier_lat, lng: o.courier_lng, at: new Date(o.courier_at).getTime() }
      : undefined,
  statusAt: o.status_at ? new Date(o.status_at).getTime() : undefined,
});

/**
 * Yönetici bugünün nöbet listesini girdiyse eczanelerin "Nöbetçi" durumu ondan gelir.
 * Liste girilmemişse kayıtlardaki durum aynen kalır.
 */
function applyDuty(items: Item[], dutyIds: string[]): Item[] {
  if (dutyIds.length === 0) return items;
  const duty = new Set(dutyIds);
  return items.map((it) => {
    if (it.moduleId !== 'eczane') return it;
    if (duty.has(it.id)) return { ...it, category: 'Nöbetçi', badge: 'NÖBETÇİ', badgeColor: '#E05A6D' };
    return it.category === 'Nöbetçi' ? { ...it, category: 'Açık', badge: undefined, badgeColor: undefined } : it;
  });
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [local, setLocal] = useState<Local>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartShop, setCartShop] = useState<Shop | null>(null);

  // backend durumu
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<api.Profile | null>(null);
  const [remoteListings, setRemoteListings] = useState<Item[]>(BACKEND_ENABLED ? [] : ITEMS);
  const [listingsLoading, setListingsLoading] = useState(BACKEND_ENABLED);
  const [remoteFavs, setRemoteFavs] = useState<string[]>([]);
  const [remoteOrders, setRemoteOrders] = useState<Order[]>([]);
  const [remoteShops, setRemoteShops] = useState<AppShop[]>(BACKEND_ENABLED ? [] : SHOPS);
  const [busLines, setBusLines] = useState<BusLine[]>(BUS_LINES);
  // Eczacı Odası'nın nöbet listesi (seçili ilçe, yoksa Altınordu)
  const { district } = usePrefs();
  const dutyDistrict = district ?? 'Altınordu';
  const [liveDuty, setLiveDuty] = useState<Item[]>([]);
  const refreshDuty = useCallback(
    async (force = false) => {
      try {
        const { list } = await fetchDuty(dutyDistrict, force);
        setLiveDuty(dutyToItems(dutyDistrict, list));
      } catch {
        // site açılmazsa kayıtlardaki ya da yöneticinin girdiği nöbet bilgisi kalır
      }
    },
    [dutyDistrict],
  );
  useEffect(() => {
    void refreshDuty();
    const t = setInterval(() => void refreshDuty(), 30 * 60 * 1000);
    return () => clearInterval(t);
  }, [refreshDuty]);
  const [remoteNotifs, setRemoteNotifs] = useState<api.AppNotification[]>([]);
  const userId = session?.user.id;
  const userIdRef = useRef<string | undefined>(undefined);
  userIdRef.current = userId;

  // ---- yerel veriyi yükle / kaydet ----
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setLocal({ ...DEFAULTS, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(local)).catch(() => {});
  }, [local, ready]);
  const patch = useCallback((p: Partial<Local> | ((s: Local) => Partial<Local>)) => {
    setLocal((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) }));
  }, []);

  // ---- backend: oturum ----
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const refreshListings = useCallback(async () => {
    if (!BACKEND_ENABLED) return;
    setListingsLoading(true);
    try {
      const [l, sh, duty, bus] = await Promise.all([
        api.fetchListings(userIdRef.current),
        api.fetchShops(),
        api.fetchDutyListingIds().catch(() => [] as string[]),
        api.fetchBusLines().catch(() => null),
      ]);
      if (bus && bus.length) setBusLines(bus);
      setRemoteListings(applyDuty(l, duty));
      setRemoteShops(sh);
    } catch {
      // bağlantı yoksa son liste kalır
    } finally {
      setListingsLoading(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!BACKEND_ENABLED || !userIdRef.current) return;
    try {
      setRemoteOrders((await api.fetchOrders()).map(fromDbOrder));
    } catch {}
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!BACKEND_ENABLED) return;
    try {
      setRemoteNotifs(await api.fetchNotifications());
    } catch {}
  }, []);

  // herkese açık veriler (bildirimler canlı gelir)
  useEffect(() => {
    if (!BACKEND_ENABLED) return;
    api.fetchShops().then(setRemoteShops).catch(() => {});
    refreshNotifications();
    return api.subscribeNotifications(refreshNotifications);
  }, [refreshNotifications]);

  // giriş/çıkışta kişisel veriler
  useEffect(() => {
    if (!BACKEND_ENABLED) return;
    refreshListings();
    if (!userId) {
      setProfile(null);
      setRemoteFavs([]);
      setRemoteOrders([]);
      return;
    }
    // Önce telefondaki son profil (yönetici menüsü vb. anında görünsün), sonra sunucudan güncel hâli
    const profileKey = `oc.profile.${userId}`;
    AsyncStorage.getItem(profileKey)
      .then((raw) => raw && setProfile((p) => p ?? (JSON.parse(raw) as api.Profile)))
      .catch(() => {});
    const loadProfile = () =>
      api.fetchProfile(userId).then((p) => {
        setProfile(p);
        if (p) AsyncStorage.setItem(profileKey, JSON.stringify(p)).catch(() => {});
      });
    loadProfile().catch(() => {});
    api
      .syncAccountType()
      .then(loadProfile)
      .catch(() => {});
    api.fetchFavorites().then(setRemoteFavs).catch(() => {});
    refreshOrders();
    const unsub = api.subscribeOrders(refreshOrders);
    return unsub;
  }, [userId, refreshListings, refreshOrders]);

  const isDark = local.themeMode === 'system' ? system !== 'light' : local.themeMode === 'dark';

  const addToCart = useCallback(
    (shop: Shop, item: MenuItem) => {
      if (cartShop?.id !== shop.id) {
        // Farklı işletmeden ürün eklenince sepet sıfırlanır
        setCartShop(shop);
        setCart([{ item, qty: 1 }]);
        return;
      }
      setCart((c) => {
        const ex = c.find((l) => l.item.id === item.id);
        if (ex) return c.map((l) => (l.item.id === item.id ? { ...l, qty: l.qty + 1 } : l));
        return [...c, { item, qty: 1 }];
      });
    },
    [cartShop],
  );

  const value = useMemo<Ctx>(() => {
    const backend = BACKEND_ENABLED;
    const user = session ? { id: session.user.id, email: session.user.email } : null;

    const baseListings = backend ? remoteListings : [...local.myItems, ...ITEMS];
    // Canlı nöbet listesi geldiyse eczanelerin elle girilmiş "Nöbetçi" durumu yerine o geçerli olur
    const listings = liveDuty.length
      ? [
          ...liveDuty,
          ...baseListings
            .filter((i) => !(i.moduleId === 'eczane' && liveDuty.some((d) => d.title === i.title)))
            .map((i) =>
              i.moduleId === 'eczane' && i.category === 'Nöbetçi' ? { ...i, category: 'Açık', badge: undefined, badgeColor: undefined } : i,
            ),
        ]
      : baseListings;
    const myItems = backend ? remoteListings.filter((i) => i.mine) : local.myItems;
    const favorites = backend ? remoteFavs : local.favorites;
    const orders = backend ? remoteOrders.filter((o) => o.userId === user?.id) : local.orders;
    const shops = backend ? remoteShops : SHOPS;
    const myShops = backend && user ? remoteShops.filter((s) => s.ownerId === user.id) : [];
    const notifications = backend ? remoteNotifs : SAMPLE_NOTIFICATIONS;
    const unreadCount = notifications.filter((n) => new Date(n.created_at).getTime() > local.seenNotificationsAt).length;

    const account: Account = backend
      ? { name: profile?.name ?? (user ? user.email?.split('@')[0] ?? 'Üye' : 'Misafir'), type: profile?.account_type ?? 'Bireysel' }
      : local.account;

    const requireLogin = () => {
      if (!backend || user) return true;
      router.push('/giris');
      return false;
    };

    return {
      ready,
      backend,
      colors: isDark ? dark : light,
      isDark,
      themeMode: local.themeMode,
      setThemeMode: (themeMode) => patch({ themeMode }),
      notificationsOn: local.notificationsOn,
      setNotificationsOn: (notificationsOn) => patch({ notificationsOn }),

      user,
      signedIn: !backend || !!user,
      account,
      accounts: backend ? [account] : local.accounts,
      switchAccount: (a) => {
        if (!backend) return patch({ account: a });
        if (!user) return void router.push('/giris');
        // Backend'de "hesap değiştir" bireysel/kurumsal profili arasında geçiş yapar
        const next = account.type === 'Bireysel' ? 'Kurumsal' : 'Bireysel';
        api
          .setAccountType(next)
          .then((t) => setProfile((p) => (p ? { ...p, account_type: t } : p)))
          .catch(() => {
            // Kurumsal üyeliği yoksa üyelik sayfasına yönlendir
            if (next === 'Kurumsal') router.push('/kurumsal' as never);
          });
      },
      updateAccountName: async (name) => {
        if (!backend) {
          patch((s) => ({
            account: { ...s.account, name },
            accounts: s.accounts.map((a) => (a.type === s.account.type && a.name === s.account.name ? { ...a, name } : a)),
          }));
          return;
        }
        if (!user) throw new Error('Giriş yapmalısın');
        await api.updateProfile(user.id, { name });
        setProfile((p) => (p ? { ...p, name } : p));
      },
      requireLogin,
      logout: async () => {
        setCart([]);
        setCartShop(null);
        if (backend) await api.signOut();
        else patch({ account: DEFAULTS.account });
      },
      clearLocalData: async () => {
        setLocal({ ...DEFAULTS, themeMode: local.themeMode });
        setCart([]);
        setCartShop(null);
        if (backend) await api.signOut();
      },

      listings,
      listingsLoading,
      refreshListings,
      busLines,
      dutyDistrict,
      refreshDuty,
      myItems,
      addMyItem: async (it) => {
        if (backend) {
          if (!user) throw new Error('Giriş yapmalısın');
          const item = await api.createListing(user.id, it);
          setRemoteListings((l) => [item, ...l]);
          return item;
        }
        const item: Item = { ...it, id: `mine-${Date.now()}`, mine: true, createdAt: Date.now(), date: 'Az önce' };
        patch((s) => ({ myItems: [item, ...s.myItems] }));
        return item;
      },
      removeMyItem: async (id) => {
        if (backend) {
          await api.deleteListing(id);
          setRemoteListings((l) => l.filter((i) => i.id !== id));
          return;
        }
        patch((s) => ({ myItems: s.myItems.filter((i) => i.id !== id) }));
      },
      favorites,
      toggleFavorite: (id) => {
        const on = !favorites.includes(id);
        if (!backend) {
          patch((s) => ({ favorites: on ? [...s.favorites, id] : s.favorites.filter((f) => f !== id) }));
          return;
        }
        if (!requireLogin() || !user) return;
        setRemoteFavs((f) => (on ? [...f, id] : f.filter((x) => x !== id)));
        api.setFavorite(user.id, id, on).catch(() => setRemoteFavs((f) => (on ? f.filter((x) => x !== id) : [...f, id])));
      },

      shops,
      myShops,
      orders,
      refreshOrders,
      cart,
      cartShop,
      addToCart,
      decFromCart: (itemId) =>
        setCart((c) => c.map((l) => (l.item.id === itemId ? { ...l, qty: l.qty - 1 } : l)).filter((l) => l.qty > 0)),
      clearCart: () => {
        setCart([]);
        setCartShop(null);
      },
      placeOrder: async (address, note, promo) => {
        if (!cartShop || cart.length === 0) throw new Error('Sepet boş');
        const subtotal = cart.reduce((t, l) => t + l.item.price * l.qty, 0);
        let order: Order;
        if (backend) {
          if (!user) throw new Error('Giriş yapmalısın');
          // Fiyatı sunucu hesaplar; uygulama yalnızca ürün ve adet gönderir
          const res = await api.placeOrderRpc(cartShop.id, cart.map((l) => ({ id: l.item.id, qty: l.qty })), address, note, promo);
          order = {
            id: res.id,
            code: res.code,
            type: cartShop.type,
            shopId: cartShop.id,
            shopName: cartShop.name,
            items: cart.map((l) => ({ name: l.item.name, price: l.item.price, qty: l.qty })),
            total: res.total,
            discount: subtotal + DELIVERY - res.total,
            address,
            note,
            status: 'Hazırlanıyor',
            createdAt: Date.now(),
            userId: user.id,
          };
          setRemoteOrders((o) => [order, ...o]);
        } else {
          const firstSofra = cartShop.type === 'sofra' && !local.orders.some((o) => o.type === 'sofra');
          const discount = firstSofra && promo?.trim().toUpperCase() === 'ILKSOFRA' ? 100 : 0;
          order = {
            id: `${Date.now()}`,
            code: Date.now().toString(36).slice(-6).toUpperCase(),
            type: cartShop.type,
            shopId: cartShop.id,
            shopName: cartShop.name,
            items: cart.map((l) => ({ name: l.item.name, price: l.item.price, qty: l.qty })),
            total: Math.max(0, subtotal + DELIVERY - discount),
            discount,
            address,
            note,
            status: 'Hazırlanıyor',
            createdAt: Date.now(),
          };
          patch((s) => ({ orders: [order, ...s.orders] }));
        }
        setCart([]);
        setCartShop(null);
        return order;
      },
      setOrderStatus: async (orderId, status) => {
        await api.updateOrderStatus(orderId, status);
        setRemoteOrders((o) => o.map((x) => (x.id === orderId ? { ...x, status } : x)));
      },

      notifications,
      unreadCount,
      seenAt: local.seenNotificationsAt,
      markNotificationsSeen: () => patch({ seenNotificationsAt: Date.now() }),
      refreshNotifications,
      isAdmin: backend && !!user && !!profile?.is_admin,
      corporateUntil: profile?.corporate_until ?? null,
      refreshProfile: async () => {
        if (!user) return;
        const p = await api.fetchProfile(user.id);
        setProfile(p);
      },
    };
  }, [local, ready, isDark, session, profile, remoteListings, listingsLoading, remoteFavs, remoteOrders, remoteShops, busLines, liveDuty, dutyDistrict, refreshDuty, remoteNotifs, cart, cartShop, addToCart, patch, refreshListings, refreshOrders, refreshNotifications]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => {
  const c = useContext(AppContext);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
};

/** Bir modülün kayıtları (backend açıksa veritabanından, değilse örnek veriden) */
export const useItems = (moduleId?: string) => {
  const { listings } = useApp();
  return useMemo(() => (moduleId ? listings.filter((i) => i.moduleId === moduleId) : listings), [listings, moduleId]);
};

export const useItem = (id?: string) => {
  const { listings } = useApp();
  return useMemo(() => listings.find((i) => i.id === id), [listings, id]);
};

/** İşletme sahibinin göreceği siparişler (kendi işletmelerine gelenler) */
export const useShopOrders = () => {
  const { myShops } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const ids = myShops.map((s) => s.id).join(',');
  const load = useCallback(async () => {
    if (!ids) return setOrders([]);
    try {
      const all = (await api.fetchOrders()).map(fromDbOrder);
      setOrders(all.filter((o) => ids.split(',').includes(o.shopId)));
    } catch {}
  }, [ids]);
  useEffect(() => {
    if (!ids || !BACKEND_ENABLED) return;
    load();
    return api.subscribeOrders(load);
  }, [ids, load]);
  return { orders, reload: load };
};

export const tl = (n: number) => `${n.toLocaleString('tr-TR')} ₺`;
