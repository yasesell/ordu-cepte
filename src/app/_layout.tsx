import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../lib/store';

function Root() {
  const { colors, isDark } = useApp();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ilan-ekle" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="sepet" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="giris" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

/** Ekran çizilirken hata olursa uygulama kapanmak yerine hatayı gösterir */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#0E1525' }} contentContainerStyle={{ padding: 24, paddingTop: 80 }}>
      <Text style={{ color: '#F2F4F8', fontSize: 22, fontWeight: '800' }}>Bir hata oluştu</Text>
      <Text selectable style={{ color: '#F27A8A', marginTop: 12, fontSize: 14 }}>{error.message}</Text>
      <Text selectable style={{ color: '#626C84', marginTop: 12, fontSize: 11 }}>{error.stack?.slice(0, 1500)}</Text>
      <Pressable onPress={retry} style={{ marginTop: 24, backgroundColor: '#6FD3C1', padding: 14, borderRadius: 14, alignItems: 'center' }}>
        <Text style={{ color: '#06231E', fontWeight: '800' }}>Tekrar dene</Text>
      </Pressable>
    </ScrollView>
  );
}
