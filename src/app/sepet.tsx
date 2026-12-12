import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Empty, Field, Screen } from '../components/ui';
import { tl, useApp } from '../lib/store';
import { errorText } from '../lib/supabase';

const DELIVERY = 25;
const PROMO = { code: 'ILKSOFRA', amount: 100 };

export default function Cart() {
  const { colors, cart, cartShop, addToCart, decFromCart, clearCart, placeOrder, orders, backend, requireLogin } = useApp();
  const insets = useSafeAreaInsets();
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  if (!cartShop || cart.length === 0) {
    return (
      <Screen title="Sepetim">
        <Empty icon="shopping-outline" title="Sepetin boş" text="Sofra veya Çiçek'ten ürün ekleyebilirsin." />
        <View style={{ paddingHorizontal: 16 }}>
          <Button label="Sofra'ya git" icon="arrow-right" onPress={() => router.replace('/siparis/sofra')} />
        </View>
      </Screen>
    );
  }

  const subtotal = cart.reduce((t, l) => t + l.qty * l.item.price, 0);
  // Tahmini indirim; backend açıkken kesin tutarı sunucu hesaplar
  const firstSofra = cartShop.type === 'sofra' && !orders.some((o) => o.type === 'sofra');
  const discount = firstSofra && code.trim().toUpperCase() === PROMO.code ? PROMO.amount : 0;
  const total = Math.max(0, subtotal + DELIVERY - discount);
  const belowMin = subtotal < cartShop.minOrder;

  const submit = async () => {
    if (!requireLogin()) return;
    setBusy(true);
    try {
      const order = await placeOrder(address.trim(), note.trim() || undefined, code.trim() || undefined);
      Alert.alert('Siparişin alındı 🎉', `${order.shopName}\nSipariş no: ${order.code}\nToplam: ${tl(order.total)}\n\nÖdeme kapıda yapılacak.`, [
        { text: 'Siparişlerime git', onPress: () => router.replace(`/siparislerim/${order.type}` as never) },
      ]);
    } catch (e) {
      Alert.alert('Sipariş verilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      title="Sepetim"
      right={
        <Pressable onPress={() => Alert.alert('Sepeti boşalt', 'Tüm ürünler kaldırılsın mı?', [{ text: 'Vazgeç' }, { text: 'Boşalt', style: 'destructive', onPress: clearCart }])}>
          <Text style={{ color: colors.danger, fontWeight: '700' }}>Boşalt</Text>
        </Pressable>
      }
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: colors.textDim, marginBottom: 10 }}>{cartShop.name}</Text>
          <Card style={{ padding: 6 }}>
            {cart.map((l) => (
              <View key={l.item.id} style={{ flexDirection: 'row', alignItems: 'center', padding: 10, gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{l.item.name}</Text>
                  <Text style={{ color: colors.textDim }}>{tl(l.item.price * l.qty)}</Text>
                </View>
                <Pressable hitSlop={8} onPress={() => decFromCart(l.item.id)}>
                  <Feather name="minus-circle" size={24} color={colors.textDim} />
                </Pressable>
                <Text style={{ color: colors.text, fontWeight: '800', minWidth: 20, textAlign: 'center' }}>{l.qty}</Text>
                <Pressable hitSlop={8} onPress={() => addToCart(cartShop, l.item)}>
                  <Feather name="plus-circle" size={24} color={colors.accent} />
                </Pressable>
              </View>
            ))}
          </Card>

          <View style={{ height: 18 }} />
          <Field label={cartShop.type === 'cicek' ? 'Teslimat adresi (alıcı)' : 'Teslimat adresi'} value={address} onChangeText={setAddress} placeholder="Mahalle, sokak, no, daire" multiline />
          <Field label={cartShop.type === 'cicek' ? 'Kart notu' : 'Sipariş notu'} value={note} onChangeText={setNote} placeholder={cartShop.type === 'cicek' ? 'Nice mutlu yıllara…' : 'Zil çalışmıyor, arayın'} />
          {cartShop.type === 'sofra' && <Field label="İndirim kodu" value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="ILKSOFRA" />}

          <Card style={{ padding: 16, gap: 8 }}>
            <Line label="Ara toplam" value={tl(subtotal)} />
            <Line label="Teslimat" value={tl(DELIVERY)} />
            {discount > 0 && <Line label="İndirim" value={`-${tl(discount)}`} accent />}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
            <Line label="Toplam" value={tl(total)} bold />
            <Text style={{ color: colors.textFaint, fontSize: 12.5 }}>
              Ödeme: kapıda nakit / kart{backend && discount > 0 ? ' · indirim siparişte doğrulanır' : ''}
            </Text>
          </Card>

          {belowMin && (
            <Text style={{ color: colors.warning, marginTop: 12 }}>Minimum sepet tutarı {tl(cartShop.minOrder)}. {tl(cartShop.minOrder - subtotal)} daha ekle.</Text>
          )}
          <Button style={{ marginTop: 16 }} label="Siparişi onayla" icon="check" disabled={belowMin || address.trim().length < 8 || busy} onPress={submit} />
          {busy && <ActivityIndicator style={{ marginTop: 12 }} color={colors.accent} />}
          {address.trim().length < 8 && <Text style={{ color: colors.textFaint, marginTop: 8, textAlign: 'center' }}>Devam etmek için adresini yaz.</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Line({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: boolean }) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ color: bold ? colors.text : colors.textDim, fontWeight: bold ? '800' : '500', fontSize: bold ? 17 : 15 }}>{label}</Text>
      <Text style={{ color: accent ? colors.accent : colors.text, fontWeight: bold ? '800' : '600', fontSize: bold ? 17 : 15 }}>{value}</Text>
    </View>
  );
}
