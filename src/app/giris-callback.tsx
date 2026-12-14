import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../components/Text';
import { Button } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useApp } from '../lib/store';

/**
 * Yedek ekran: Google dönüşü bir şekilde buraya düşerse oturumun kurulmasını kısa süre bekleyip
 * ana sayfaya geçer. Asla sonsuza kadar beklemez.
 */
export default function OAuthCallback() {
  const { colors } = useApp();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let alive = true;
    const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));
    const started = Date.now();
    const tick = async () => {
      if (!alive) return;
      const session = supabase ? (await supabase.auth.getSession()).data.session : null;
      if (session) return goHome();
      if (Date.now() - started > 8000) return setStuck(true);
      setTimeout(tick, 400);
    };
    void tick();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 24 }}>
      {stuck ? (
        <>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700', textAlign: 'center' }}>Google girişi tamamlanamadı</Text>
          <Text style={{ color: colors.textDim, textAlign: 'center', marginTop: 8 }}>Tekrar dene ya da e-posta ile giriş yap.</Text>
          <Button style={{ marginTop: 20, alignSelf: 'stretch' }} label="Giriş ekranına dön" onPress={() => router.replace('/giris')} />
        </>
      ) : (
        <ActivityIndicator color={colors.accent} />
      )}
    </View>
  );
}
