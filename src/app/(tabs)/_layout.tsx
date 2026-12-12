import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../lib/store';

const TABS: { name: string; label: string; icon: React.ComponentProps<typeof Feather>['name']; center?: boolean }[] = [
  { name: 'index', label: 'Ana Sayfa', icon: 'home' },
  { name: 'kesfet', label: 'Keşfet', icon: 'compass' },
  { name: 'tumu', label: '', icon: 'grid', center: true },
  { name: 'kaydir', label: 'Kaydır', icon: 'film' },
  { name: 'profil', label: 'Profil', icon: 'user' },
];

export default function TabsLayout() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={({ state, navigateToTab }) => (
        <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
          <View style={[styles.bar, { backgroundColor: colors.surface + 'F2', borderColor: colors.border }]}>
            {TABS.map((t) => {
              const index = state.routes.findIndex((r) => r.name === t.name);
              const focused = state.index === index;
              const onPress = () => {
                const route = state.routes[index];
                if (!route) return;
                if (!focused) navigateToTab(route.key);
              };
              if (t.center) {
                return (
                  <Pressable key={t.name} onPress={onPress} style={[styles.center, { backgroundColor: colors.accentSoft }]}>
                    <Feather name={t.icon} size={28} color={colors.text} />
                  </Pressable>
                );
              }
              const c = focused ? colors.text : colors.textDim;
              return (
                <Pressable key={t.name} onPress={onPress} style={styles.item}>
                  <Feather name={t.icon} size={24} color={c} />
                  <Text style={{ color: c, fontSize: 12, marginTop: 4, fontWeight: focused ? '700' : '500' }}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14 },
  bar: { flexDirection: 'row', alignItems: 'center', borderRadius: 32, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 6 },
  item: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  center: { width: 66, height: 60, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginHorizontal: 6 },
});
