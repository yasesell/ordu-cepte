import { router } from 'expo-router';
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ItemCard from '../components/ItemCard';
import { Text } from '../components/Text';
import { Button, Card, Empty, Screen, SectionTitle } from '../components/ui';
import { useApp } from '../lib/store';

const BUSINESS = ['firmalar', 'kampanya', 'otel'];

/** Kurumsal üyelerin işletme sayfaları ve kampanyaları */
export default function MyBusiness() {
  const { colors, myItems, account, corporateUntil, signedIn } = useApp();
  const insets = useSafeAreaInsets();
  const corporate = account.type === 'Kurumsal';
  const mine = myItems.filter((i) => BUSINESS.includes(i.moduleId));
  const pages = mine.filter((i) => i.moduleId !== 'kampanya');
  const campaigns = mine.filter((i) => i.moduleId === 'kampanya');

  if (!signedIn || !corporate) {
    return (
      <Screen title="İşletmem">
        <Empty
          icon="storefront-outline"
          title="İşletme sayfası kurumsal üyelere açık"
          text="Kurumsal üyelikle Firmalar ve Kampanya bölümlerinde kendi sayfanı açar, kayıtlarını rozetle listenin üstünde gösterirsin."
        />
        <View style={{ paddingHorizontal: 16 }}>
          <Button label="Kurumsal üyeliği incele" icon="briefcase" onPress={() => router.push('/kurumsal' as never)} />
        </View>
      </Screen>
    );
  }

  const until = corporateUntil ? new Date(corporateUntil).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  return (
    <Screen title="İşletmem">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>
        <Card style={{ padding: 16, gap: 6 }}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>Kayıtların listenin üstünde</Text>
          <Text style={{ color: colors.textDim, fontSize: 13.5, lineHeight: 19 }}>
            Açtığın sayfalar ve kampanyalar "Kurumsal" rozetiyle, kendi bölümlerinde en üstte görünür{until ? ` (üyeliğin ${until} tarihine kadar)` : ''}. En fazla 10 kayıt açabilirsin.
          </Text>
        </Card>

        <SectionTitle>İşletme sayfaları</SectionTitle>
        {pages.length === 0 ? (
          <Text style={{ color: colors.textDim, marginBottom: 10 }}>Henüz işletme sayfan yok.</Text>
        ) : (
          pages.map((i) => <ItemCard key={i.id} item={i} />)
        )}
        <Button variant="ghost" icon="plus" label="İşletme sayfası aç" onPress={() => router.push({ pathname: '/ilan-ekle', params: { modul: 'firmalar' } } as never)} />

        <SectionTitle>Kampanyalar</SectionTitle>
        {campaigns.length === 0 ? (
          <Text style={{ color: colors.textDim, marginBottom: 10 }}>Henüz kampanyan yok. İndirim ya da fırsat ekle; Fırsatlar bölümünde görünür.</Text>
        ) : (
          campaigns.map((i) => <ItemCard key={i.id} item={i} />)
        )}
        <Button variant="ghost" icon="plus" label="Kampanya ekle" onPress={() => router.push({ pathname: '/ilan-ekle', params: { modul: 'kampanya' } } as never)} />
      </ScrollView>
    </Screen>
  );
}
