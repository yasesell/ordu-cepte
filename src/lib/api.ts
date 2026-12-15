/**
 * Supabase veri katmanı. Ekranlar doğrudan bu fonksiyonları değil,
 * store.tsx'teki useApp() üzerinden gelen hazır fonksiyonları kullanır.
 */
import { BUS_COLORS, type BusLine, type Item, type MenuItem, type Shop } from '../data/items';
import { Platform } from 'react-native';
import { supabase } from './supabase';

const db = () => {
  if (!supabase) throw new Error('Backend bağlı değil');
  return supabase;
};

// ---------- Tipler (veritabanı satırları) ----------
type ListingRow = {
  id: string;
  module_id: string;
  title: string;
  subtitle: string | null;
  body: string | null;
  category: string | null;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  price: string | null;
  date_text: string | null;
  badge: string | null;
  badge_color: string | null;
  meta: { label: string; value: string }[] | null;
  image_url: string | null;
  owner_id: string | null;
  created_at: string;
  // features.sql ile gelen alanlar (göç uygulanmadan önce yoklar)
  images?: string[] | null;
  external_url?: string | null;
  source?: string | null;
  gmaps_place_id?: string | null;
  coords_source?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  district?: string | null;
  neighborhoods?: string[] | null;
  featured_until?: string | null;
  rating_avg?: number | null;
  rating_count?: number | null;
};

export type Profile = {
  id: string;
  name: string;
  account_type: 'Bireysel' | 'Kurumsal';
  phone: string | null;
  is_admin?: boolean;
  corporate_until?: string | null;
};

export type DbOrder = {
  id: string;
  code: string;
  shop_id: string;
  shopName: string;
  type: 'sofra' | 'cicek';
  subtotal: number;
  discount: number;
  total: number;
  address: string;
  note: string | null;
  status: 'Hazırlanıyor' | 'Yolda' | 'Teslim edildi' | 'İptal';
  created_at: string;
  user_id: string;
  items: { name: string; price: number; qty: number }[];
  courier_lat?: number | null;
  courier_lng?: number | null;
  courier_at?: string | null;
  status_at?: string | null;
};

export type Conversation = {
  id: string;
  listing_id: string | null;
  title: string;
  buyer_id: string;
  seller_id: string;
  last_message: string | null;
  updated_at: string;
};

export type ChatMessage = { id: number; conversation_id: string; sender_id: string; body: string; created_at: string };

const ago = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'Az önce';
  if (m < 60) return `${m} dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} saat önce`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Dün' : `${d} gün önce`;
};

const TR_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
/** Türkiye saatiyle "14 Ara 09:00 – 16:00" */
export const rangeText = (startIso: string, endIso?: string | null) => {
  const parts = (iso: string) => {
    const d = new Date(new Date(iso).getTime() + 3 * 3600e3);
    const hm = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
    return { day: `${d.getUTCDate()} ${TR_MONTHS.at(d.getUTCMonth())}`, hm };
  };
  const a = parts(startIso);
  if (!endIso) return `${a.day} ${a.hm}`;
  const b = parts(endIso);
  return a.day === b.day ? `${a.day} ${a.hm} – ${b.hm}` : `${a.day} ${a.hm} – ${b.day} ${b.hm}`;
};

const isFeatured = (r: ListingRow) => !!r.featured_until && new Date(r.featured_until).getTime() > Date.now();

export const rowToItem = (r: ListingRow, userId?: string): Item => ({
  id: r.id,
  moduleId: r.module_id,
  title: r.title,
  subtitle: r.subtitle ?? undefined,
  body: r.body ?? undefined,
  category: r.category ?? undefined,
  phone: r.phone ?? undefined,
  address: r.address ?? undefined,
  lat: r.lat ?? undefined,
  lng: r.lng ?? undefined,
  price: r.price ?? undefined,
  // Kullanıcı ilanlarında tarih yerine "2 saat önce" gösterilir
  date: r.date_text ?? (r.starts_at ? rangeText(r.starts_at, r.ends_at) : r.owner_id || (r.source && r.module_id === 'haberler') ? ago(r.created_at) : undefined),
  badge: r.badge ?? (isFeatured(r) ? 'Kurumsal' : undefined),
  badgeColor: r.badge_color ?? (isFeatured(r) ? '#12B8B0' : undefined),
  featured: isFeatured(r),
  rating: r.rating_count ? Number(r.rating_avg) : undefined,
  ratingCount: r.rating_count ?? undefined,
  meta: r.meta ?? undefined,
  mine: !!userId && r.owner_id === userId,
  ownerId: r.owner_id ?? undefined,
  image: r.image_url ?? r.images?.[0] ?? undefined,
  images: r.images?.length ? r.images : undefined,
  externalUrl: r.external_url ?? undefined,
  source: r.source ?? undefined,
  placeId: r.gmaps_place_id ?? undefined,
  coordsSource: r.coords_source ?? undefined,
  startsAt: r.starts_at ? new Date(r.starts_at).getTime() : undefined,
  endsAt: r.ends_at ? new Date(r.ends_at).getTime() : undefined,
  district: r.district ?? undefined,
  neighborhoods: r.neighborhoods?.length ? r.neighborhoods : undefined,
  createdAt: new Date(r.created_at).getTime(),
});

