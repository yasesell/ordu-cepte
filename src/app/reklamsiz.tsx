import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { Button, Screen } from '../components/ui';
import { AD_FREE_PRODUCT, buyAdFree, FALLBACK_PRICE, IAP_SUPPORTED, manageSubscription, restorePurchases, startPremium, usePremium } from '../lib/premium';
import { useApp } from '../lib/store';

const PERKS = [
  { icon: 'eye-off' as const, text: 'Ana sayfada, listelerde ve detay sayfalarında hiç reklam görmezsin.' },
  { icon: 'zap' as const, text: 'Sayfalar reklam yüklemediği için daha hızlı açılır, daha az veri harcar.' },
  { icon: 'heart' as const, text: 'Ordu Cepte’nin gelişmesine doğrudan destek olursun.' },
];

export default function AdFree() {
  const { colors } = useApp();
  const p = usePremium();

  useEffect(() => {
    void startPremium();
  }, []);

  return (
    <Screen title="Reklamsız kullan">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
        <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <MaterialCommunityIcons name={p.adFree ? 'check-decagram' : 'advertisements-off'} size={36} color={colors.accent} />
        </View>

        {p.adFree ? (
          <>
            <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>Reklamsız kullanıyorsun</Text>
            <Text style={{ color: colors.textDim, fontSize: 15.5, marginTop: 8, lineHeight: 22 }}>
              Aboneliğin aktif. Desteğin için teşekkürler. Yenileme tarihini ve iptali Google Play’den yönetebilirsin.
            </Text>
            <Button style={{ marginTop: 24 }} label="Aboneliği yönet" icon="settings" variant="ghost" onPress={() => manageSubscription(AD_FREE_PRODUCT)} />
          </>
        ) : (
          <>
            <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}>Reklamları kaldır</Text>
            <Text style={{ color: colors.textDim, fontSize: 15.5, marginTop: 8, lineHeight: 22 }}>
              Yılda bir kez öde, Ordu Cepte’yi bir yıl boyunca reklamsız kullan.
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
              <Text style={{ color: colors.textDim, fontSize: 13.5 }}>Yıllık abonelik</Text>
              <Text style={{ color: colors.text, fontSize: 30, fontWeight: '800', marginTop: 2 }}>{p.adOffer?.price ?? FALLBACK_PRICE}</Text>
              <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>
                Ödeme Google Play hesabından alınır. Abonelik her yıl kendiliğinden yenilenir; yenilenmeden önce Google Play’den istediğin an iptal edebilirsin.
              </Text>
            </View>

            <Button
              style={{ marginTop: 18 }}
              label={p.busy ? 'Bekleniyor…' : 'Reklamsız ol'}
              icon="check"
              disabled={p.busy || !IAP_SUPPORTED}
              onPress={buyAdFree}
            />
            <Pressable onPress={restorePurchases} disabled={p.busy} style={{ alignSelf: 'center', marginTop: 16, padding: 6 }}>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>Satın alımı geri yükle</Text>
            </Pressable>
            {!IAP_SUPPORTED && (
              <Text style={{ color: colors.textDim, marginTop: 12, textAlign: 'center' }}>Reklamsız abonelik şimdilik yalnızca Android’de.</Text>
            )}
          </>
        )}

        {p.busy && <ActivityIndicator style={{ marginTop: 16 }} color={colors.accent} />}
        {!!p.message && <Text style={{ color: colors.textDim, marginTop: 16, fontSize: 14.5, textAlign: 'center', lineHeight: 20 }}>{p.message}</Text>}
      </ScrollView>
    </Screen>
  );
}
