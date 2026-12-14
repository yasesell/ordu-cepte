import { router } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, Switch, View } from 'react-native';
import { Text } from '../components/Text';
import { SUPPORT } from '../components/SideMenu';
import { Card, Chip, Row, Screen, SectionTitle } from '../components/ui';
import { openUrl } from '../lib/actions';
import * as api from '../lib/api';
import { useApp } from '../lib/store';
import { errorText } from '../lib/supabase';

export default function Settings() {
  const { colors, themeMode, setThemeMode, notificationsOn, setNotificationsOn, clearLocalData, backend, user } = useApp();
  return (
    <Screen title="Ayarlar">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        <SectionTitle>Görünüm</SectionTitle>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Koyu" active={themeMode === 'dark'} onPress={() => setThemeMode('dark')} />
          <Chip label="Açık" active={themeMode === 'light'} onPress={() => setThemeMode('light')} />
          <Chip label="Sistem" active={themeMode === 'system'} onPress={() => setThemeMode('system')} />
        </View>

        <SectionTitle>Bildirimler</SectionTitle>
        <Card>
          <Row
            icon="bell-outline"
            color={colors.accent}
            title="Anlık bildirimler"
            subtitle="Kan çağrısı, kesinti, sipariş durumu"
            right={<Switch value={notificationsOn} onValueChange={setNotificationsOn} />}
          />
          <Row
            icon="map-marker-radius-outline"
            color="#2F9C8F"
            title="Mahallem ve bildirim türleri"
            subtitle="İlçe, mahalle, hangi bildirimlerin geleceği"
            onPress={() => router.push('/bildirim-tercihleri' as never)}
            last
          />
        </Card>

        <SectionTitle>Hakkında</SectionTitle>
        <Card>
          <Row icon="shield-check-outline" color={colors.textDim} title="Gizlilik politikası" onPress={() => openUrl(`${SUPPORT.web}/gizlilik.html`)} />
          <Row icon="file-document-outline" color={colors.textDim} title="Kullanım koşulları" onPress={() => openUrl(`${SUPPORT.web}/kosullar.html`)} />
          <Row icon="email-outline" color={colors.textDim} title="Bize yazın" onPress={() => openUrl(`mailto:${SUPPORT.email}`)} last />
        </Card>

        <SectionTitle>Veri</SectionTitle>
        <Card>
          <Row
            icon="delete-outline"
            color={colors.danger}
            title={backend ? 'Hesabımı sil' : 'Tüm verilerimi sil'}
            subtitle={backend ? 'Hesabın, ilanların, siparişlerin ve mesajların silinir' : 'İlanlar, siparişler, favoriler'}
            onPress={() => {
              if (backend && !user) return Alert.alert('Giriş yapmadın', 'Silinecek bir hesap yok.');
              Alert.alert(
                'Emin misin?',
                backend ? 'Hesabın ve tüm verilerin kalıcı olarak silinecek. Bu işlem geri alınamaz.' : 'Bu cihazdaki tüm Ordu Cepte verilerin silinecek. Geri alınamaz.',
                [
                  { text: 'Vazgeç', style: 'cancel' },
                  {
                    text: 'Sil',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        if (backend) await api.deleteMyAccount();
                        await clearLocalData();
                        Alert.alert('Silindi', backend ? 'Hesabın silindi.' : 'Verilerin silindi.');
                      } catch (e) {
                        Alert.alert('Silinemedi', errorText(e));
                      }
                    },
                  },
                ],
              );
            }}
            last
          />
        </Card>
        <Text style={{ color: colors.textFaint, textAlign: 'center', marginTop: 24 }}>Ordu Cepte 1.0.0</Text>
      </ScrollView>
    </Screen>
  );
}
