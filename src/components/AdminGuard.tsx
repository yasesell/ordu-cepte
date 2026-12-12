import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { useApp } from '../lib/store';
import { Button, Empty, Screen } from './ui';

/** Yönetici olmayanlara ekranı göstermez. Asıl koruma veritabanındadır; bu yalnızca arayüz içindir. */
export default function AdminGuard({ title, children }: { title: string; children: React.ReactNode }) {
  const { isAdmin, backend, signedIn } = useApp();
  if (isAdmin) return <>{children}</>;
  return (
    <Screen title={title}>
      <Empty
        icon="shield-lock-outline"
        title="Yetkin yok"
        text={!backend ? 'Yönetim paneli yalnızca canlı veritabanı bağlıyken çalışır.' : signedIn ? 'Bu bölüm yalnızca yöneticilere açık.' : 'Yönetici hesabınla giriş yap.'}
      />
      {backend && !signedIn && (
        <View style={{ paddingHorizontal: 16 }}>
          <Button label="Giriş yap" icon="log-in" onPress={() => router.push('/giris')} />
        </View>
      )}
    </Screen>
  );
}
