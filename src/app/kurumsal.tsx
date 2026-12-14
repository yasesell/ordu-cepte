import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { Button, Screen } from '../components/ui';
import {
  buyCorporate,
  CORPORATE_FALLBACK_PRICE,
  CORPORATE_PRODUCT,
  IAP_SUPPORTED,
  manageSubscription,
  restorePurchases,
  startPremium,
  usePremium,
} from '../lib/premium';
import { useApp } from '../lib/store';

const PERKS = [
  { icon: 'briefcase' as const, text: 'Firmalar, Kampanya ve Konaklama bölümlerinde kendi işletme sayfanı ve kampanyalarını aç.' },
  { icon: 'award' as const, text: 'Kayıtların "Kurumsal" rozetiyle bölümün en üstünde görünür.' },
  { icon: 'eye-off' as const, text: 'Reklamsız kullanım dahil.' },
  { icon: 'repeat' as const, text: 'Bireysel ve kurumsal hesabın arasında istediğin an geçiş yap.' },
];

const fmt = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

export default function Corporate() {
  const { colors, user, account, corporateUntil, requireLogin, switchAccount } = useApp();
  const p = usePremium();
  const active = !!corporateUntil && new Date(corporateUntil) > new Date();

  useEffect(() => {
    void startPremium();
  }, []);

  return (
    <Screen title="Kurumsal üyelik">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
        <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <MaterialCommunityIcons name={active ? 'check-decagram' : 'domain'} size={36} color={colors.accent} />
        </View>

        {active ? (
          <>
            <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>Kurumsal üyesin</Text>
            <Text style={{ color: colors.textDim, fontSize: 15.5, marginTop: 8, lineHeight: 22 }}>
              Üyeliğin {fmt(corporateUntil!)} tarihine kadar geçerli ve her yıl kendiliğinden yenilenir. İptal ve ödeme bilgileri Google Play’de.
            </Text>
            {account.type !== 'Kurumsal' && (
              <Button style={{ marginTop: 20 }} label="Kurumsal hesaba geç" icon="briefcase" onPress={() => switchAccount(account)} />
            )}
            <Button style={{ marginTop: 12 }} label="Aboneliği yönet" icon="settings" variant="ghost" onPress={() => manageSubscription(CORPORATE_PRODUCT)} />
          </>
        ) : (
          <>
            <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>İşletmeni Ordu Cepte’ye taşı</Text>
            <Text style={{ color: colors.textDim, fontSize: 15.5, marginTop: 8, lineHeight: 22 }}>
              Kurumsal hesap yıllık üyelikle açılır. Üyelik Ordu Cepte hesabına bağlanır; telefon değiştirsen de geçerli kalır.
            </Text>

            <View style={{ marginTop: 22, gap: 14 }}>
              {PERKS.map((k) => (
                <View key={k.text} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                  <Feather name={k.icon} size={18} color={colors.accent} style={{ marginTop: 2 }} />
                  <Text style={{ color: colors.text, fontSize: 15, flex: 1, lineHeight: 21 }}>{k.text}</Text>
                </View>
              ))}
            </View>

            <View style={{ marginTop: 26, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
              <Text style={{ color: colors.textDim, fontSize: 13.5 }}>Yıllık kurumsal üyelik</Text>
              <Text style={{ color: colors.text, fontSize: 30, fontWeight: '800', marginTop: 2 }}>{p.corpOffer?.price ?? CORPORATE_FALLBACK_PRICE}</Text>
              <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>
                Ödeme Google Play hesabından alınır. Üyelik her yıl kendiliğinden yenilenir; yenilenmeden önce Google Play’den istediğin an iptal edebilirsin.
              </Text>
            </View>

            <Button
              style={{ marginTop: 18 }}
              label={p.busy ? 'Bekleniyor…' : user ? 'Kurumsal üye ol' : 'Giriş yap ve üye ol'}
              icon="check"
              disabled={p.busy || !IAP_SUPPORTED}
              onPress={() => requireLogin() && buyCorporate()}
            />
            <Pressable onPress={() => requireLogin() && restorePurchases()} disabled={p.busy} style={{ alignSelf: 'center', marginTop: 16, padding: 6 }}>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>Satın alımı geri yükle</Text>
            </Pressable>
            {!IAP_SUPPORTED && (
              <Text style={{ color: colors.textDim, marginTop: 12, textAlign: 'center' }}>Kurumsal üyelik şimdilik yalnızca Android’de.</Text>
            )}
          </>
        )}

        {p.busy && <ActivityIndicator style={{ marginTop: 16 }} color={colors.accent} />}
        {!!p.message && <Text style={{ color: colors.textDim, marginTop: 16, fontSize: 14.5, textAlign: 'center', lineHeight: 20 }}>{p.message}</Text>}
      </ScrollView>
    </Screen>
  );
}
