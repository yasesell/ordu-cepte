import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../components/Text';
import { useApp } from '../../lib/store';

const TABS: { name: string; label: string; icon: React.ComponentProps<typeof Feather>['name'] }[] = [
  { name: 'index', label: 'Ana sayfa', icon: 'home' },
  { name: 'kesfet', label: 'Keşfet', icon: 'compass' },
  { name: 'tumu', label: 'Hizmetler', icon: 'grid' },
  { name: 'kaydir', label: 'Kaydır', icon: 'play-circle' },
  { name: 'profil', label: 'Profil', icon: 'user' },
];

export default function TabsLayout() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={({ state, navigateToTab }) => (
        <View style={[styles.bar, { backgroundColor: colors.bg, borderColor: colors.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
          {TABS.map((t) => {
            const index = state.routes.findIndex((r) => r.name === t.name);
            const focused = state.index === index;
            const c = focused ? colors.text : colors.textFaint;
            return (
              <Pressable
                key={t.name}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={t.label}
                onPress={() => {
                  const route = state.routes[index];
                  if (route && !focused) navigateToTab(route.key);
                }}
                style={styles.item}
              >
                <View style={[styles.indicator, focused && { backgroundColor: colors.accent }]} />
                <Feather name={t.icon} size={22} color={c} />
                <Text style={{ color: c, fontSize: 11.5, marginTop: 4, fontWeight: focused ? '700' : '500' }}>{t.label}</Text>
              </Pressable>
            );
          })}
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
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 0 },
  item: { flex: 1, alignItems: 'center', paddingTop: 8 },
  indicator: { width: 22, height: 3, borderRadius: 2, marginBottom: 7 },
});
