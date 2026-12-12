import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import ItemCard from '../../components/ItemCard';
import { Screen } from '../../components/ui';
import { useApp, useItems } from '../../lib/store';

function Head({ title, href }: { title: string; href: string }) {
  const { colors } = useApp();
  return (
    <View style={styles.head}>
      <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>{title}</Text>
      <Pressable onPress={() => router.push(href as never)}>
        <Text style={{ color: colors.textDim }}>Tümü ›</Text>
      </Pressable>
    </View>
  );
}

export default function Explore() {
  const { colors } = useApp();
  const places = useItems('gezi');
  const events = useItems('etkinlik');
  const news = useItems('haberler');
  return (
    <Screen title="Keşfet" back={false}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}>
        <Head title="Gezilecek yerler" href="/modul/gezi" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {places.map((g, i) => (
            <Pressable key={g.id} onPress={() => router.push(`/detay/${g.id}` as never)}>
              <LinearGradient
                colors={[['#103038', '#3E9FA8'], ['#2A2417', '#B98444'], ['#12302A', '#3E9E74'], ['#1A2A3D', '#4F78C8'], ['#2B2238', '#9170D6']][i % 5] as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.place}
              >
                <MaterialCommunityIcons name="map-marker-star-outline" size={28} color="#fff" />
                <View>
                  <Text style={styles.placeTitle}>{g.title}</Text>
                  <Text style={styles.placeSub} numberOfLines={1}>{g.subtitle}</Text>
                </View>
              </LinearGradient>
            </Pressable>
          ))}
        </ScrollView>

        <Head title="Bu hafta" href="/modul/etkinlik" />
        {events.slice(0, 3).map((it) => (
          <ItemCard key={it.id} item={it} />
        ))}

        <Head title="Son haberler" href="/modul/haberler" />
        {news.slice(0, 3).map((it) => (
          <ItemCard key={it.id} item={it} />
        ))}

        <Pressable
          onPress={() => router.push('/harita')}
          style={[styles.mapBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <MaterialCommunityIcons name="map-outline" size={24} color={colors.accent} />
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, flex: 1 }}>Şehir haritasını aç</Text>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textDim} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 12 },
  place: { width: 200, height: 230, borderRadius: 24, padding: 16, justifyContent: 'space-between' },
  placeTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  placeSub: { color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, borderRadius: 20, borderWidth: 1, marginTop: 20 },
});
