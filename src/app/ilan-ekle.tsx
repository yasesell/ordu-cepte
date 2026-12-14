import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chip, Field, Screen, SectionTitle } from '../components/ui';
import { MODULES } from '../data/modules';
import * as api from '../lib/api';
import { useApp, useItem } from '../lib/store';
import { errorText } from '../lib/supabase';

const POSTABLE = MODULES.filter((m) => m.postable);
/** Kurumsal üyelerin açabildiği işletme kayıtları */
const BUSINESS = MODULES.filter((m) => ['firmalar', 'kampanya', 'otel'].includes(m.id));
const isBusiness = (id: string) => BUSINESS.some((m) => m.id === id);
const metaValue = (meta: { label: string; value: string }[] | undefined, label: string) => meta?.find((x) => x.label === label)?.value ?? '';

const LABELS: Record<string, { title: string; price?: string; extra?: string }> = {
  pazar: { title: 'Ürün adı', price: 'Fiyat (₺)' },
  emlak: { title: 'İlan başlığı', price: 'Fiyat (₺)' },
  vasita: { title: 'Araç (marka, model, yıl)', price: 'Fiyat (₺)' },
  is: { title: 'Pozisyon', price: 'Maaş', extra: 'Firma / konum' },
  etkinlik: { title: 'Etkinlik adı', price: 'Ücret', extra: 'Yer' },
  kayip: { title: 'Ne kayboldu / bulundu?', extra: 'Nerede?' },
  trafik: { title: 'Ne oldu?', extra: 'Konum' },
  kan: { title: 'Kan grubu ve ihtiyaç', extra: 'Hastane' },
  firmalar: { title: 'İşletme adı', extra: 'Kısa tanım (ör. Kafe · Altınordu)' },
  kampanya: { title: 'Kampanya başlığı', price: 'İndirim ya da fiyat', extra: 'İşletme adı' },
  otel: { title: 'Tesis adı', price: 'Gecelik fiyat', extra: 'Kısa tanım (ör. Butik otel · Sahil)' },
};

