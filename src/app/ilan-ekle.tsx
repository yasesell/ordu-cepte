import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chip, Field, Screen, SectionTitle } from '../components/ui';
import { MODULES } from '../data/modules';
import { useApp } from '../lib/store';
import { errorText } from '../lib/supabase';

const POSTABLE = MODULES.filter((m) => m.postable);

const LABELS: Record<string, { title: string; price?: string; extra?: string }> = {
  pazar: { title: 'Ürün adı', price: 'Fiyat (₺)' },
  emlak: { title: 'İlan başlığı', price: 'Fiyat (₺)' },
  vasita: { title: 'Araç (marka, model, yıl)', price: 'Fiyat (₺)' },
  is: { title: 'Pozisyon', price: 'Maaş', extra: 'Firma / konum' },
  etkinlik: { title: 'Etkinlik adı', price: 'Ücret', extra: 'Yer' },
  kayip: { title: 'Ne kayboldu / bulundu?', extra: 'Nerede?' },
  trafik: { title: 'Ne oldu?', extra: 'Konum' },
  kan: { title: 'Kan grubu ve ihtiyaç', extra: 'Hastane' },
};

export default function NewListing() {
  const params = useLocalSearchParams<{ modul?: string }>();
  const { colors, addMyItem, signedIn } = useApp();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!signedIn) router.replace('/giris');
  }, [signedIn]);
  const insets = useSafeAreaInsets();
  const [moduleId, setModuleId] = useState(params.modul && POSTABLE.some((m) => m.id === params.modul) ? params.modul : 'pazar');
  const m = POSTABLE.find((x) => x.id === moduleId)!;
  const cats = (m.filters ?? []).filter((f) => f !== 'Tümü');
  const [category, setCategory] = useState<string | undefined>();
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [extra, setExtra] = useState('');
  const [body, setBody] = useState('');
  const [phone, setPhone] = useState('');
  const L = LABELS[moduleId] ?? { title: 'Başlık' };

  const submit = async () => {
    setBusy(true);
    try {
    const priceText = price.trim() ? (/^\d+$/.test(price.trim()) ? `${Number(price).toLocaleString('tr-TR')} ₺` : price.trim()) : undefined;
    const item = await addMyItem({
      moduleId,
      title: title.trim(),
      subtitle: extra.trim() || 'Ordu',
      body: body.trim() || undefined,
      category: category ?? cats[0],
      price: priceText,
      phone: phone.trim() || undefined,
      badge: moduleId === 'kan' ? 'ACİL' : undefined,
      badgeColor: moduleId === 'kan' ? '#E5484D' : undefined,
    });
    Alert.alert('Yayınlandı', `"${item.title}" ${m.name} bölümünde yayında.`, [
      { text: 'Tamam', onPress: () => router.back() },
    ]);
    } catch (e) {
      Alert.alert('Yayınlanamadı', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Yeni ilan">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
          <SectionTitle style={{ marginTop: 4 }}>Bölüm</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {POSTABLE.map((x) => (
              <Chip key={x.id} label={x.name} active={x.id === moduleId} onPress={() => { setModuleId(x.id); setCategory(undefined); }} />
            ))}
          </ScrollView>

          {cats.length > 0 && (
            <>
              <SectionTitle>Kategori</SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {cats.map((c) => (
                  <Chip key={c} label={c} active={(category ?? cats[0]) === c} onPress={() => setCategory(c)} />
                ))}
              </View>
            </>
          )}

          <View style={{ height: 18 }} />
          <Field label={L.title} value={title} onChangeText={setTitle} placeholder="Kısa ve açıklayıcı yaz" />
          {L.extra && <Field label={L.extra} value={extra} onChangeText={setExtra} placeholder="Örn. Altınordu, Şarkiye Mah." />}
          {L.price && <Field label={L.price} value={price} onChangeText={setPrice} keyboardType={moduleId === 'is' || moduleId === 'etkinlik' ? 'default' : 'number-pad'} />}
          <Field label="Açıklama" value={body} onChangeText={setBody} multiline placeholder="Detayları yaz" />
          <Field label="İletişim telefonu (isteğe bağlı)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="05xx xxx xx xx" />

          <Text style={{ color: colors.textFaint, fontSize: 12.5, marginBottom: 14 }}>
            İlanın topluluk kurallarına uygun olmalıdır. Yanıltıcı ilanlar kaldırılır.
          </Text>
          <Button label="Yayınla" icon="send" disabled={title.trim().length < 3 || busy} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
