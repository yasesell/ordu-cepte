import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Button, Card, Chip, Field, Screen, SectionTitle } from '../../components/ui';
import type { MenuItem } from '../../data/items';
import * as api from '../../lib/api';
import { tl, useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

export default function AdminShopForm() {
  return (
    <AdminGuard title="İşletme">
      <ShopForm />
    </AdminGuard>
  );
}

/** "Karadeniz Pide" -> "karadeniz-pide-x7k2" */
const slug = (name: string) =>
  name
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30) + '-' + Date.now().toString(36).slice(-4);

function ShopForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { colors, refreshListings } = useApp();
  const insets = useSafeAreaInsets();
  const isNew = !id;
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [shop, setShop] = useState<api.ShopInput & { is_open: boolean }>({ id: '', type: 'sofra', name: '', cuisine: '', eta: '', min_order: 0, is_open: true });
  const [minOrder, setMinOrder] = useState('0');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [owner, setOwner] = useState<{ email: string; status: string } | null>(null);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [editing, setEditing] = useState<{ id?: string; section: string; name: string; desc: string; price: string } | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [all, owners] = await Promise.all([api.adminFetchShops(), api.adminShopOwners()]);
      const s = all.find((x) => x.id === id);
      if (!s) return;
      setShop({ id: s.id, type: s.type, name: s.name, cuisine: s.cuisine, eta: s.eta, min_order: s.min_order, is_open: s.is_open });
      setMinOrder(String(s.min_order));
      setMenu(s.menu);
      const o = owners.find((x) => x.shop_id === id);
      setOwner(o ?? null);
      setOwnerEmail(o?.email ?? '');
    } catch (e) {
      Alert.alert('Yüklenemedi', errorText(e));
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      Alert.alert('İşlem yapılamadı', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const saveShop = () =>
    run(async () => {
      const data = { ...shop, name: shop.name.trim(), min_order: parseInt(minOrder, 10) || 0, id: isNew ? slug(shop.name) : shop.id };
      await api.adminSaveShop(data, isNew);
      await refreshListings();
      if (isNew) router.replace({ pathname: '/yonetim/isletme', params: { id: data.id } } as never);
      else Alert.alert('Kaydedildi');
    });

  const saveItem = () =>
    run(async () => {
      if (!editing) return;
      await api.adminSaveMenuItem(shop.id, {
        id: editing.id,
        section: editing.section.trim() || 'Menü',
        name: editing.name.trim(),
        description: editing.desc.trim(),
        price: parseInt(editing.price, 10) || 0,
        sort: editing.id ? menu.findIndex((m) => m.id === editing.id) : menu.length,
      });
      setEditing(null);
      await load();
      await refreshListings();
    });

  const deleteItem = (m: MenuItem) =>
    Alert.alert('Ürünü sil', `"${m.name}" menüden kaldırılacak.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => run(async () => { await api.adminDeleteMenuItem(m.id); await load(); await refreshListings(); }) },
    ]);

  const assign = () =>
    run(async () => {
      const r = await api.adminAssignShopOwner(shop.id, ownerEmail.trim());
      await load();
      Alert.alert(
        r === 'atandi' ? 'Sahip atandı' : 'Sahip bekleniyor',
        r === 'atandi'
          ? `${ownerEmail.trim()} artık bu işletmenin siparişlerini yönetebilir.`
          : `${ownerEmail.trim()} henüz üye değil. Bu e-postayla ilk girişte işletme otomatik bağlanacak.`,
      );
    });

  const deleteShop = () =>
    Alert.alert('İşletmeyi sil', `"${shop.name}" ve menüsü kalıcı olarak silinecek. Siparişi olan işletme silinemez; onun yerine kapatabilirsin.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => run(async () => { await api.adminDeleteShop(shop.id); await refreshListings(); router.back(); }) },
    ]);

  if (loading) return <Screen title="İşletme"><ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} /></Screen>;

  const sections = [...new Set(menu.map((m) => m.section))];

  return (
    <Screen title={isNew ? 'Yeni işletme' : shop.name}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <SectionTitle style={{ marginTop: 4 }}>Bilgiler</SectionTitle>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            <Chip label="Sofra (yemek)" active={shop.type === 'sofra'} onPress={() => setShop((s) => ({ ...s, type: 'sofra' }))} />
            <Chip label="Çiçek" active={shop.type === 'cicek'} onPress={() => setShop((s) => ({ ...s, type: 'cicek' }))} />
          </View>
          <Field label="İşletme adı *" value={shop.name} onChangeText={(v) => setShop((s) => ({ ...s, name: v }))} />
          <Field label="Tür / mutfak" value={shop.cuisine} onChangeText={(v) => setShop((s) => ({ ...s, cuisine: v }))} placeholder="Örn. Pide · Lahmacun" />
          <Field label="Teslim süresi" value={shop.eta} onChangeText={(v) => setShop((s) => ({ ...s, eta: v }))} placeholder="Örn. 25-35 dk" />
          <Field label="Minimum sepet (₺)" value={minOrder} onChangeText={(v) => setMinOrder(v.replace(/\D/g, ''))} keyboardType="number-pad" />
          <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 14 }}>
            <Text style={{ color: colors.text, fontWeight: '600', flex: 1 }}>Sipariş alıyor</Text>
            <Switch value={shop.is_open} onValueChange={(v) => setShop((s) => ({ ...s, is_open: v }))} />
          </Card>
          <Button label={isNew ? 'İşletmeyi oluştur' : 'Bilgileri kaydet'} icon="check" disabled={shop.name.trim().length < 2 || busy} onPress={saveShop} />
          {isNew && <Text style={{ color: colors.textFaint, marginTop: 8 }}>Oluşturduktan sonra menü ekleyip sahip atayabilirsin.</Text>}

          {!isNew && (
            <>
              <SectionTitle>İşletme sahibi</SectionTitle>
              <Text style={{ color: colors.textDim, marginBottom: 10 }}>
                {owner ? (owner.status === 'atandi' ? `Şu an: ${owner.email}` : `${owner.email} ilk girişini bekliyor`) : 'Atanmamış'}
              </Text>
              <Field label="Sahibin e-postası" value={ownerEmail} onChangeText={setOwnerEmail} autoCapitalize="none" keyboardType="email-address" placeholder="isletme@mail.com" />
              <Button label="Sahip olarak ata" icon="user-check" variant="ghost" disabled={!/^\S+@\S+\.\S+$/.test(ownerEmail.trim()) || busy} onPress={assign} />

              <SectionTitle>Menü</SectionTitle>
              {sections.map((sec) => (
                <View key={sec} style={{ marginBottom: 8 }}>
                  <Text style={{ color: colors.textDim, fontWeight: '700', marginBottom: 6 }}>{sec}</Text>
                  {menu.filter((m) => m.section === sec).map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => setEditing({ id: m.id, section: m.section, name: m.name, desc: m.desc ?? '', price: String(m.price) })}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 6 }}
                    >
                      <Text style={{ color: colors.text, flex: 1, fontWeight: '600' }}>{m.name}</Text>
                      <Text style={{ color: colors.accent, fontWeight: '700' }}>{tl(m.price)}</Text>
                      <Pressable hitSlop={10} onPress={() => deleteItem(m)}>
                        <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.danger} />
                      </Pressable>
                    </Pressable>
                  ))}
                </View>
              ))}

              {editing ? (
                <Card style={{ padding: 14, marginTop: 6 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, marginBottom: 10 }}>{editing.id ? 'Ürünü düzenle' : 'Yeni ürün'}</Text>
                  <Field label="Bölüm" value={editing.section} onChangeText={(v) => setEditing((e) => e && { ...e, section: v })} placeholder={sections[0] ?? 'Örn. Pideler'} />
                  {sections.length > 0 && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -6, marginBottom: 12 }}>
                      {sections.map((sec) => (
                        <Chip key={sec} label={sec} active={editing.section === sec} onPress={() => setEditing((e) => e && { ...e, section: sec })} />
                      ))}
                    </View>
                  )}
                  <Field label="Ürün adı *" value={editing.name} onChangeText={(v) => setEditing((e) => e && { ...e, name: v })} />
                  <Field label="Açıklama" value={editing.desc} onChangeText={(v) => setEditing((e) => e && { ...e, desc: v })} />
                  <Field label="Fiyat (₺) *" value={editing.price} onChangeText={(v) => setEditing((e) => e && { ...e, price: v.replace(/\D/g, '') })} keyboardType="number-pad" />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Button style={{ flex: 1 }} variant="ghost" label="Vazgeç" onPress={() => setEditing(null)} />
                    <Button style={{ flex: 1 }} label="Kaydet" icon="check" disabled={editing.name.trim().length < 2 || editing.price === '' || busy} onPress={saveItem} />
                  </View>
                </Card>
              ) : (
                <Button label="Ürün ekle" icon="plus" variant="ghost" onPress={() => setEditing({ section: sections[sections.length - 1] ?? '', name: '', desc: '', price: '' })} />
              )}

              <SectionTitle>Tehlikeli bölge</SectionTitle>
              <Button label="İşletmeyi sil" icon="trash-2" variant="danger" disabled={busy} onPress={deleteShop} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
