import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { FlatList, View } from 'react-native';
import ItemCard from '../../components/ItemCard';
import { Button, Empty, IconButton, Screen } from '../../components/ui';
import { getModule } from '../../data/modules';
import { useApp } from '../../lib/store';

const TITLES: Record<string, string> = {
  etkinlik: 'Etkinliklerim',
  is: 'İş ilanlarım',
  pazar: 'İkinci el ilanlarım',
  kayip: 'Kayıp / buluntu ilanlarım',
  trafik: 'Trafik bildirimlerim',
  kan: 'Kan çağrılarım',
};

export default function MyRecords() {
  const { tip } = useLocalSearchParams<{ tip: string }>();
  const { myItems, requireLogin, signedIn } = useApp();
  const m = getModule(tip);
  const list = myItems.filter((i) => i.moduleId === tip);
  const add = () => requireLogin() && router.push({ pathname: '/ilan-ekle', params: { modul: tip } } as never);

  return (
    <Screen title={TITLES[tip] ?? 'Kayıtlarım'} right={<IconButton icon="plus" onPress={add} />}>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        renderItem={({ item }) => <ItemCard item={item} />}
        ListEmptyComponent={
          <View>
            <Empty icon={m?.icon ?? 'file-outline'} title={signedIn ? 'Henüz kaydın yok' : 'Giriş yapmadın'} text={signedIn ? 'Oluşturduğun ilan ve bildirimler burada listelenir.' : 'Kayıtlarını görmek için giriş yap.'} />
            <Button label={signedIn ? 'Yeni oluştur' : 'Giriş yap'} icon={signedIn ? 'plus' : 'log-in'} onPress={add} />
          </View>
        }
      />
    </Screen>
  );
}
