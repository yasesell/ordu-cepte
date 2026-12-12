/**
 * Supabase veri katmanı. Ekranlar doğrudan bu fonksiyonları değil,
 * store.tsx'teki useApp() üzerinden gelen hazır fonksiyonları kullanır.
 */
import type { Item, MenuItem, Shop } from '../data/items';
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
  owner_id: string | null;
  created_at: string;
};

export type Profile = { id: string; name: string; account_type: 'Bireysel' | 'Kurumsal'; phone: string | null };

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
  date: r.date_text ?? (r.owner_id ? ago(r.created_at) : undefined),
  badge: r.badge ?? undefined,
  badgeColor: r.badge_color ?? undefined,
  meta: r.meta ?? undefined,
  mine: !!userId && r.owner_id === userId,
  ownerId: r.owner_id ?? undefined,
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
      owner_id: userId,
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

export async function updateProfile(userId: string, patch: Partial<Pick<Profile, 'name' | 'account_type' | 'phone'>>) {
  const { error } = await db().from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

// ---------- İşletmeler ----------
type ShopRow = {
  id: string;
  type: 'sofra' | 'cicek';
  name: string;
  cuisine: string | null;
  rating: number;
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

export async function signOut() {
  await db().auth.signOut();
}
