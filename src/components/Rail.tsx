import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Item } from '../data/items';
import { getModule, moduleHref } from '../data/modules';
import { useApp, useItems } from '../lib/store';
import { fonts } from '../lib/theme';
import { Text } from './Text';

const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const shortDate = (ms: number) => {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** Kartın üstündeki tarih etiketi: yazılmış tarih varsa o, yoksa eklenme günü */
const dateLabel = (it: Item) => it.date ?? (it.createdAt ? shortDate(it.createdAt) : undefined);

/** Görselli kart: üstte kapak (yoksa bölüm renginde zemin + simge), altında başlık ve konum */
export function MediaCard({ item, width = 232 }: { item: Item; width?: number }) {
  const { colors, isDark } = useApp();
  const m = getModule(item.moduleId);
  const color = m?.color ?? colors.accent;
  const date = dateLabel(item);
  const place = item.address ?? (item.moduleId === 'haberler' ? undefined : item.subtitle);
  const isOpen = item.moduleId === 'firmalar' && /açık|24 saat/i.test(item.subtitle ?? '');

  return (
    <Pressable
      onPress={() => router.push(`/detay/${item.id}` as never)}
      style={({ pressed }) => [styles.card, { width, backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.media, { backgroundColor: color + (isDark ? '26' : '1C') }]}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <MaterialCommunityIcons name={m?.icon ?? 'image-outline'} size={46} color={color} style={{ opacity: 0.55 }} />
        )}
        {date && (
          <View style={[styles.chip, styles.chipTop]}>
            <Feather name="clock" size={12} color="#fff" />
            <Text style={styles.chipText} numberOfLines={1}>{date}</Text>
          </View>
        )}
        {isOpen && (
          <View style={[styles.chip, styles.chipRight]}>
            <View style={styles.openDot} />
            <Text style={styles.chipText}>Açık</Text>
          </View>
        )}
        {!!item.category && item.moduleId !== 'firmalar' && (
          <View style={[styles.category, { backgroundColor: color }]}>
            <Text style={styles.categoryText} numberOfLines={1}>{item.category}</Text>
          </View>
        )}
        {!!item.badge && item.moduleId === 'kampanya' && (
          <View style={[styles.category, { backgroundColor: colors.accent }]}>
            <Text style={[styles.categoryText, { color: colors.onAccent }]}>{item.badge}</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>{item.title}</Text>
        {item.moduleId === 'firmalar' && item.category && (
          <Text numberOfLines={1} style={[styles.meta, { color: colors.textDim }]}>{item.category}</Text>
        )}
        {!!place && (
          <View style={styles.metaRow}>
            <Feather name="map-pin" size={13} color={colors.textFaint} />
            <Text numberOfLines={1} style={[styles.meta, { color: colors.textDim, flex: 1 }]}>{place}</Text>
          </View>
        )}
        {!!item.price && <Text style={[styles.meta, { color: colors.accent, fontWeight: '700', marginTop: 4 }]}>{item.price}</Text>}
      </View>
    </Pressable>
  );
}

/** Başlıklı, yana kaydırılan bölüm (ör. Haberler) */
export function Rail({ moduleId, title, limit = 8 }: { moduleId: string; title?: string; limit?: number }) {
  const { colors, isDark } = useApp();
  const items = useItems(moduleId).slice(0, limit);
  const m = getModule(moduleId);
  if (!m || items.length === 0) return null;
  return (
    <View style={{ marginTop: 26 }}>
      <View style={styles.head}>
        <View style={[styles.headIcon, { backgroundColor: m.color + (isDark ? '26' : '1C') }]}>
          <MaterialCommunityIcons name={m.icon} size={19} color={m.color} />
        </View>
        <Text numberOfLines={1} style={[styles.headTitle, { color: colors.text }]}>{title ?? m.name}</Text>
        <Pressable hitSlop={8} onPress={() => router.push(moduleHref(m) as never)} style={styles.headLink}>
          <Text style={{ color: colors.textDim, fontSize: 14, fontWeight: '600' }}>Tümünü gör</Text>
          <Feather name="chevron-right" size={16} color={colors.textDim} />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
        {items.map((it) => (
          <MediaCard key={it.id} item={it} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  media: { height: 128, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  chip: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(5,14,16,0.62)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, maxWidth: '80%' },
  chipTop: { top: 10, left: 10 },
  chipRight: { top: 10, right: 10 },
  chipText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  openDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#45B585' },
  category: { position: 'absolute', left: 10, bottom: 10, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, maxWidth: '85%' },
  categoryText: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
  body: { padding: 14, paddingTop: 12, minHeight: 96 },
  title: { fontSize: 16, fontWeight: '700', lineHeight: 21, letterSpacing: -0.1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  meta: { fontSize: 13, marginTop: 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  headIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  headTitle: { flex: 1, fontSize: 19, fontFamily: fonts.display, letterSpacing: -0.3 },
  headLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