// ---------- İlanlar ----------
export async function fetchListings(userId?: string): Promise<Item[]> {
  // Not: kayıt sayısı binleri geçince modül bazlı sayfalamaya geçilmeli.
  const { data, error } = await db().from('listings').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  return (data as ListingRow[]).map((r) => rowToItem(r, userId));
}

export async function createListing(userId: string, it: Omit<Item, 'id' | 'mine' | 'createdAt'>): Promise<Item> {
  const { data, error } = await db()
    .from('listings')
    .insert({
      module_id: it.moduleId,
      title: it.title,
      subtitle: it.subtitle ?? null,
      body: it.body ?? null,
      category: it.category ?? null,
      phone: it.phone ?? null,
      address: it.address ?? null,
      price: it.price ?? null,
      badge: it.badge ?? null,
      badge_color: it.badgeColor ?? null,
      ...(it.meta?.length ? { meta: it.meta } : {}),
      ...(it.lat != null && it.lng != null ? { lat: it.lat, lng: it.lng } : {}),
      owner_id: userId,
      // Fotoğraf yoksa alanı hiç gönderme (veritabanı göçü uygulanmamış olabilir)
      ...(it.images?.length ? { images: it.images, image_url: it.images[0] } : {}),
    })
    .select()
    .single();
  if (error) throw error;
  return rowToItem(data as ListingRow, userId);
}

