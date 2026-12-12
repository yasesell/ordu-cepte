import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useApp } from '../lib/store';

/**
 * Ordu silüeti: solda Boztepe, sahilden tepeye uzanan teleferik hattı, arkada yayla sırtları ve deniz.
 * Ana sayfa başlığının arka planında, metnin arkasında sakin durur.
 */
export default function OrduSkyline({ height = 150 }: { height?: number }) {
  const { isDark } = useApp();
  const c = isDark
    ? { far: '#0F252B', mid: '#132E35', near: '#17363E', sea: '#0C2228', wave: '#1A3D45', cable: '#3A5A60', cabin: '#DDA65E' }
    : { far: '#E2EBE7', mid: '#D3E2DC', near: '#C4D8D1', sea: '#D9E7EA', wave: '#BFD6DA', cable: '#8FA8A6', cabin: '#A8692A' };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: undefined, height }]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice">
        {/* uzak yayla sırtları */}
        <Path d="M0 92 C40 80 70 70 110 74 C150 78 170 62 210 60 C250 58 280 72 320 66 C350 62 380 54 400 58 L400 150 L0 150 Z" fill={c.far} />
        {/* Boztepe ve orta tepeler */}
        <Path d="M0 108 C20 96 45 60 92 44 C120 36 140 52 160 70 C185 92 215 96 250 90 C290 84 330 98 400 92 L400 150 L0 150 Z" fill={c.mid} />
        {/* şehir yamacı */}
        <Path d="M0 124 C40 116 70 112 110 114 C160 117 200 108 250 110 C300 112 350 118 400 112 L400 150 L0 150 Z" fill={c.near} />
        {/* teleferik: sahilden Boztepe'ye */}
        <Line x1="168" y1="128" x2="92" y2="46" stroke={c.cable} strokeWidth="1" />
        <Circle cx="140" cy="97" r="3" fill={c.cabin} />
        <Circle cx="112" cy="67" r="3" fill={c.cabin} opacity={0.7} />
        {/* Karadeniz */}
        <Path d="M0 130 L400 130 L400 150 L0 150 Z" fill={c.sea} />
        <Path d="M0 136 C20 133 40 139 60 136 C80 133 100 139 120 136 C140 133 160 139 180 136 C200 133 220 139 240 136 C260 133 280 139 300 136 C320 133 340 139 360 136 C380 133 395 138 400 136" stroke={c.wave} strokeWidth="1.2" fill="none" />
      </Svg>
    </View>
  );
}
