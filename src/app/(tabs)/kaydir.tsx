import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { REELS } from '../../data/items';
import { shareText } from '../../lib/actions';

/**
 * Kısa video akışı. Şimdilik renkli kartlarla; backend bağlanınca
 * expo-video ile gerçek videolar oynatılacak.
 */
export default function Reels() {
  const dims = useWindowDimensions();
  const width = dims.width;
  // Alt menü ekrana oturduğu için sayfa yüksekliği listenin gerçek yüksekliğidir
  const [height, setHeight] = useState(dims.height);
  const insets = useSafeAreaInsets();
  const [liked, setLiked] = useState<string[]>([]);

  return (
    <FlatList
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      style={{ flex: 1, backgroundColor: '#000' }}
      data={REELS}
      keyExtractor={(r) => r.id}
      pagingEnabled
      showsVerticalScrollIndicator={false}
      snapToInterval={height}
      decelerationRate="fast"
      renderItem={({ item }) => {
        const isLiked = liked.includes(item.id);
        return (
          <LinearGradient colors={item.colors as [string, string]} style={{ width, height }}>
            <View style={[styles.top, { paddingTop: insets.top + 12 }]}>
              <Text style={styles.brand}>Kaydır</Text>
            </View>
            <View style={styles.center}>
              <MaterialCommunityIcons name="play-circle-outline" size={84} color="rgba(255,255,255,0.75)" />
            </View>
            <View style={[styles.bottom, { paddingBottom: 28 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.by}>{item.by}</Text>
                <Text style={styles.title}>{item.title}</Text>
              </View>
              <View style={{ gap: 22, alignItems: 'center' }}>
                <Pressable
                  onPress={() => setLiked((l) => (isLiked ? l.filter((x) => x !== item.id) : [...l, item.id]))}
                  style={{ alignItems: 'center' }}
                >
                  <MaterialCommunityIcons name={isLiked ? 'heart' : 'heart-outline'} size={34} color={isLiked ? '#F27A8A' : '#fff'} />
                  <Text style={styles.count}>{item.likes + (isLiked ? 1 : 0)}</Text>
                </Pressable>
                <Pressable onPress={() => shareText(`${item.title} — Ordu Cepte`)} style={{ alignItems: 'center' }}>
                  <MaterialCommunityIcons name="share-outline" size={34} color="#fff" />
                  <Text style={styles.count}>Paylaş</Text>
                </Pressable>
              </View>
            </View>
          </LinearGradient>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 20 },
  brand: { color: '#fff', fontSize: 22, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20 },
  by: { color: 'rgba(255,255,255,0.85)', fontWeight: '700' },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 6 },
  count: { color: '#fff', fontSize: 12, marginTop: 4, fontWeight: '600' },
});
