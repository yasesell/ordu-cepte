import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../components/Text';
import AdminGuard from '../../components/AdminGuard';
import { Button, Card, Chip, Field, Screen, SectionTitle } from '../../components/ui';
import type { IconName } from '../../data/modules';
import { MODULES, moduleHref } from '../../data/modules';
import * as api from '../../lib/api';
import { DISTRICTS } from '../../lib/prefs';
import { useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

const TYPES: { label: string; icon: IconName; color: string; category: api.NotificationCategory }[] = [
  { label: 'Duyuru', icon: 'bullhorn-outline', color: '#5AB4F0', category: 'duyuru' },
  { label: 'Acil', icon: 'alert-octagon-outline', color: '#E5484D', category: 'duyuru' },
  { label: 'Kan çağrısı', icon: 'water-outline', color: '#E5484D', category: 'duyuru' },
  { label: 'Hava uyarısı', icon: 'weather-lightning-rainy', color: '#E9B44C', category: 'hava' },
  { label: 'Haber', icon: 'newspaper-variant-outline', color: '#4F78C8', category: 'haber' },
  { label: 'Kampanya', icon: 'sale', color: '#F27A8A', category: 'duyuru' },
  { label: 'Etkinlik', icon: 'calendar-month-outline', color: '#E08CE8', category: 'etkinlik' },
];

const LINKS = [{ label: 'Bağlantı yok', href: '' }, ...MODULES.map((m) => ({ label: m.name, href: moduleHref(m) }))];

export default function SendNotification() {
  return (
    <AdminGuard title="Bildirim gönder">
      <Composer />
    </AdminGuard>
  );
}

function Composer() {
  const { colors, user, notifications, refreshNotifications } = useApp();
  const [type, setType] = useState(TYPES[0]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('');
  const [district, setDistrict] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = () =>
    Alert.alert('Bildirimi gönder', `"${title.trim()}" ${district ? `${district} ilçesini seçmiş ya da ilçe seçmemiş` : 'tüm'} kullanıcılara gönderilecek. "${type.label}" bildirimlerini kapatanlara gitmez.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Gönder',
        onPress: async () => {
          if (!user) return;
          setBusy(true);
          try {
            await api.sendNotification(
              { title: title.trim(), body: body.trim(), icon: type.icon, color: type.color, link, category: type.category, district },
              user.id,
            );
            setTitle('');
            setBody('');
            setLink('');
            await refreshNotifications();
            Alert.alert('Gönderildi', 'Bildirim herkesin zil ekranına düştü.');
          } catch (e) {
            Alert.alert('Gönderilemedi', errorText(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);

  const remove = (n: api.AppNotification) =>
    Alert.alert('Bildirimi sil', `"${n.title}" herkesin listesinden kaldırılacak.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () =>
          api
            .deleteNotification(n.id)
            .then(refreshNotifications)
            .catch((e) => Alert.alert('Silinemedi', errorText(e))),
      },
    ]);

  return (
    <Screen title="Bildirim gönder">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <SectionTitle style={{ marginTop: 4 }}>Tür</SectionTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TYPES.map((t) => (
              <Chip key={t.label} label={t.label} active={t.label === type.label} onPress={() => setType(t)} />
            ))}
          </View>

          <View style={{ height: 16 }} />
          <Field label="Başlık" value={title} onChangeText={setTitle} maxLength={120} placeholder="Örn. Yarın su kesintisi var" />
          <Field label="Mesaj (isteğe bağlı)" value={body} onChangeText={setBody} maxLength={1000} multiline placeholder="Detaylar" />

          <Text style={{ color: colors.textDim, fontSize: 13, marginBottom: 6, fontWeight: '600' }}>Dokununca açılacak bölüm</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
            {LINKS.map((l) => (
              <Chip key={l.label} label={l.label} active={l.href === link} onPress={() => setLink(l.href)} />
            ))}
          </ScrollView>

          <Text style={{ color: colors.textDim, fontSize: 13, marginBottom: 6, fontWeight: '600' }}>Kime</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 14 }}>
            <Chip label="Tüm Ordu" active={!district} onPress={() => setDistrict(null)} />
            {DISTRICTS.map((d) => (
              <Chip key={d} label={d} active={district === d} onPress={() => setDistrict(d)} />
            ))}
          </ScrollView>

          <Text style={{ color: colors.textDim, fontSize: 13, marginBottom: 6, fontWeight: '600' }}>Önizleme</Text>
          <Card style={{ flexDirection: 'row', gap: 14, padding: 14, marginBottom: 16 }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: type.color + '26', alignItems: 'center', justifyContent: 'center' }}>
              <MaterialCommunityIcons name={type.icon} size={22} color={type.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15.5 }}>{title.trim() || 'Başlık'}</Text>
              {!!body.trim() && <Text style={{ color: colors.textDim, marginTop: 3 }}>{body.trim()}</Text>}
            </View>
          </Card>

          <Button label="Herkese gönder" icon="send" disabled={title.trim().length < 2 || busy} onPress={send} />
          <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 8 }}>
            Uygulama içi bildirimdir: uygulamayı açan herkes zilde görür. Telefon bildirim çubuğu için Firebase kurulumu gerekir.
          </Text>

          <SectionTitle>Gönderilenler</SectionTitle>
          {notifications.length === 0 && <Text style={{ color: colors.textDim }}>Henüz bildirim yok.</Text>}
          {notifications.map((n) => (
            <Card key={n.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginBottom: 8 }}>
              <MaterialCommunityIcons name={n.icon as IconName} size={22} color={n.color} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700' }}>{n.title}</Text>
                <Text style={{ color: colors.textFaint, fontSize: 12 }}>
                  {new Date(n.created_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              <Pressable hitSlop={10} onPress={() => remove(n)}>
                <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.danger} />
              </Pressable>
            </Card>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
