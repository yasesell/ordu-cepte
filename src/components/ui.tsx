import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '../data/modules';
import { useApp } from '../lib/store';
import { radius } from '../lib/theme';

export function Screen({
  title,
  right,
  children,
  back = true,
  padded = false,
}: {
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  back?: boolean;
  padded?: boolean;
}) {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      {title !== undefined && (
        <View style={styles.header}>
          {back ? (
            <IconButton icon="chevron-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          ) : (
            <View style={{ width: 44 }} />
          )}
          <Text numberOfLines={1} style={[styles.headerTitle, { color: colors.text }]}>
            {title}
          </Text>
          <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
        </View>
      )}
      <View style={[{ flex: 1 }, padded && { paddingHorizontal: 16 }]}>{children}</View>
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  badge,
  size = 22,
  filled = true,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress?: () => void;
  badge?: number;
  size?: number;
  filled?: boolean;
}) {
  const { colors } = useApp();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconBtn,
        filled && { backgroundColor: colors.surface2 },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Feather name={icon} size={size} color={colors.text} />
      {!!badge && (
        <View style={[styles.badgeDot, { backgroundColor: colors.danger }]}>
          <Text style={styles.badgeDotText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Ana sayfadaki parlak kategori kutusu */
export function ModuleTile({
  name,
  icon,
  color,
  onPress,
  badge,
  badgeColor,
  muted,
}: {
  name: string;
  icon: IconName;
  color: string;
  onPress: () => void;
  badge?: string;
  badgeColor?: string;
  muted?: boolean;
}) {
  const { colors, isDark } = useApp();
  const ring = muted ? colors.border : color;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tileWrap, pressed && { transform: [{ scale: 0.95 }] }]}>
      <View style={[styles.tile, { borderColor: ring, backgroundColor: colors.bg }]}>
        <LinearGradient
          colors={muted ? [colors.surface2, colors.surface2] : [isDark ? '#5C6478' : '#E6EAF2', color + (isDark ? '33' : '22')]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tileInner}
        >
          <MaterialCommunityIcons name={icon} size={26} color={muted ? colors.textDim : color} />
        </LinearGradient>
        {badge && (
          <View style={[styles.tileBadge, { backgroundColor: badgeColor ?? colors.surface2 }]}>
            <Text style={[styles.tileBadgeText, { color: badgeColor ? '#2A0A10' : colors.text }]}>{badge}</Text>
          </View>
        )}
      </View>
      <Text numberOfLines={1} style={[styles.tileLabel, { color: muted ? colors.text : color }]}>
        {name}
      </Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useApp();
  return (
    <View style={[{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' }, style]}>
      {children}
    </View>
  );
}

export function Row({
  icon,
  color,
  title,
  subtitle,
  onPress,
  right,
  last,
}: {
  icon: IconName;
  color: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  last?: boolean;
}) {
  const { colors } = useApp();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && onPress && { backgroundColor: colors.surface2 }]}>
      <View style={[styles.rowIcon, { backgroundColor: color + '26' }]}>
        <MaterialCommunityIcons name={icon} size={22} color={color} />
      </View>
      <View style={[styles.rowBody, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={[styles.rowTitle, { color: colors.text }]}>
            {title}
          </Text>
          {!!subtitle && (
            <Text numberOfLines={1} style={{ color: colors.textDim, fontSize: 13, marginTop: 2 }}>
              {subtitle}
            </Text>
          )}
        </View>
        {right ?? (onPress ? <Feather name="chevron-right" size={20} color={colors.textDim} /> : null)}
      </View>
    </Pressable>
  );
}

export function SectionTitle({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useApp();
  return (
    <View style={[{ marginTop: 22, marginBottom: 10, paddingHorizontal: 4 }, style]}>
      <Text style={{ color: colors.textDim, fontSize: 13, fontWeight: '700', letterSpacing: 1.6 }}>
        {children.toLocaleUpperCase('tr-TR')}
      </Text>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { colors } = useApp();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: colors.border, backgroundColor: active ? colors.accentSoft : colors.surface },
      ]}
    >
      <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, color }: { label: string; color?: string }) {
  const { colors } = useApp();
  const c = color ?? colors.accent;
  return (
    <View style={{ backgroundColor: c + '26', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 }}>
      <Text style={{ color: c, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  icon?: React.ComponentProps<typeof Feather>['name'];
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useApp();
  const bg = variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger : colors.surface2;
  const fg = variant === 'primary' ? '#06231E' : variant === 'danger' ? '#fff' : colors.text;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {icon && <Feather name={icon} size={18} color={fg} />}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { colors } = useApp();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ color: colors.textDim, fontSize: 13, marginBottom: 6, fontWeight: '600' }}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textFaint}
        {...props}
        style={[
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: radius.md,
            paddingHorizontal: 14,
            paddingVertical: 12,
            color: colors.text,
            fontSize: 15,
          },
          props.multiline && { minHeight: 100, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

export function Empty({ icon, title, text }: { icon: IconName; title: string; text?: string }) {
  const { colors } = useApp();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32 }}>
      <MaterialCommunityIcons name={icon} size={48} color={colors.textFaint} />
      <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 14 }}>{title}</Text>
      {text && <Text style={{ color: colors.textDim, textAlign: 'center', marginTop: 6 }}>{text}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  headerTitle: { flex: 1, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeDotText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  tileWrap: { width: '20%', alignItems: 'center', marginBottom: 18 },
  tile: { width: 64, height: 64, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  tileInner: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileBadge: { position: 'absolute', top: -10, right: -12, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
  tileBadgeText: { fontSize: 11, fontWeight: '800' },
  tileLabel: { marginTop: 8, fontSize: 12.5, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14 },
  rowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: 14, paddingVertical: 16, paddingRight: 14 },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  button: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: radius.md },
});
