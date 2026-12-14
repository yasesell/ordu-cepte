import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '../../components/Text';
import AdminGuard from '../../components/AdminGuard';
import { Card, Row, Screen, SectionTitle } from '../../components/ui';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';

export default function AdminHome() {
  return (
    <AdminGuard title="Yönetim">
      <Dashboard />
    </AdminGuard>
  );
}

function Dashboard() {
  const { colors } = useApp();
  const [stats, setStats] = useState<api.AdminStats | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStats(await api.adminStats());
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => void load(), [load]));

  const tiles: [string, number | undefined, string?][] = [
    ['Üye', stats?.users, stats ? `+${stats.users_7d} bu hafta` : undefined],
    ['Bugünkü sipariş', stats?.orders_today, stats ? `${stats.orders_total} toplam` : undefined],
    ['Resmi kayıt', stats?.listings],
    ['Kullanıcı ilanı', stats?.user_listings],
  ];

  return (
    <Screen title="Yönetim">
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {tiles.map(([label, value, sub]) => (
            <Card key={label} style={{ width: '48%', flexGrow: 1, padding: 16 }}>
              <Text style={{ color: colors.textDim, fontSize: 13 }}>{label}</Text>
              <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 4 }}>{value ?? '—'}</Text>
              {sub && <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 2 }}>{sub}</Text>}
            </Card>
          ))}
        </View>

        <SectionTitle>İletişim</SectionTitle>
        <Card>
          <Row icon="cash-multiple" color="#12B8B0" title="Abonelik ve gelir" subtitle="Kurumsal ve reklamsız üyelikler, bitiş tarihleri" onPress={() => router.push('/yonetim/abonelikler' as never)} />
          <Row icon="bullhorn-outline" color="#5AB4F0" title="Bildirim gönder" subtitle="Tüm kullanıcıların zil ekranına düşer" onPress={() => router.push('/yonetim/bildirim')} />
          <Row icon="clipboard-text-outline" color="#E9B44C" title="Vatandaş talepleri" subtitle="Yol, çöp, aydınlatma şikâyetleri" onPress={() => router.push('/yonetim/talepler' as never)} last />
        </Card>

        <SectionTitle>İçerik</SectionTitle>
        <Card>
          <Row icon="hospital-box-outline" color="#E05A6D" title="Nöbetçi eczaneler" subtitle="Bugünün ve yarının nöbet listesi" onPress={() => router.push('/yonetim/nobetci' as never)} />
          <Row icon="bus" color="#3D8BD0" title="Otobüs hatları" subtitle="Güzergâh, durak ve kalkış saatleri" onPress={() => router.push('/yonetim/otobus' as never)} />
          <Row icon="rss" color="#4F78C8" title="Haber kaynakları" subtitle="RSS kaynakları, 30 dakikada bir otomatik" onPress={() => router.push('/yonetim/haber-kaynaklari' as never)} />
          <Row icon="pill" color="#F27A8A" title="Şehir kayıtları" subtitle="Eczane, haber, kampanya, duyuru, kesinti…" onPress={() => router.push('/yonetim/kayitlar')} />
          <Row icon="flag-outline" color="#F5A524" title="İlan denetimi" subtitle="Kullanıcıların verdiği ilanlar" onPress={() => router.push({ pathname: '/yonetim/kayitlar', params: { kullanici: '1' } } as never)} />
          <Row icon="storefront-outline" color="#5BD69B" title="İşletmeler ve menüler" subtitle={stats ? `${stats.shops} işletme` : 'Sofra ve Çiçek'} onPress={() => router.push('/yonetim/isletmeler')} last />
        </Card>

        <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 18, lineHeight: 18 }}>
          Yaptığın değişiklikler herkesin uygulamasında listeyi aşağı çekip yenileyince ya da uygulamayı yeniden açınca görünür. Bildirimler anında düşer.
        </Text>
      </ScrollView>
    </Screen>
  );
}
