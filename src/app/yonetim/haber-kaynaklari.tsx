import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Text } from '../../components/Text';
import { Button, Card, Chip, Field, Screen, SectionTitle } from '../../components/ui';
import { getModule } from '../../data/modules';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

export default function FeedsAdmin() {
  return (
    <AdminGuard title="Haber kaynakları">
      <Feeds />
    </AdminGuard>
  );
}

const CATS = (getModule('haberler')?.filters ?? []).filter((c) => c !== 'Tümü');

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'henüz çekilmedi';

function Feeds() {
  const { colors, refreshListings } = useApp();
  const insets = useSafeAreaInsets();
  const [feeds, setFeeds] = useState<api.NewsFeed[]>([]);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [cat, setCat] = useState<string>('Gündem');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setFeeds(await api.adminFetchFeeds());
    } catch (e) {
      Alert.alert('Kaynaklar alınamadı', errorText(e));
    }
  }, []);
  useFocusEffect(useCallback(() => void load(), [load]));

  const add = async () => {
    setBusy(true);
    try {
      await api.adminSaveFeed({ name: name.trim(), url: url.trim(), category: cat });
      setName('');
      setUrl('');
      await load();
    } catch (e) {
      Alert.alert('Eklenemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const syncNow = async () => {
    setBusy(true);
    try {
      const report = await api.adminSyncNews();
      await Promise.all([load(), refreshListings()]);
      const lines = Object.entries(report).map(([k, v]) => `${k}: ${typeof v === 'number' ? `${v} haber` : v}`);
      Alert.alert('Haberler çekildi', lines.join('\n') || 'Etkin kaynak yok.');
    } catch (e) {
      Alert.alert('Çekilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = (f: api.NewsFeed) =>
    Alert.alert('Kaynağı sil', `"${f.name}" silinsin mi? Daha önce gelen haberler kalır.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.adminDeleteFeed(f.id);
            await load();
          } catch (e) {
            Alert.alert('Silinemedi', errorText(e));
          }
        },
      },
    ]);

  const validUrl = /^https?:\/\/\S+\.\S+/.test(url.trim());

  return (
    <Screen title="Haber kaynakları">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textDim, fontSize: 14, lineHeight: 20 }}>
          Eklediğin RSS kaynakları 30 dakikada bir çekilir. Haberler başlık, kısa özet ve kaynağa bağlantı olarak görünür; tam metin kopyalanmaz.
          Yalnızca izin aldığın ya da RSS'ini herkese açık yayınlayan siteleri ekle.
        </Text>

        <SectionTitle>Kaynaklar</SectionTitle>
        <Card>
          {feeds.length === 0 ? (
            <Text style={{ color: colors.textDim, padding: 16 }}>Henüz kaynak yok.</Text>
          ) : (
            feeds.map((f, i) => (
              <View key={f.id} style={{ padding: 14, gap: 4, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>{f.name}</Text>
                    <Text style={{ color: colors.textFaint, fontSize: 12 }} numberOfLines={1}>{f.url}</Text>
                  </View>
                  <Switch
                    value={f.is_active}
                    accessibilityLabel={`${f.name} etkin`}
                    onValueChange={async (v) => {
                      try {
                        await api.adminToggleFeed(f.id, v);
                        await load();
                      } catch (e) {
                        Alert.alert('Değiştirilemedi', errorText(e));
                      }
                    }}
                  />
                </View>
                <Text style={{ color: f.last_error ? colors.danger : colors.textDim, fontSize: 12.5 }}>
                  {f.last_error ? `Son deneme başarısız: ${f.last_error}` : `Son çekim: ${when(f.last_fetched_at)}${f.last_count != null ? ` · ${f.last_count} haber` : ''}`}
                </Text>
                <Text onPress={() => remove(f)} style={{ color: colors.danger, fontSize: 13, fontWeight: '600', alignSelf: 'flex-start', paddingVertical: 4 }}>
                  Sil
                </Text>
              </View>
            ))
          )}
        </Card>
        <Button style={{ marginTop: 12 }} variant="ghost" icon="refresh-cw" label="Şimdi çek" disabled={busy || feeds.length === 0} onPress={syncNow} />

        <SectionTitle>Kaynak ekle</SectionTitle>
        <Field label="Kaynak adı" value={name} onChangeText={setName} placeholder="Örn. Ordu Olay" />
        <Field label="RSS adresi" value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" placeholder="https://…/rss" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {CATS.map((c) => (
            <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
          ))}
        </View>
        <Button label="Kaynağı ekle" icon="plus" disabled={busy || name.trim().length < 2 || !validUrl} onPress={add} />
      </ScrollView>
    </Screen>
  );
}
