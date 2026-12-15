import { router } from 'expo-router';
import { errorText } from '../../lib/supabase';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { Text } from '../../components/Text';
import { Button, Card, Field, Row, Screen, SectionTitle } from '../../components/ui';
import { useApp } from '../../lib/store';

export default function Profile() {
  const { colors, account, accounts, switchAccount, updateAccountName, orders, myItems, favorites, signedIn, backend, user, myShops, isAdmin } = useApp();
  const [name, setName] = useState(account.name);
  useEffect(() => setName(account.name), [account.name]);

  return (
    <Screen title="Profil" back={false}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        {!signedIn ? (
          <Card style={{ padding: 22, alignItems: 'center' }}>
            <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>Ordu Cepte'ye katıl</Text>
            <Text style={{ color: colors.textDim, textAlign: 'center', marginTop: 6, marginBottom: 16 }}>
              İlan vermek, sipariş takibi ve mesajlaşma için Google hesabınla ya da e-postanla giriş yap.
            </Text>
            <Button label="Giriş yap" icon="log-in" style={{ alignSelf: 'stretch' }} onPress={() => router.push('/giris')} />
          </Card>
        ) : (
        <>
        <Card style={{ padding: 20, alignItems: 'center' }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.accent, fontSize: 30, fontWeight: '800' }}>{account.name.slice(0, 2).toLocaleUpperCase('tr-TR')}</Text>
          </View>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 12 }}>{account.name}</Text>
          <Text style={{ color: colors.textDim, marginTop: 2 }}>{account.type} hesap{backend && user?.email ? ` · ${user.email}` : ''}</Text>
          <View style={{ flexDirection: 'row', marginTop: 18, gap: 28 }}>
            {[
              ['Sipariş', orders.length],
              ['İlan', myItems.length],
              ['Favori', favorites.length],
            ].map(([l, v]) => (
              <View key={String(l)} style={{ alignItems: 'center' }}>
                <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{v}</Text>
                <Text style={{ color: colors.textDim, fontSize: 13 }}>{l}</Text>
              </View>
            ))}
          </View>
        </Card>

        <SectionTitle>Hesaplar</SectionTitle>
        <Card>
          {accounts.map((a, i) => {
            const active = a.name === account.name && a.type === account.type;
            return (
              <Row
                key={a.type + a.name}
                icon={a.type === 'Kurumsal' ? 'domain' : 'account-outline'}
                color={active ? colors.accent : colors.textDim}
                title={a.name}
                subtitle={`${a.type} hesap${active ? ' · aktif' : ''}`}
                onPress={() => switchAccount(a)}
                last={i === accounts.length - 1}
              />
            );
          })}
        </Card>

        <SectionTitle>Bilgilerim</SectionTitle>
        <Field label="Görünen ad" value={name} onChangeText={setName} />
        <Button
          label="Kaydet"
          icon="check"
          disabled={!name.trim()}
          onPress={() =>
            updateAccountName(name.trim())
              .then(() => Alert.alert('Kaydedildi', 'Profil bilgilerin güncellendi.'))
              .catch((e) => Alert.alert('Kaydedilemedi', errorText(e)))
          }
        />
        </>
        )}

        <SectionTitle>Kısayollar</SectionTitle>
        <Card>
          <Row icon="silverware-fork-knife" color="#F2994A" title="Siparişlerim" onPress={() => router.push('/siparislerim/sofra')} />
          <Row icon="heart-outline" color="#F27A8A" title="Favorilerim" onPress={() => router.push('/favoriler')} />
          <Row icon="plus-circle-outline" color={colors.accent} title="Yeni ilan ver" onPress={() => router.push('/ilan-ekle')} />
          {isAdmin && <Row icon="shield-crown-outline" color="#F5A524" title="Yönetim paneli" onPress={() => router.push('/yonetim')} />}
          {myShops.length > 0 && <Row icon="store-cog-outline" color={colors.accent} title="İşletme paneli" onPress={() => router.push('/isletme')} />}
          <Row icon="advertisements-off" color="#12B8B0" title="Reklamsız kullan" subtitle="Yıllık 149,99 TL" onPress={() => router.push('/reklamsiz')} />
          {account.type === 'Kurumsal' && (
            <Row icon="storefront-outline" color="#2F9C8F" title="İşletmem" subtitle="Firma sayfaların ve kampanyaların" onPress={() => router.push('/isletmem' as never)} />
          )}
          <Row icon="domain" color="#5B8DEF" title="Kurumsal üyelik" subtitle="Yıllık 500 TL" onPress={() => router.push('/kurumsal' as never)} />
          <Row icon="cog-outline" color={colors.textDim} title="Ayarlar" onPress={() => router.push('/ayarlar')} last />
        </Card>
      </ScrollView>
    </Screen>
  );
}
