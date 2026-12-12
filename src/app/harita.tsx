import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import CityMap from '../components/CityMap';
import { Screen } from '../components/ui';

export default function MapScreen() {
  const { filtre } = useLocalSearchParams<{ filtre?: string }>();
  return (
    <Screen title="Şehir haritası">
      <CityMap fullscreen initialFilter={filtre ?? 'Tümü'} />
    </Screen>
  );
}
