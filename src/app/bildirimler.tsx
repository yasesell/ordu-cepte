import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Text } from '../components/Text';
import { Card, Empty, Screen } from '../components/ui';
import type { IconName } from '../data/modules';
import { useApp } from '../lib/store';

const ago = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'Az önce';
  if (m < 60) return `${m} dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} saat önce`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Dün' : new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
};

export default function Notifications() {
  const { colors, notifications, markNotificationsSeen, refreshNotifications, backend, seenAt } = useNotificationsState();
  const [refreshing, setRefreshing] = useState(false);

  // Ekrandan çıkarken hepsi okundu sayılır (açıkken yeni olanlar vurgulu kalır)
  useFocusEffect(useCallback(() => () => markNotificationsSeen(), [markNotificationsSeen]));

  return (
    <Screen title="Bildirimler">
      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        refreshControl={
          backend ? (
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.accent}
              onRefresh={async () => {
                setRefreshing(true);
                await refreshNotifications();
                setRefreshing(false);
              }}
            />
          ) : undefined
        }
        ListEmptyComponent={<Empty icon="bell-outline" title="Bildirim yok" text="Duyurular burada görünecek." />}
        renderItem={({ item }) => {
          const unread = new Date(item.created_at).getTime() > seenAt;
          return (
            <Pressable disabled={!item.link} onPress={() => item.link && router.push(item.link as never)}>
              <Card style={{ flexDirection: 'row', gap: 14, padding: 14, borderColor: unread ? item.color + '88' : colors.border }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: item.color + '26', alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialCommunityIcons name={item.icon as IconName} size={22} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {unread && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger }} />}
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15.5, flex: 1 }}>{item.title}</Text>
                  </View>
                  {!!item.body && <Text style={{ color: colors.textDim, marginTop: 3 }}>{item.body}</Text>}
                  <Text style={{ color: colors.textFaint, marginTop: 6, fontSize: 12.5 }}>
                    {ago(item.created_at)}
                    {item.link ? ' · Dokun ve aç' : ''}
                  </Text>
                </View>
              </Card>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

/** Ekran açıldığı andaki "son görülme" zamanını sabitler; böylece okunmamışlar ekran açıkken vurgulu kalır */
function useNotificationsState() {
  const app = useApp();
  const [seenAt] = useState(() => app.seenAt);
  return { ...app, seenAt };
}
