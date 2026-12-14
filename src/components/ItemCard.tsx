import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import type { Item } from '../data/items';
import { getModule } from '../data/modules';
import { callPhone } from '../lib/actions';
import { useApp } from '../lib/store';
import { radius } from '../lib/theme';
import { Badge } from './ui';

export default function ItemCard({ item, showModule }: { item: Item; showModule?: boolean }) {
  const { colors, favorites, toggleFavorite } = useApp();
  const m = getModule(item.moduleId);
  const color = m?.color ?? colors.accent;
  const fav = favorites.includes(item.id);

  return (
    <Pressable
      onPress={() => router.push(`/detay/${item.id}` as never)}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: color + '22' }, item.image ? styles.thumb : null]}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <MaterialCommunityIcons name={m?.icon ?? 'information-outline'} size={22} color={color} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        {showModule && m && <Text style={{ color: colors.textDim, fontSize: 12, fontWeight: '600', marginBottom: 2 }}>{m.name}</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
            {item.title}
          </Text>
        </View>
        {!!item.subtitle && (
          <Text numberOfLines={1} style={{ color: colors.textDim, marginTop: 3, fontSize: 13.5 }}>
            {item.subtitle}
          </Text>
        )}
        <View style={styles.metaRow}>
          {item.badge && <Badge label={item.badge} color={item.badgeColor ?? color} />}
          {item.price && <Text style={{ color: colors.accent, fontWeight: '700' }}>{item.price}</Text>}
          {!!item.ratingCount && <Text style={{ color: '#F2C94C', fontWeight: '700', fontSize: 13 }}>★ {item.rating?.toFixed(1)} ({item.ratingCount})</Text>}
          {item.date && <Text style={{ color: colors.textFaint, fontSize: 12.5 }}>{item.date}</Text>}
          {item.mine && <Badge label="Senin ilanın" color={colors.accent} />}
        </View>
      </View>
      <View style={{ gap: 8, alignItems: 'center' }}>
        <Pressable hitSlop={8} onPress={() => toggleFavorite(item.id)}>
          <MaterialCommunityIcons name={fav ? 'heart' : 'heart-outline'} size={22} color={fav ? colors.danger : colors.textFaint} />
        </Pressable>
        {item.phone && (
          <Pressable hitSlop={8} onPress={() => callPhone(item.phone!)} style={[styles.call, { backgroundColor: colors.success }]}>
            <Feather name="phone" size={16} color="#fff" />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 14, padding: 14, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, marginBottom: 10, alignItems: 'flex-start' },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', flexShrink: 1, letterSpacing: -0.1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' },
  thumb: { width: 72, height: 72, overflow: 'hidden' },
  call: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