export default function NewListing() {
  const params = useLocalSearchParams<{ modul?: string; id?: string }>();
  const { colors, addMyItem, signedIn, user, backend, account, refreshListings } = useApp();
  const existing = useItem(params.id);
  const editing = !!existing?.mine;
  const corporate = account.type === 'Kurumsal';
  const choices = corporate ? [...POSTABLE, ...BUSINESS] : POSTABLE;
  const [photos, setPhotos] = useState<string[]>(existing?.images ?? (existing?.image ? [existing.image] : []));
  const [uploading, setUploading] = useState(0);
  const MAX_PHOTOS = 5;

  const pickPhotos = async () => {
    if (!user || !backend) return Alert.alert('Fotoğraf eklenemiyor', 'Fotoğraf eklemek için giriş yapmış olmalısın.');
    const left = MAX_PHOTOS - photos.length;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: left,
      quality: 0.7,
    });
    if (res.canceled) return;
    const assets = res.assets.slice(0, left);
    const tooBig = assets.filter((a) => a.fileSize && a.fileSize > 5 * 1024 * 1024).length;
    const ok = assets.filter((a) => !a.fileSize || a.fileSize <= 5 * 1024 * 1024);
    setUploading(ok.length);
    for (const a of ok) {
      try {
        const url = await api.uploadMyListingImage(user.id, a.uri, a.mimeType ?? 'image/jpeg');
        setPhotos((p) => [...p, url].slice(0, MAX_PHOTOS));
      } catch (e) {
        Alert.alert('Fotoğraf yüklenemedi', errorText(e));
        break;
      } finally {
        setUploading((n) => Math.max(0, n - 1));
      }
    }
    if (tooBig) Alert.alert('Bazı fotoğraflar eklenmedi', `${tooBig} fotoğraf 5 MB'tan büyük olduğu için atlandı.`);
  };
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!signedIn) router.replace('/giris');
  }, [signedIn]);
  const insets = useSafeAreaInsets();
  const initialModule = existing?.moduleId ?? (params.modul && choices.some((m) => m.id === params.modul) ? params.modul : 'pazar');
  const [moduleId, setModuleId] = useState(initialModule);
  const m = MODULES.find((x) => x.id === moduleId)!;
  const cats = (m.filters ?? []).filter((f) => f !== 'Tümü');
  const [category, setCategory] = useState<string | undefined>(existing?.category);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [price, setPrice] = useState(existing?.price ?? '');
  const [extra, setExtra] = useState(existing?.subtitle ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [hours, setHours] = useState(metaValue(existing?.meta, 'Çalışma saatleri'));
  const [web, setWeb] = useState(metaValue(existing?.meta, 'Web'));
  const business = isBusiness(moduleId);
  const L = LABELS[moduleId] ?? { title: 'Başlık' };

  const submit = async () => {
    setBusy(true);
    try {
      const p = price.trim();
      const priceText = p ? (/^\d+$/.test(p) ? `${Number(p).toLocaleString('tr-TR')} ₺` : p) : undefined;
      const meta = business
        ? [
            ...(hours.trim() ? [{ label: 'Çalışma saatleri', value: hours.trim() }] : []),
            ...(web.trim() ? [{ label: 'Web', value: web.trim() }] : []),
          ]
        : undefined;
      const fields = {
        title: title.trim(),
        subtitle: extra.trim() || 'Ordu',
        body: body.trim() || undefined,
        category: category ?? cats[0],
        price: priceText,
        phone: phone.trim() || undefined,
        address: business ? address.trim() || undefined : undefined,
        meta,
        images: photos,
      };
      if (editing && existing) {
        await api.updateMyListing(existing.id, fields);
        await refreshListings();
        Alert.alert('Kaydedildi', `"${fields.title}" güncellendi.`, [{ text: 'Tamam', onPress: () => router.back() }]);
        return;
      }
      const item = await addMyItem({
        moduleId,
        ...fields,
        images: photos.length ? photos : undefined,
        badge: moduleId === 'kan' ? 'ACİL' : undefined,
        badgeColor: moduleId === 'kan' ? '#E5484D' : undefined,
      });
      Alert.alert('Yayınlandı', `"${item.title}" ${m.name} bölümünde yayında.`, [{ text: 'Tamam', onPress: () => router.back() }]);
    } catch (e) {
      Alert.alert(editing ? 'Kaydedilemedi' : 'Yayınlanamadı', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={editing ? 'Düzenle' : business ? 'Yeni işletme kaydı' : 'Yeni ilan'}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
          {!editing && <SectionTitle style={{ marginTop: 4 }}>Bölüm</SectionTitle>}
          {!editing && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {choices.map((x) => (
              <Chip key={x.id} label={x.name} active={x.id === moduleId} onPress={() => { setModuleId(x.id); setCategory(undefined); }} />
            ))}
          </ScrollView>}
          {!editing && !corporate && (
            <Text onPress={() => router.push('/kurumsal' as never)} style={{ color: colors.accent, fontSize: 13, marginTop: 10, fontWeight: '600' }}>
              İşletmen mi var? Kurumsal üyelikle Firmalar ve Kampanya bölümlerinde sayfa aç.
            </Text>
          )}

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

          <SectionTitle>{`Fotoğraflar (${photos.length}/${MAX_PHOTOS})`}</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {photos.map((uri, i) => (
              <View key={uri} style={{ width: 96, height: 96, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.surface }}>
                <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" />
                {i === 0 && (
                  <View style={{ position: 'absolute', left: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Kapak</Text>
                  </View>
                )}
                <Pressable
                  onPress={() => setPhotos((p) => p.filter((x) => x !== uri))}
                  accessibilityLabel="Fotoğrafı kaldır"
                  hitSlop={8}
                  style={{ position: 'absolute', right: 6, top: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Feather name="x" size={15} color="#fff" />
                </Pressable>
              </View>
            ))}
            {Array.from({ length: uploading }).map((_, i) => (
              <View key={`u${i}`} style={{ width: 96, height: 96, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ))}
            {photos.length + uploading < MAX_PHOTOS && (
              <Pressable
                onPress={pickPhotos}
                disabled={uploading > 0}
                accessibilityLabel="Fotoğraf ekle"
                style={{ width: 96, height: 96, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 4 }}
              >
                <Feather name="camera" size={22} color={colors.textDim} />
                <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '600' }}>Ekle</Text>
              </Pressable>
            )}
          </ScrollView>
          <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 8 }}>İlk fotoğraf kapak olur. Fotoğraflı ilanlar çok daha fazla ilgi görür.</Text>

          <View style={{ height: 18 }} />
          <Field label={L.title} value={title} onChangeText={setTitle} placeholder="Kısa ve açıklayıcı yaz" />
          {L.extra && <Field label={L.extra} value={extra} onChangeText={setExtra} placeholder="Örn. Altınordu, Şarkiye Mah." />}
          {L.price && <Field label={L.price} value={price} onChangeText={setPrice} keyboardType={moduleId === 'is' || moduleId === 'etkinlik' ? 'default' : 'number-pad'} />}
          <Field label="Açıklama" value={body} onChangeText={setBody} multiline placeholder="Detayları yaz" />
          <Field label="İletişim telefonu (isteğe bağlı)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="05xx xxx xx xx" />
          {business && (
            <>
              <Field label="Adres" value={address} onChangeText={setAddress} placeholder="Mahalle, cadde, no" />
              <Field label="Çalışma saatleri" value={hours} onChangeText={setHours} placeholder="Örn. Her gün 08:00–23:00" />
              <Field label="Web sitesi ya da Instagram" value={web} onChangeText={setWeb} autoCapitalize="none" placeholder="https://…" />
            </>
          )}

          <Text style={{ color: colors.textFaint, fontSize: 12.5, marginBottom: 14 }}>
            İlanın topluluk kurallarına uygun olmalıdır. Yanıltıcı ilanlar kaldırılır.
          </Text>
          <Button label={editing ? 'Kaydet' : 'Yayınla'} icon={editing ? 'check' : 'send'} disabled={title.trim().length < 3 || busy || uploading > 0} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
