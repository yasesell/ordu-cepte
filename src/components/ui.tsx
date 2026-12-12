import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { Text, TextInput } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '../data/modules';
import { useApp } from '../lib/store';
import { fonts, radius } from '../lib/theme';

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
        <View style={[styles.header, !back && { paddingLeft: 20 }]}>
          {back && <IconButton icon="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
          <Text numberOfLines={1} style={[styles.headerTitle, { color: colors.text }, !back && { fontSize: 28 }]}>
            {title}
          </Text>
          {right ? <View style={{ minWidth: 42, alignItems: 'flex-end' }}>{right}</View> : null}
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
  size = 21,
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
      style={({ pressed }) => [styles.iconBtn, filled && { backgroundColor: colors.surface }, pressed && { opacity: 0.55 }]}
    >
      <Feather name={icon} size={size} color={colors.text} />
      {!!badge && (
        <View style={[styles.badgeDot, { backgroundColor: colors.danger, borderColor: colors.bg }]}>
          <Text style={styles.badgeDotText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Hizmet kısayolu: renkli yumuşak kare simge + altında ad */
export function ModuleTile({
  name,
  icon,
  color,
  onPress,
  badge,
  badgeColor,
  muted,
  width = '25%',
}: {
  name: string;
  icon: IconName;
  color: string;
  onPress: () => void;
  badge?: string;
  badgeColor?: string;
  muted?: boolean;
  width?: `${number}%`;
}) {
  const { colors, isDark } = useApp();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tileWrap, { width }, pressed && { opacity: 0.6 }]}>
      <View style={[styles.tile, { backgroundColor: muted ? colors.surface : color + (isDark ? '24' : '1A') }]}>
        <MaterialCommunityIcons name={icon} size={27} color={muted ? colors.textDim : color} />
        {badge && (
          <View style={[styles.tileBadge, { backgroundColor: badgeColor ?? colors.surface2, borderColor: colors.bg }]}>
            <Text style={[styles.tileBadgeText, { color: badgeColor ? '#FFFFFF' : colors.text }]}>{badge}</Text>
          </View>
        )}
      </View>
      <Text numberOfLines={2} style={[styles.tileLabel, { color: colors.text }]}>
        {name}
      </Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useApp();
  return (
    <View style={[{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, overflow: 'hidden' }, style]}>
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
      <View style={[styles.rowIcon, { backgroundColor: color + '22' }]}>
        <MaterialCommunityIcons name={icon} size={20} color={color} />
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
        {right ?? (onPress ? <Feather name="chevron-right" size={18} color={colors.textFaint} /> : null)}
      </View>
    </Pressable>
  );
}

/** Bölüm başlığı (cümle düzeninde, sağda isteğe bağlı bağlantı) */
export function SectionTitle({
  children,
  style,
  action,
  onAction,
}: {
  children: string;
  style?: StyleProp<ViewStyle>;
  action?: string;
  onAction?: () => void;
}) {
  const { colors } = useApp();
  return (
    <View style={[styles.sectionTitle, style]}>
      <Text style={{ color: colors.text, fontSize: 18, fontFamily: fonts.display, letterSpacing: -0.2, flex: 1 }}>{children}</Text>
      {action && (
        <Pressable hitSlop={8} onPress={onAction}>
          <Text style={{ color: colors.accent, fontSize: 14, fontWeight: '600' }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { colors } = useApp();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active
          ? { backgroundColor: colors.text, borderColor: colors.text }
          : { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={{ color: active ? colors.bg : colors.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, color }: { label: string; color?: string }) {
  const { colors } = useApp();
  const c = color ?? colors.accent;
  return (
    <View style={{ backgroundColor: c + '22', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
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
  const bg = variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger : colors.surface;
  const fg = variant === 'primary' ? colors.onAccent : variant === 'danger' ? '#fff' : colors.text;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
        style,
      ]}
    >
      {icon && <Feather name={icon} size={18} color={fg} />}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15.5 }}>{label}</Text>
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
            borderWidth: StyleSheet.hairlineWidth,
            borderRadius: radius.md,
            paddingHorizontal: 14,
            paddingVertical: 13,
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
    <View style={{ alignItems: 'center', paddingVertical: 56, paddingHorizontal: 32 }}>
      <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialCommunityIcons name={icon} size={34} color={colors.textDim} />
      </View>
      <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginTop: 16 }}>{title}</Text>
      {text && <Text style={{ color: colors.textDim, textAlign: 'center', marginTop: 6 }}>{text}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10, gap: 10 },
  headerTitle: { flex: 1, fontSize: 21, fontWeight: '700', letterSpacing: -0.3 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: 1, right: 1, minWidth: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeDotText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  tileWrap: { alignItems: 'center', marginBottom: 18 },
  tile: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tileBadge: { position: 'absolute', top: -7, right: -12, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, borderWidth: 2 },
  tileBadgeText: { fontSize: 10.5, fontWeight: '800' },
  tileLabel: { marginTop: 8, fontSize: 12, fontWeight: '500', textAlign: 'center', paddingHorizontal: 2, lineHeight: 15 },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14 },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: 14, paddingVertical: 15, paddingRight: 14 },
  rowTitle: { fontSize: 15.5, fontWeight: '600' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', marginTop: 26, marginBottom: 12, paddingHorizontal: 2 },
  chip: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  button: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: radius.md },
});
