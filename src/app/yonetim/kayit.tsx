import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Button, Card, Chip, Field, Screen, SectionTitle } from '../../components/ui';
import { ORDU_CENTER } from '../../data/items';
import { getModule, MODULES } from '../../data/modules';
import * as api from '../../lib/api';
import { useApp, useItem } from '../../lib/store';
import { errorText } from '../../lib/supabase';

const BADGE_COLORS = [
  { label: 'Kırmızı', value: '#E5484D' },
  { label: 'Yeşil', value: '#1E8E5E' },
  { label: 'Turuncu', value: '#F5A524' },
  { label: 'Pembe', value: '#F27A8A' },
  { label: 'Mor', value: '#E08CE8' },
];

export default function AdminRecordForm() {
  return (
    <AdminGuard title="Kayıt">
      <Form />
    </AdminGuard>
  );
}

const num = (s: string) => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};

function Form() {
  const params = useLocalSearchParams<{ id?: string; modul?: string }>();
  const { colors, refreshListings } = useApp();
  const insets = useSafeAreaInsets();
  const existing = useItem(params.id);
  const [moduleId, setModuleId] = useState(existing?.moduleId ?? params.modul ?? 'eczane');
  const m = getModule(moduleId);
  const cats = (m?.filters ?? []).filter((f) => f !== 'Tümü');

  const [f, setF] = useState({
    title: existing?.title ?? '',
    subtitle: existing?.subtitle ?? '',
    body: existing?.body ?? '',
    category: existing?.category ?? '',
    phone: existing?.phone ?? '',
    address: existing?.address ?? '',
    lat: existing?.lat != null ? String(existing.lat) : '',
    lng: existing?.lng != null ? String(existing.lng) : '',
    price: existing?.price ?? '',
    date_text: existing?.ownerId ? '' : existing?.date ?? '',
    badge: existing?.badge ?? '',
    badge_color: existing?.badgeColor ?? '',
  });
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState(existing?.image ?? '');
  const [uploading, setUploading] = useState(false);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.8 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    if (a.fileSize && a.fileSize > 5 * 1024 * 1024) return Alert.alert('Fotoğraf çok büyük', 'En fazla 5 MB olabilir. Daha küçük bir fotoğraf seç.');
    setUploading(true);
    try {
      setImage(await api.uploadListingImage(a.uri, a.mimeType ?? 'image/jpeg'));
    } catch (e) {
      Alert.alert('Fotoğraf yüklenemedi', errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const latOk = !f.lat || num(f.lat) !== null;
  const lngOk = !f.lng || num(f.lng) !== null;
  const valid = f.title.trim().length >= 3 && latOk && lngOk && (!f.lat === !f.lng);

  const [notify, setNotify] = useState(false);
  const { user } = useApp();

  const save = () => {
    if (!notify) return doSave();
    Alert.alert(
      'Kaydet ve bildir',
      `"${f.title.trim()}" kaydedilecek ve uygulamayı kullanan herkese bildirim olarak gidecek.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Kaydet ve gönder', onPress: doSave },
      ],
    );
  };

  const doSave = async () => {
    setBusy(true);
    try {
      const t = (v: string) => v.trim() || null;
      const saved = await api.adminSaveListing(
        {
          module_id: moduleId,
          title: f.title.trim(),
          subtitle: t(f.subtitle),
          body: t(f.body),
          category: t(f.category),
          phone: t(f.phone.replace(/\s/g, '')),
          address: t(f.address),
          lat: f.lat ? num(f.lat) : null,
          lng: f.lng ? num(f.lng) : null,
          price: t(f.price),
          date_text: t(f.date_text),
          badge: t(f.badge),
          badge_color: f.badge.trim() ? f.badge_color || '#E5484D' : null,
          image_url: image || null,
        },
        existing?.id,
      );
      if (notify && user) {
        // Bildirim zil ekranına düşer ve telefon bildirimi olarak gider; dokununca kayıt açılır
        const summary = (f.subtitle.trim() || f.body.trim()).slice(0, 140);
        try {
          await api.sendNotification(
            {
              title: moduleId === 'haberler' ? `Son dakika: ${f.title.trim()}` : f.title.trim(),
              body: summary,
              icon: m?.icon ?? 'bullhorn-outline',
              color: m?.color ?? '#5AB4F0',
              link: `/detay/${saved.id}`,
            },
            user.id,
          );
        } catch (e) {
          Alert.alert('Kaydedildi ama bildirim gönderilemedi', errorText(e));
        }
      }
      await refreshListings();
      router.back();
    } catch (e) {
      Alert.alert('Kaydedilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={existing ? 'Kaydı düzenle' : `Yeni: ${m?.name ?? ''}`}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
          {!existing && (
            <>
              <SectionTitle style={{ marginTop: 4 }}>Bölüm</SectionTitle>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {MODULES.filter((x) => x.kind === 'list').map((x) => (
                  <Chip key={x.id} label={x.name} active={x.id === moduleId} onPress={() => { setModuleId(x.id); set('category')(''); }} />
                ))}
              </ScrollView>
            </>
          )}

          {cats.length > 0 && (
            <>
              <SectionTitle>Kategori (filtrede görünür)</SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {cats.map((c) => (
                  <Chip key={c} label={c} active={f.category === c} onPress={() => set('category')(f.category === c ? '' : c)} />
                ))}
              </View>
            </>
          )}

          <SectionTitle>Kapak fotoğrafı</SectionTitle>
          <Pressable
            disabled={uploading}
            onPress={pickImage}
            style={[styles.imageBox, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            {image ? (
              <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : uploading ? null : (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Feather name="image" size={26} color={colors.textDim} />
                <Text style={{ color: colors.textDim, fontWeight: '600' }}>Galeriden fotoğraf seç</Text>
                <Text style={{ color: colors.textFaint, fontSize: 12 }}>Haber ve etkinlik kartlarında görünür</Text>
              </View>
            )}
            {uploading && <ActivityIndicator color={colors.accent} />}
          </Pressable>
          {!!image && (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <Button style={{ flex: 1 }} variant="ghost" icon="refresh-cw" label="Değiştir" disabled={uploading} onPress={pickImage} />
              <Button style={{ flex: 1 }} variant="ghost" icon="x" label="Kaldır" disabled={uploading} onPress={() => setImage('')} />
            </View>
          )}

          <View style={{ height: 16 }} />
          <Field label="Başlık *" value={f.title} onChangeText={set('title')} placeholder="Örn. Şifa Eczanesi" />
          <Field label="Alt satır" value={f.subtitle} onChangeText={set('subtitle')} placeholder="Örn. Nöbetçi · 24 saat" />
          <Field label="Açıklama" value={f.body} onChangeText={set('body')} multiline />
          <Field label="Telefon (arama düğmesi çıkar)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="0452 xxx xx xx" />
          <Field label="Adres" value={f.address} onChangeText={set('address')} />
          <Field label="Fiyat / ücret" value={f.price} onChangeText={set('price')} placeholder="Örn. 150 ₺ veya Ücretsiz" />
          <Field label="Tarih / saat metni" value={f.date_text} onChangeText={set('date_text')} placeholder="Örn. 14 Aralık · 20:00" />

          <SectionTitle>Haritada göster (isteğe bağlı)</SectionTitle>
          <Text style={{ color: colors.textFaint, fontSize: 12.5, marginBottom: 10 }}>
            Google Haritalar'da yere basılı tut, çıkan koordinatı (ör. 40.9849, 37.8784) kopyala. Ordu merkezi: {ORDU_CENTER.latitude}, {ORDU_CENTER.longitude}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field
                label="Enlem"
                value={f.lat}
                onChangeText={(v) => {
                  // Google Haritalar'dan "40.9849, 37.8784" yapıştırılırsa ikisini ayır
                  const pair = v.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s+(-?\d+(?:\.\d+)?)\s*$/);
                  if (pair) setF((s) => ({ ...s, lat: pair[1], lng: pair[2] }));
                  else set('lat')(v);
                }}
                keyboardType="numbers-and-punctuation"
                placeholder="40.98"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Boylam" value={f.lng} onChangeText={set('lng')} keyboardType="numbers-and-punctuation" placeholder="37.87" />
            </View>
          </View>
          {(!latOk || !lngOk || !f.lat !== !f.lng) && <Text style={{ color: colors.danger, marginBottom: 10 }}>Enlem ve boylamı ikisini birden, sayı olarak yaz.</Text>}

          <SectionTitle>Etiket (isteğe bağlı)</SectionTitle>
          <Field label="Etiket metni" value={f.badge} onChangeText={set('badge')} placeholder="Örn. Nöbetçi, ACİL, %50" />
          {!!f.badge.trim() && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              {BADGE_COLORS.map((c) => (
                <Chip key={c.value} label={c.label} active={(f.badge_color || '#E5484D') === c.value} onPress={() => set('badge_color')(c.value)} />
              ))}
            </View>
          )}

          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 14, borderColor: notify ? colors.accent : colors.border }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15.5 }}>
                {moduleId === 'haberler' ? 'Son dakika olarak bildir' : 'Herkese bildir'}
              </Text>
              <Text style={{ color: colors.textDim, fontSize: 13, marginTop: 2 }}>
                Kaydedince herkesin telefonuna bildirim gider. Yalnızca önemli haberler için aç.
              </Text>
            </View>
            <Switch value={notify} onValueChange={setNotify} trackColor={{ true: colors.accent, false: colors.border }} thumbColor="#fff" />
          </Card>
          <Button
            label={notify ? (existing ? 'Kaydet ve bildir' : 'Ekle ve bildir') : existing ? 'Kaydet' : 'Ekle'}
            icon={notify ? 'send' : 'check'}
            disabled={!valid || busy || uploading}
            onPress={save}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  imageBox: { height: 180, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderStyle: 'dashed', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
