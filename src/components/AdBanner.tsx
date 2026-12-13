import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { ADS_ENABLED, adUnit, type AdSlot, useAdsReady } from '../lib/ads';
import { usePremium } from '../lib/premium';
import { useApp } from '../lib/store';
import { Text } from './Text';

/**
 * Sayfa akışının içine yerleşen banner reklam.
 * Reklam yüklenmezse hiç yer kaplamaz; yüklenince küçük bir "Reklam" etiketiyle görünür.
 */
export default function AdBanner({
  slot,
  inset = 0,
  parentPadding = 0,
  style,
}: {
  slot: AdSlot;
  /** reklamın kendi yan boşluğu */
  inset?: number;
  /** reklamı içeren kutunun yan boşluğu (genişlik hesabı için) */
  parentPadding?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, account } = useApp();
  const { adFree } = usePremium();
  const ready = useAdsReady();
  const { width } = useWindowDimensions();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Reklamsız aboneler ve kurumsal üyeler reklam görmez
  if (!ADS_ENABLED || adFree || account.type === 'Kurumsal' || !ready || failed) return null;

  return (
    <View style={[{ marginHorizontal: inset, marginVertical: loaded ? 14 : 0 }, style]}>
      {loaded ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <Text style={{ color: colors.textFaint, fontSize: 11 }}>Reklam</Text>
          <Pressable onPress={() => router.push('/reklamsiz')} hitSlop={8}>
            <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '600' }}>Reklamları kaldır</Text>
          </Pressable>
        </View>
      ) : null}
      <View style={{ borderRadius: 14, overflow: 'hidden', alignItems: 'center' }}>
        <BannerAd
          unitId={adUnit(slot)}
          size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
          width={Math.floor(width - (inset + parentPadding) * 2)}
          maxHeight={120}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => setFailed(true)}
        />
      </View>
    </View>
  );
}
