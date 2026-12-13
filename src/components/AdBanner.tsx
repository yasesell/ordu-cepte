import React, { useState } from 'react';
import { StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { ADS_ENABLED, adUnit, type AdSlot, useAdsReady } from '../lib/ads';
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
  const { colors } = useApp();
  const ready = useAdsReady();
  const { width } = useWindowDimensions();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!ADS_ENABLED || !ready || failed) return null;

  return (
    <View style={[{ marginHorizontal: inset, marginVertical: loaded ? 14 : 0 }, style]}>
      {loaded && <Text style={{ color: colors.textFaint, fontSize: 11, marginBottom: 6 }}>Reklam</Text>}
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
