import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { ORDU_CENTER } from '../data/items';
import { getModule, MODULES } from '../data/modules';
import { useApp, useItems } from '../lib/store';
import { darkMapStyle } from '../lib/theme';
import { Chip } from './ui';

type Filter = 'Tümü' | 'Yerler' | 'Firmalar' | string;

export default function CityMap({ fullscreen = false, initialFilter = 'Tümü' }: { fullscreen?: boolean; initialFilter?: Filter }) {
  const { colors, isDark } = useApp();
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const all = useItems();

  const mapModules = MODULES.filter((m) => m.onMap);
  const filters: Filter[] = fullscreen ? ['Tümü', 'Yerler', 'Firmalar', ...mapModules.map((m) => m.name)] : ['Tümü', 'Yerler', 'Firmalar'];

  const points = useMemo(
    () =>
      all.filter((i) => i.lat && i.lng).filter((i) => {
        const m = getModule(i.moduleId);
        if (!m?.onMap) return false;
        if (filter === 'Tümü') return true;
        if (filter === 'Yerler') return m.mapGroup === 'yer';
        if (filter === 'Firmalar') return m.mapGroup === 'firma';
        return m.name === filter;
      }),
    [filter, all],
  );

  return (
    <View style={fullscreen ? { flex: 1 } : [styles.box, { borderColor: colors.border }]}>
      <MapView
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        customMapStyle={isDark ? darkMapStyle : []}
        userInterfaceStyle={isDark ? 'dark' : 'light'}
        initialRegion={{ ...ORDU_CENTER, latitudeDelta: fullscreen ? 0.06 : 0.05, longitudeDelta: fullscreen ? 0.06 : 0.05 }}
        showsUserLocation
        toolbarEnabled={false}
      >
        {points.map((p) => {
          const m = getModule(p.moduleId)!;
          return (
            <Marker
              key={p.id}
              coordinate={{ latitude: p.lat!, longitude: p.lng! }}
              title={p.title}
              description={p.subtitle}
              onCalloutPress={() => router.push(`/detay/${p.id}` as never)}
              tracksViewChanges={false}
            >
              <View style={[styles.pin, { backgroundColor: m.color, borderColor: colors.bg }]}>
                <MaterialCommunityIcons name={m.icon} size={16} color="#0E1525" />
              </View>
            </Marker>
          );
        })}
      </MapView>

      <View style={[styles.topBar, fullscreen && { top: 8 }]} pointerEvents="box-none">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 70 }}>
          {filters.map((f) => (
            <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </ScrollView>
      </View>
      {!fullscreen && (
        <Pressable
          onPress={() => router.push('/harita')}
          style={[styles.expand, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Feather name="maximize-2" size={20} color={colors.text} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 280, borderRadius: 20, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  topBar: { position: 'absolute', top: 14, left: 14, right: 14 },
  expand: { position: 'absolute', top: 12, right: 12, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  pin: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5 },
});
