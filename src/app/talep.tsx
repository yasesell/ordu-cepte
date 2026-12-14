import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../components/Text';
import { Badge, Button, Card, Chip, Empty, Field, Screen, SectionTitle } from '../components/ui';
import { callPhone } from '../lib/actions';
import * as api from '../lib/api';
import { DISTRICTS, usePrefs } from '../lib/prefs';
import { useApp } from '../lib/store';
import { errorText } from '../lib/supabase';

const STATUS_COLOR: Record<api.CityReport['status'], string> = {
  Alındı: '#5AB4F0',
  İnceleniyor: '#E9B44C',
  'Belediyeye iletildi': '#7A6DE3',
  Çözüldü: '#45B585',
  Reddedildi: '#EF6461',
};

/** Şehir talepleri: yol, çöp, aydınlatma… Fotoğraflı ve konumlu bildirim + kendi taleplerinin durumu */
export default function CityReports() {
  const { colors, user, backend, signedIn, requireLogin } = useApp();
  const insets = useSafeAreaInsets();
  const prefs = usePrefs();
  const [tab, setTab] = useState<'yeni' | 'taleplerim'>('yeni');
  const [mine, setMine] = useState<api.CityReport[]>([]);
  const [category, setCategory] = useState<api.CityReport['category'] | null>(null);
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState<string | null>(prefs.district);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user || !backend) return;
    try {
      setMine(await api.fetchCityReports(user.id));
    } catch {}
  }, [user, backend]);
  useFocusEffect(useCallback(() => void load(), [load]));

  const locate = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Konum izni gerekli', 'Konumu eklemek için izin ver ya da adresi elle yaz.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      const [place] = await Location.reverseGeocodeAsync(pos.coords).catch(() => []);
      if (place && !address.trim()) {
        setAddress([place.district, place.street, place.streetNumber].filter(Boolean).join(' '));
      }
    } catch {
      Alert.alert('Konum alınamadı', 'Adresi elle yazabilirsin.');
    } finally {
      setLocating(false);
    }
  };

  const addPhoto = async () => {
    if (!user) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    if (a.fileSize && a.fileSize > 5 * 1024 * 1024) return Alert.alert('Fotoğraf çok büyük', 'En fazla 5 MB olabilir.');
    setUploading(true);
    try {
      const url = await api.uploadMyListingImage(user.id, a.uri, a.mimeType ?? 'image/jpeg');
      setPhotos((p) => [...p, url].slice(0, 3));
    } catch (e) {
      Alert.alert('Fotoğraf yüklenemedi', errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!requireLogin() || !user || !category) return;
    setBusy(true);
    try {
      const r = await api.createCityReport(user.id, {
        category,
        description: description.trim(),
        images: photos,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        address: address.trim() || null,
        district,
      });
      setCategory(null);
      setDescription('');
      setAddress('');
      setCoords(null);
      setPhotos([]);
      await load();
      setTab('taleplerim');
      Alert.alert('Talebin alındı', `Takip numaran #${r.code}. Durumu değişince bildirim gelir.`);
    } catch (e) {
      Alert.alert('Gönderilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!signedIn) {
    return (
      <Screen title="Talep ve şikâyet">
        <Empty icon="clipboard-text-outline" title="Giriş yapmalısın" text="Talebinin durumunu sana bildirebilmemiz için giriş yap." />
        <View style={{ paddingHorizontal: 16 }}>
          <Button label="Giriş yap" icon="log-in" onPress={() => router.push('/giris')} />
        </View>
      </Screen>
    );
  }

  const valid = !!category && description.trim().length >= 10 && (!!coords || address.trim().length >= 5);

  return (
    <Screen title="Talep ve şikâyet">
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
        <Chip label="Yeni talep" active={tab === 'yeni'} onPress={() => setTab('yeni')} />
        <Chip label={`Taleplerim${mine.length ? ` (${mine.length})` : ''}`} active={tab === 'taleplerim'} onPress={() => setTab('taleplerim')} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {tab === 'yeni' ? (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
            <Card style={{ padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <MaterialCommunityIcons name="information-outline" size={22} color={colors.accent} />
              <Text style={{ color: colors.textDim, flex: 1, fontSize: 13, lineHeight: 18 }}>
                Talebin Ordu Cepte yönetimine ulaşır ve gerekirse belediyeye iletilir. Acil durumda ALO 153'ü ara.
              </Text>
              <Text onPress={() => callPhone('153')} style={{ color: colors.accent, fontWeight: '800', padding: 6 }}>153</Text>
            </Card>

            <SectionTitle>Konu</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {api.REPORT_CATEGORIES.map((c) => (
                <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
              ))}
            </View>

            <View style={{ height: 14 }} />
            <Field label="Ne oldu?" value={description} onChangeText={setDescription} multiline maxLength={1500} placeholder="Örn. Sokak lambası 3 gündür yanmıyor" />

            <SectionTitle>Yer</SectionTitle>
            <Button
              variant="ghost"
              icon="crosshair"
              label={locating ? 'Konum alınıyor…' : coords ? 'Konum eklendi · yenile' : 'Bulunduğum konumu ekle'}
              disabled={locating}
              onPress={locate}
            />
            <View style={{ height: 10 }} />
            <Field label="Adres ya da tarif" value={address} onChangeText={setAddress} placeholder="Mahalle, sokak, yakınındaki bir yer" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 6 }}>
              {DISTRICTS.map((d) => (
                <Chip key={d} label={d} active={district === d} onPress={() => setDistrict(d)} />
              ))}
            </ScrollView>

            <SectionTitle>{`Fotoğraf (${photos.length}/3)`}</SectionTitle>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {photos.map((uri) => (
                <View key={uri} style={{ width: 90, height: 90, borderRadius: 14, overflow: 'hidden' }}>
                  <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" />
                  <Pressable
                    onPress={() => setPhotos((p) => p.filter((x) => x !== uri))}
                    accessibilityLabel="Fotoğrafı kaldır"
                    style={{ position: 'absolute', right: 5, top: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Feather name="x" size={14} color="#fff" />
                  </Pressable>
                </View>
              ))}
              {photos.length < 3 && (
                <Pressable
                  onPress={addPhoto}
                  disabled={uploading}
                  accessibilityLabel="Fotoğraf ekle"
                  style={{ width: 90, height: 90, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
                >
                  {uploading ? <ActivityIndicator color={colors.accent} /> : <Feather name="camera" size={22} color={colors.textDim} />}
                </Pressable>
              )}
            </View>

            <Button style={{ marginTop: 20 }} label={busy ? 'Gönderiliyor…' : 'Talebi gönder'} icon="send" disabled={!valid || busy || uploading} onPress={submit} />
            {!valid && (
              <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 8 }}>Konu seç, en az 10 karakter yaz ve konum ya da adres ekle.</Text>
            )}
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30, gap: 12 }}>
            {mine.length === 0 ? (
              <Empty icon="clipboard-text-outline" title="Henüz talebin yok" />
            ) : (
              mine.map((r) => (
                <Card key={r.id} style={{ padding: 16, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: colors.text, fontWeight: '800' }}>#{r.code} · {r.category}</Text>
                    <Badge label={r.status} color={STATUS_COLOR[r.status]} />
                  </View>
                  <Text style={{ color: colors.text }}>{r.description}</Text>
                  {!!r.address && <Text style={{ color: colors.textDim, fontSize: 13 }}>{r.address}</Text>}
                  {!!r.admin_note && (
                    <Text style={{ color: colors.accent, fontSize: 13.5 }}>Yanıt: {r.admin_note}</Text>
                  )}
                  <Text style={{ color: colors.textFaint, fontSize: 12 }}>
                    {new Date(r.created_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </Card>
              ))
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}