export async function deleteListing(id: string) {
  const { error } = await db().from('listings').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Favoriler ----------
export async function fetchFavorites(): Promise<string[]> {
  const { data, error } = await db().from('favorites').select('listing_id');
  if (error) throw error;
  return data.map((r: { listing_id: string }) => r.listing_id);
}

export async function setFavorite(userId: string, listingId: string, on: boolean) {
  const q = on
    ? db().from('favorites').upsert({ user_id: userId, listing_id: listingId })
    : db().from('favorites').delete().eq('user_id', userId).eq('listing_id', listingId);
  const { error } = await q;
  if (error) throw error;
}

// ---------- Profil ----------
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await db().from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function updateProfile(userId: string, patch: Partial<Pick<Profile, 'name' | 'phone'>>) {
  const { error } = await db().from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

/** Bireysel ↔ Kurumsal geçişi. Kurumsal için geçerli üyelik (ya da işletme sahipliği) gerekir. */
export async function setAccountType(type: 'Bireysel' | 'Kurumsal'): Promise<'Bireysel' | 'Kurumsal'> {
  const { data, error } = await db().rpc('set_account_type', { p_type: type });
  if (error) throw error;
  return data as 'Bireysel' | 'Kurumsal';
}

/** Süresi dolan kurumsal üyeliği bireysele düşürür */
export async function syncAccountType() {
  await db().rpc('sync_account_type');
}

/** Google Play satın almasını sunucuda doğrular (kurumsal üyelik) */
export async function verifyStorePurchase(productId: string, purchaseToken: string): Promise<{ ok: boolean; until?: string; retry?: boolean }> {
  const { data, error } = await db().functions.invoke('verify-purchase', { body: { productId, purchaseToken } });
  if (error) {
    // 503: doğrulama henüz kurulmadı ya da Google'a ulaşılamadı → sonra tekrar denenir
    const ctx = (error as { context?: Response }).context;
    const body = ctx ? await ctx.json().catch(() => null) : null;
    return { ok: false, retry: body?.retry ?? true };
  }
  return data as { ok: boolean; until?: string };
}

// ---------- İşletmeler ----------
type ShopRow = {
  id: string;
  type: 'sofra' | 'cicek';
  name: string;
  cuisine: string | null;
  rating: number;
  rating_count?: number;
  eta: string | null;
  min_order: number;
  owner_id: string | null;
  menu_items: { id: string; section: string; name: string; description: string | null; price: number; sort: number; is_available: boolean }[];
};

export async function fetchShops(): Promise<(Shop & { ownerId?: string })[]> {
  const { data, error } = await db().from('shops').select('*, menu_items(*)').eq('is_open', true).order('rating', { ascending: false });
  if (error) throw error;
  return (data as ShopRow[]).map((s) => ({
    id: s.id,
    type: s.type,
    name: s.name,
    cuisine: s.cuisine ?? '',
    rating: Number(s.rating),
    ratingCount: s.rating_count,
    eta: s.eta ?? '',
    minOrder: s.min_order,
    ownerId: s.owner_id ?? undefined,
    menu: s.menu_items
      .filter((m) => m.is_available)
      .sort((a, b) => a.sort - b.sort)
      .map<MenuItem>((m) => ({ id: m.id, section: m.section, name: m.name, desc: m.description ?? undefined, price: m.price })),
  }));
}

// ---------- Siparişler ----------
const ORDER_SELECT = '*, shops(name, type), order_items(name, price, qty)';
type OrderRow = Omit<DbOrder, 'shopName' | 'type' | 'items'> & {
  shops: { name: string; type: 'sofra' | 'cicek' } | null;
  order_items: { name: string; price: number; qty: number }[];
};
const mapOrder = (o: OrderRow): DbOrder => ({
  ...o,
  shopName: o.shops?.name ?? '',
  type: o.shops?.type ?? 'sofra',
  items: o.order_items ?? [],
});

/** RLS sayesinde müşteriye kendi siparişleri, işletme sahibine kendi işletmesine gelenler döner */
export async function fetchOrders(): Promise<DbOrder[]> {
  const { data, error } = await db().from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return (data as OrderRow[]).map(mapOrder);
}

export async function placeOrderRpc(shopId: string, lines: { id: string; qty: number }[], address: string, note?: string, promo?: string) {
  const { data, error } = await db().rpc('place_order', {
    p_shop_id: shopId,
    p_items: lines,
    p_address: address,
    p_note: note ?? null,
    p_promo: promo ?? null,
  });
  if (error) throw error;
  return data as { id: string; code: string; total: number };
}

export async function fetchOrder(id: string): Promise<DbOrder | null> {
  const { data, error } = await db().from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? mapOrder(data as OrderRow) : null;
}

/** İşletme sahibi, yoldaki siparişin kurye konumunu paylaşır */
export async function shareCourierLocation(orderId: string, lat: number, lng: number) {
  const { error } = await db().rpc('update_courier_location', { p_order: orderId, p_lat: lat, p_lng: lng });
  if (error) throw error;
}

export async function updateOrderStatus(orderId: string, status: DbOrder['status']) {
  const { error } = await db().from('orders').update({ status }).eq('id', orderId);
  if (error) throw error;
}

let channelSeq = 0;
export function subscribeOrders(onChange: () => void) {
  const ch = db()
    .channel(`orders-live-${++channelSeq}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onChange)
    .subscribe();
  return () => {
    db().removeChannel(ch);
  };
}

// ---------- Mesajlar ----------
export async function startConversation(listingId: string): Promise<Conversation> {
  const { data, error } = await db().rpc('start_conversation', { p_listing_id: listingId });
  if (error) throw error;
  return data as Conversation;
}

export async function fetchConversations(): Promise<Conversation[]> {
  const { data, error } = await db().from('conversations').select('*').order('updated_at', { ascending: false });
  if (error) throw error;
  return data as Conversation[];
}

export async function fetchConversation(id: string): Promise<Conversation | null> {
  const { data, error } = await db().from('conversations').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as Conversation | null;
}

export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await db().from('messages').select('*').eq('conversation_id', conversationId).order('created_at').limit(500);
  if (error) throw error;
  return data as ChatMessage[];
}

export async function sendMessage(conversationId: string, senderId: string, body: string) {
  const { error } = await db().from('messages').insert({ conversation_id: conversationId, sender_id: senderId, body });
  if (error) throw error;
}

export function subscribeMessages(conversationId: string, onInsert: (m: ChatMessage) => void) {
  const ch = db()
    .channel(`messages-${conversationId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (p) => onInsert(p.new as ChatMessage),
    )
    .subscribe();
  return () => {
    db().removeChannel(ch);
  };
}

// ---------- Üyelik ----------
export async function sendLoginCode(email: string) {
  const { error } = await db().auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyLoginCode(email: string, token: string) {
  const { data, error } = await db().auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
  return data.session;
}

export async function deleteMyAccount() {
  const { error } = await db().rpc('delete_my_account');
  if (error) throw error;
  await db().auth.signOut();
}

/**
 * E-postadaki giriş bağlantısıyla oturum açar (kod yerine bağlantı geldiğinde).
 * Gmail'in yönlendirme adresine sarılmış bağlantıları da çözer.
 */
export function parseLoginLink(text: string): { token_hash: string; type: 'magiclink' | 'signup' | 'email' } | null {
  let t = text.trim();
  for (let i = 0; i < 3; i++) {
    try {
      const d = decodeURIComponent(t);
      if (d === t) break;
      t = d;
    } catch {
      break;
    }
  }
  const token = t.match(/[?&]token=([^&#\s]+)/)?.[1];
  if (!token || !/\/auth\/v1\/verify/.test(t)) return null;
  const type = t.match(/[?&]type=([a-z_]+)/)?.[1];
  return { token_hash: token, type: type === 'signup' ? 'signup' : type === 'magiclink' ? 'magiclink' : 'email' };
}

export async function verifyLoginLink(text: string) {
  const p = parseLoginLink(text);
  if (!p) throw new Error('Bu bir giriş bağlantısı değil. E-postadaki "Log In" bağlantısını basılı tutup kopyala.');
  const { data, error } = await db().auth.verifyOtp({ token_hash: p.token_hash, type: p.type });
  if (error) throw error;
  return data.session;
}

export async function signOut() {
  await db().auth.signOut();
}

/** Google girişinden sonra uygulamaya dönülen adres (Supabase > Redirect URLs listesinde olmalı) */
export const GOOGLE_REDIRECT = 'orducepte://giris-callback';

/** Dönüş adresindeki oturum bilgisini (#access_token…) okuyup oturumu açar */
export async function finishOAuthRedirect(url: string) {
  const part = url.includes('#') ? url.split('#')[1] : url.split('?')[1] ?? '';
  const q = new URLSearchParams(part);
  const err = q.get('error_description') || q.get('error');
  if (err) throw new Error(decodeURIComponent(err.replace(/\+/g, ' ')));
  const access_token = q.get('access_token');
  const refresh_token = q.get('refresh_token');
  if (!access_token || !refresh_token) return null;
  const { data, error } = await db().auth.setSession({ access_token, refresh_token });
  if (error) throw error;
  return data.session;
}

/**
 * Google Cloud > Ordu Cepte > İstemciler: "Ordu Cepte Supabase" web istemcisi.
 * Android'deki yerleşik hesap seçici bu kimlikle Supabase'in kabul ettiği kimlik kodunu üretir.
 * (Android istemcisi paket adı + imza parmak iziyle ayrıca tanımlı; kodda kullanılmaz.)
 */
const GOOGLE_WEB_CLIENT_ID = '970350506185-gggo5h6beror43je0emc51385unhcble.apps.googleusercontent.com';

/** Android: telefonun kendi Google hesap seçicisi (tarayıcı açılmaz). Vazgeçilirse null döner. */
async function signInWithGoogleNative() {
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
  // Hangi adımda takıldığını hata mesajında göster (sorun bulmak için)
  let stage = 'Play Hizmetleri';
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    stage = 'hesap seçimi';
    // Her seferinde hesap seçilebilsin diye önceki seçimi unut
    await GoogleSignin.signOut().catch(() => {});
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return null;
    const token = res.data.idToken;
    if (!token) throw new Error('kimlik kodu boş geldi');
    stage = 'Supabase';
    const { data, error } = await db().auth.signInWithIdToken({ provider: 'google', token });
    if (error) throw error;
    return data.session;
  } catch (e) {
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) return null;
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Google girişi: bu telefonda Google Play Hizmetleri yok. E-posta ile giriş yap.');
    }
    const code = (e as { code?: string | number })?.code;
    const msg = (e as { message?: string })?.message ?? String(e);
    throw new Error(`Google girişi başarısız (${stage}${code != null ? `, kod ${code}` : ''}): ${msg}`);
  }
}

/** Google ile giriş: Android'de yerleşik hesap seçici, diğerlerinde tarayıcı */
export async function signInWithGoogle() {
  if (Platform.OS === 'android') return signInWithGoogleNative();
  const WebBrowser = await import('expo-web-browser');
  const { data, error } = await db().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: GOOGLE_REDIRECT, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
  // Samsung Internet gibi bazı tarayıcılar girişten sonra uygulamaya geri dönmüyor (oturum açılıyor ama
  // uygulamaya iletilmiyor). Telefonda Chrome varsa giriş penceresini Chrome ile açarız.
  let browserPackage: string | undefined;
  try {
    const b = await WebBrowser.getCustomTabsSupportingBrowsersAsync();
    const all = [b.preferredBrowserPackage, b.defaultBrowserPackage, ...(b.browserPackages ?? []), ...(b.servicePackages ?? [])].filter(Boolean) as string[];
    browserPackage = ['com.android.chrome', 'com.chrome.beta', 'com.google.android.apps.chrome'].find((p) => all.includes(p));
  } catch {}
  const res = await WebBrowser.openAuthSessionAsync(data.url, GOOGLE_REDIRECT, browserPackage ? { browserPackage } : undefined);
  // Başarılıysa oturumu burada kur; değilse dönüş bağlantısı (+native-intent) kurmuş olabilir
  if (res.type === 'success') return finishOAuthRedirect(res.url);
  const { data: cur } = await db().auth.getSession();
  return cur.session;
}

// ---------- Bildirimler ----------
export type AppNotification = {
  id: string;
  title: string;
  body: string | null;
  icon: string;
  color: string;
  link: string | null;
  created_at: string;
};

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await db().from('notifications').select('*').order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return data as AppNotification[];
}

export function subscribeNotifications(onChange: () => void) {
  const ch = db()
    .channel(`notifications-${++channelSeq}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, onChange)
    .subscribe();
  return () => {
    db().removeChannel(ch);
  };
}

// ---------- Yönetim (yalnızca yönetici; yetkiyi veritabanı denetler) ----------
export type NotificationCategory = 'duyuru' | 'haber' | 'etkinlik' | 'kesinti' | 'hava';

export async function sendNotification(
  n: { title: string; body?: string; icon?: string; color?: string; link?: string; category?: NotificationCategory; district?: string | null },
  userId: string,
) {
  const row = {
    title: n.title,
    body: n.body || null,
    icon: n.icon ?? 'bullhorn-outline',
    color: n.color ?? '#5AB4F0',
    link: n.link || null,
    created_by: userId,
  };
  let { error } = await db().from('notifications').insert({ ...row, category: n.category ?? 'duyuru', district: n.district ?? null });
  // Veritabanı göçü uygulanmamışsa kategori sütunu yoktur
  if (error?.code === '42703' || error?.code === 'PGRST204') ({ error } = await db().from('notifications').insert(row));
  if (error) throw error;
}

export async function deleteNotification(id: string) {
  const { error } = await db().from('notifications').delete().eq('id', id);
  if (error) throw error;
}

export type ListingInput = {
  module_id: string;
  title: string;
  subtitle?: string | null;
  body?: string | null;
  category?: string | null;
  phone?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  price?: string | null;
  date_text?: string | null;
  badge?: string | null;
  badge_color?: string | null;
  image_url?: string | null;
  images?: string[];
  starts_at?: string | null;
  ends_at?: string | null;
  district?: string | null;
  neighborhoods?: string[];
  external_url?: string | null;
  source?: string | null;
};

/** id verilirse günceller, verilmezse yeni kayıt (sahipsiz, yani resmi kayıt) ekler */
export async function adminSaveListing(input: ListingInput, id?: string): Promise<Item> {
  const q = id
    ? db().from('listings').update(input).eq('id', id).select().single()
    : db().from('listings').insert({ ...input, owner_id: null }).select().single();
  const { data, error } = await q;
  if (error) throw error;
  return rowToItem(data as ListingRow);
}

export type ShopInput = { id: string; type: 'sofra' | 'cicek'; name: string; cuisine?: string; eta?: string; min_order: number; is_open?: boolean };

export type AdminShop = ShopInput & { rating: number; is_open: boolean; owner_id: string | null; menu: MenuItem[] };

export async function adminFetchShops(): Promise<AdminShop[]> {
  const { data, error } = await db().from('shops').select('*, menu_items(*)').order('name');
  if (error) throw error;
  return (data as (ShopRow & { is_open: boolean })[]).map((s) => ({
    id: s.id,
    type: s.type,
    name: s.name,
    cuisine: s.cuisine ?? '',
    eta: s.eta ?? '',
    min_order: s.min_order,
    rating: Number(s.rating),
    is_open: s.is_open,
    owner_id: s.owner_id,
    menu: s.menu_items
      .sort((a, b) => a.sort - b.sort)
      .map((m) => ({ id: m.id, section: m.section, name: m.name, desc: m.description ?? undefined, price: m.price })),
  }));
}

export async function adminSaveShop(s: ShopInput, isNew: boolean) {
  const { error } = isNew ? await db().from('shops').insert(s) : await db().from('shops').update(s).eq('id', s.id);
  if (error) throw error;
}

export async function adminDeleteShop(id: string) {
  const { error } = await db().from('shops').delete().eq('id', id);
  if (error) throw error;
}

export async function adminSaveMenuItem(shopId: string, m: { id?: string; section: string; name: string; description?: string; price: number; sort: number }) {
  const row = { shop_id: shopId, section: m.section, name: m.name, description: m.description || null, price: m.price, sort: m.sort };
  const { error } = m.id
    ? await db().from('menu_items').update(row).eq('id', m.id)
    : await db().from('menu_items').insert({ ...row, id: `${shopId}-${Date.now().toString(36)}` });
  if (error) throw error;
}

export async function adminDeleteMenuItem(id: string) {
  const { error } = await db().from('menu_items').delete().eq('id', id);
  if (error) throw error;
}

export async function adminAssignShopOwner(shopId: string, email: string): Promise<'atandi' | 'bekliyor'> {
  const { data, error } = await db().rpc('assign_shop_owner', { p_shop_id: shopId, p_email: email });
  if (error) throw error;
  return data as 'atandi' | 'bekliyor';
}

export async function adminShopOwners(): Promise<{ shop_id: string; email: string; status: 'atandi' | 'bekliyor' }[]> {
  const { data, error } = await db().rpc('admin_shop_owners');
  if (error) throw error;
  return data as { shop_id: string; email: string; status: 'atandi' | 'bekliyor' }[];
}

export type AdminStats = {
  users: number;
  users_7d: number;
  listings: number;
  user_listings: number;
  orders_today: number;
  orders_total: number;
  shops: number;
};

export async function adminStats(): Promise<AdminStats> {
  const { data, error } = await db().rpc('admin_stats');
  if (error) throw error;
  return data as AdminStats;
}

/** Telefondan seçilen fotoğrafı yükler, herkese açık adresini döndürür (yalnızca yönetici) */
export async function uploadListingImage(uri: string, mimeType = 'image/jpeg'): Promise<string> {
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const path = `${new Date().toISOString().slice(0, 7)}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await db().storage.from('listing-images').upload(path, body, { contentType: mimeType, upsert: false });
  if (error) throw error;
  return db().storage.from('listing-images').getPublicUrl(path).data.publicUrl;
}

/** Kullanıcının kendi ilanı için fotoğraf yükler (u/<kullanıcı>/… klasörüne) */
export async function uploadMyListingImage(userId: string, uri: string, mimeType = 'image/jpeg'): Promise<string> {
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const path = `u/${userId}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await db().storage.from('listing-images').upload(path, body, { contentType: mimeType, upsert: false });
  if (error) throw error;
  return db().storage.from('listing-images').getPublicUrl(path).data.publicUrl;
}

// ---------- Nöbetçi eczane ----------
/** Nöbet sabah 08.30'da devredilir; Türkiye saati UTC+3 (yaz saati yok) */
export function dutyDate(offsetDays = 0, now = Date.now()): string {
  return new Date(now + 3 * 3600e3 - 8.5 * 3600e3 + offsetDays * 86400e3).toISOString().slice(0, 10);
}

export async function fetchDutyListingIds(date = dutyDate()): Promise<string[]> {
  const { data, error } = await db().from('duty_pharmacies').select('listing_id').eq('duty_date', date);
  if (error) throw error;
  return (data as { listing_id: string }[]).map((r) => r.listing_id);
}

/** O günün nöbet listesini verilen eczanelerle değiştirir (yalnızca yönetici) */
export async function adminSetDuty(date: string, listingIds: string[]) {
  const del = await db().from('duty_pharmacies').delete().eq('duty_date', date);
  if (del.error) throw del.error;
  if (listingIds.length === 0) return;
  const { error } = await db()
    .from('duty_pharmacies')
    .insert(listingIds.map((id) => ({ listing_id: id, duty_date: date, source: 'admin' })));
  if (error) throw error;
}

// ---------- Haber kaynakları (yalnızca yönetici) ----------
export type NewsFeed = {
  id: string;
  name: string;
  url: string;
  category: string | null;
  is_active: boolean;
  last_fetched_at: string | null;
  last_count: number | null;
  last_error: string | null;
};

export async function adminFetchFeeds(): Promise<NewsFeed[]> {
  const { data, error } = await db().from('news_feeds').select('*').order('created_at');
  if (error) throw error;
  return data as NewsFeed[];
}

export async function adminSaveFeed(f: { name: string; url: string; category?: string | null }) {
  const { error } = await db().from('news_feeds').insert({ name: f.name, url: f.url, category: f.category ?? null });
  if (error) throw error;
}

export async function adminToggleFeed(id: string, active: boolean) {
  const { error } = await db().from('news_feeds').update({ is_active: active }).eq('id', id);
  if (error) throw error;
}

export async function adminDeleteFeed(id: string) {
  const { error } = await db().from('news_feeds').delete().eq('id', id);
  if (error) throw error;
}

/** Kaynakları hemen çeker; her kaynaktan kaç haber geldiğini döndürür */
export async function adminSyncNews(): Promise<Record<string, number | string>> {
  const { data, error } = await db().functions.invoke('sync-news', { body: {} });
  if (error) throw error;
  return (data as { report: Record<string, number | string> }).report ?? {};
}

// ---------- Otobüs hatları ----------
type BusRow = {
  code: string;
  name: string;
  stops: string[] | null;
  color: string | null;
  weekday_times: string[] | null;
  saturday_times: string[] | null;
  sunday_times: string[] | null;
  verified: boolean;
  note: string | null;
  sort: number;
};

export async function fetchBusLines(): Promise<BusLine[]> {
  const { data, error } = await db().from('bus_lines').select('*').order('sort').order('code');
  if (error) throw error;
  return (data as BusRow[]).map((r, i) => ({
    id: r.code,
    code: r.code,
    name: r.name,
    stops: r.stops ?? [],
    color: r.color ?? BUS_COLORS.at(i % BUS_COLORS.length)!,
    times: { weekday: r.weekday_times ?? [], saturday: r.saturday_times ?? [], sunday: r.sunday_times ?? [] },
    verified: r.verified,
    note: r.note ?? undefined,
  }));
}

export async function adminSaveBusLine(l: BusLine, originalCode?: string) {
  const row = {
    code: l.code,
    name: l.name,
    stops: l.stops,
    color: l.color,
    weekday_times: l.times.weekday,
    saturday_times: l.times.saturday,
    sunday_times: l.times.sunday,
    verified: l.verified,
    note: l.note ?? null,
  };
  const { error } = originalCode
    ? await db().from('bus_lines').update(row).eq('code', originalCode)
    : await db().from('bus_lines').insert(row);
  if (error) throw error;
}

export async function adminDeleteBusLine(code: string) {
  const { error } = await db().from('bus_lines').delete().eq('code', code);
  if (error) throw error;
}

/** Kullanıcının kendi kaydını günceller (ilan, firma sayfası, kampanya) */
export async function updateMyListing(id: string, it: Partial<Omit<Item, 'id' | 'mine' | 'createdAt'>>): Promise<Item> {
  const patch: Record<string, unknown> = {};
  if (it.title !== undefined) patch.title = it.title;
  if (it.subtitle !== undefined) patch.subtitle = it.subtitle || null;
  if (it.body !== undefined) patch.body = it.body || null;
  if (it.category !== undefined) patch.category = it.category || null;
  if (it.price !== undefined) patch.price = it.price || null;
  if (it.phone !== undefined) patch.phone = it.phone || null;
  if (it.address !== undefined) patch.address = it.address || null;
  if (it.meta !== undefined) patch.meta = it.meta?.length ? it.meta : null;
  if (it.images !== undefined) {
    patch.images = it.images;
    patch.image_url = it.images[0] ?? null;
  }
  const { data, error } = await db().from('listings').update(patch).eq('id', id).select().single();
  if (error) throw error;
  const { data: u } = await db().auth.getUser();
  return rowToItem(data as ListingRow, u.user?.id);
}

// ---------- Yorum ve puan ----------
export type Review = { id: string; user_id: string; name: string; rating: number; body: string | null; created_at: string };
export type ReviewTarget = { listingId: string } | { shopId: string };

const targetKey = (t: ReviewTarget) => ('listingId' in t ? `l:${t.listingId}` : `s:${t.shopId}`);

export async function fetchReviews(t: ReviewTarget): Promise<Review[]> {
  const { data, error } = await db()
    .from('reviews')
    .select('id, user_id, rating, body, created_at, profiles(name)')
    .eq('target', targetKey(t))
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as unknown as (Omit<Review, 'name'> & { profiles: { name: string } | null })[]).map((r) => ({
    id: r.id,
    user_id: r.user_id,
    rating: r.rating,
    body: r.body,
    created_at: r.created_at,
    name: r.profiles?.name ?? 'Ordu Cepte kullanıcısı',
  }));
}

export async function saveReview(userId: string, t: ReviewTarget, rating: number, body: string, existingId?: string) {
  if (existingId) {
    const { error } = await db().from('reviews').update({ rating, body: body || null, updated_at: new Date().toISOString() }).eq('id', existingId);
    if (error) throw error;
    return;
  }
  const { error } = await db()
    .from('reviews')
    .insert({ user_id: userId, rating, body: body || null, ...('listingId' in t ? { listing_id: t.listingId } : { shop_id: t.shopId }) });
  if (error) throw error;
}

export async function deleteReview(id: string) {
  const { error } = await db().from('reviews').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Şehir talepleri ----------
export const REPORT_CATEGORIES = ['Yol ve kaldırım', 'Çöp ve temizlik', 'Aydınlatma', 'Su ve kanalizasyon', 'Park ve yeşil alan', 'Gürültü', 'Diğer'] as const;
export const REPORT_STATUSES = ['Alındı', 'İnceleniyor', 'Belediyeye iletildi', 'Çözüldü', 'Reddedildi'] as const;
export type CityReport = {
  id: string;
  code: string;
  user_id: string;
  category: (typeof REPORT_CATEGORIES)[number];
  description: string;
  images: string[];
  lat: number | null;
  lng: number | null;
  address: string | null;
  district: string | null;
  status: (typeof REPORT_STATUSES)[number];
  admin_note: string | null;
  created_at: string;
  updated_at: string;
};

/** Kullanıcıya kendi talepleri, yöneticiye hepsi döner (RLS) */
export async function fetchCityReports(onlyMine?: string): Promise<CityReport[]> {
  let q = db().from('city_reports').select('*').order('created_at', { ascending: false }).limit(200);
  if (onlyMine) q = q.eq('user_id', onlyMine);
  const { data, error } = await q;
  if (error) throw error;
  return data as CityReport[];
}

export async function createCityReport(
  userId: string,
  r: Pick<CityReport, 'category' | 'description' | 'images' | 'lat' | 'lng' | 'address' | 'district'>,
): Promise<CityReport> {
  const { data, error } = await db().from('city_reports').insert({ ...r, user_id: userId }).select().single();
  if (error) throw error;
  return data as CityReport;
}

export async function deleteCityReport(id: string) {
  const { error } = await db().from('city_reports').delete().eq('id', id);
  if (error) throw error;
}

export async function adminUpdateCityReport(id: string, status: CityReport['status'], note: string | null) {
  const { error } = await db().from('city_reports').update({ status, admin_note: note, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

// ---------- Yönetim: abonelik ve gelir ----------
export type BillingRow = {
  ad: string | null;
  eposta: string | null;
  urun: 'kurumsal_yillik' | 'reklamsiz_yillik' | string;
  durum: string | null;
  aktif: boolean;
  elle: boolean;
  bitis: string | null;
  baslangic: string | null;
};
export type BillingSummary = {
  ozet: {
    kurumsal_aktif: number;
    reklamsiz_aktif: number;
    elle_kurumsal: number;
    yillik_gelir: number;
    bitecek_30: number;
    iptal_edilmis: number;
    suresi_dolan: number;
  };
  aylar: { ay: string; adet: number; tutar: number }[];
  liste: BillingRow[];
};

export async function adminBillingSummary(): Promise<BillingSummary> {
  const { data, error } = await db().rpc('admin_billing_summary');
  if (error) throw error;
  return data as BillingSummary;
}
