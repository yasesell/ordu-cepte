import React from 'react';
import { FlatList } from 'react-native';
import ItemCard from '../components/ItemCard';
import { Empty, Screen } from '../components/ui';
import { useApp } from '../lib/store';

export default function Favorites() {
  const { favorites, listings } = useApp();
  const list = listings.filter((i) => favorites.includes(i.id));
  return (
    <Screen title="Favorilerim">
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        renderItem={({ item }) => <ItemCard item={item} showModule />}
        ListEmptyComponent={<Empty icon="heart-outline" title="Favorin yok" text="Beğendiğin yerleri kalp simgesiyle kaydet." />}
      />
    </Screen>
  );
}
