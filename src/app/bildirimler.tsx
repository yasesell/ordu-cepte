import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { NOTIFICATIONS } from '../data/items';
import { useApp } from '../lib/store';

export default function Notifications() {
  const { colors } = useApp();
  return (
    <Screen title="Bildirimler">
      <FlatList
        data={NOTIFICATIONS}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <Card style={{ flexDirection: 'row', gap: 14, padding: 14 }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: item.color + '26', alignItems: 'center', justifyContent: 'center' }}>
              <MaterialCommunityIcons name={item.icon} size={22} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15.5 }}>{item.title}</Text>
              <Text style={{ color: colors.textDim, marginTop: 3 }}>{item.body}</Text>
              <Text style={{ color: colors.textFaint, marginTop: 6, fontSize: 12.5 }}>{item.time}</Text>
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}
