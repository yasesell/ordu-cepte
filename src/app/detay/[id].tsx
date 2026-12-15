import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import AdBanner from '../../components/AdBanner';
import Reviews from '../../components/Reviews';
import { Text } from '../../components/Text';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, Empty, IconButton, Screen } from '../../components/ui';
import { getModule } from '../../data/modules';
import { addToCalendar, callPhone, openDirections, shareText } from '../../lib/actions';
import * as api from '../../lib/api';
import { adsAllowed, maybeShowInterstitial, prepareInterstitial } from '../../lib/ads';
import { usePremium } from '../../lib/premium';
import { useApp, useItem } from '../../lib/store';
import { errorText } from '../../lib/supabase';
import { darkMapStyle } from '../../lib/theme';

const REVIEWABLE = ['firmalar', 'usta', 'otel', 'veteriner', 'gezi', 'taksi', 'hastane', 'otopark'];

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark, favorites, toggleFavorite, removeMyItem, backend, requireLogin, isAdmin, refreshListings } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const item = useItem(id);
  const { adFree } = usePremium();
  const { account } = useApp();
  const eligible = useRef(false);
  eligible.current = !adFree && account.type !== 'Kurumsal';
  const moduleId = item?.moduleId;
  useEffect(() => {
    prepareInterstitial(eligible.current);
    return () => maybeShowInterstitial(moduleId, eligible.current);
  }, [moduleId]);

  if (!item) return <Screen title="Bulunamadı"><Empty icon="alert-circle-outline" title="Kayıt bulunamadı" text="Silinmiş olabilir." /></Screen>;

  const m = getModule(item.moduleId);
  const color = m?.color ?? colors.accent;
  const fav = favorites.includes(item.id);

  const Action = ({ icon, label, onPress }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Feather name={icon} size={20} color={colors.text} />
      <Text style={{ color: colors.text, fontSize: 12.5, marginTop: 6, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );

  return (
    <Screen
      title={m?.name ?? ''}
      right={<IconButton icon="share-2" onPress={() => shareText(`${item.title}\n${item.subtitle ?? ''}\n— Ordu Cepte`)} />}
    >
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>
        {item.images && item.images.length > 1 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -16 }}
            accessibilityLabel={`${item.images.length} fotoğraf`}
          >
            {item.images.map((uri, i) => (
              <View key={uri} style={{ width, height: 260, paddingHorizontal: 16 }}>
                <Image source={{ uri }} style={{ flex: 1, borderRadius: 22 }} contentFit="cover" transition={150} />
                <View style={[styles.counter, { backgroundColor: 'rgba(0,0,0,0.55)' }]}>
                  <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{i + 1} / {item.images!.length}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.hero, { backgroundColor: color + '1F' }, item.image ? { height: 220 } : null]}>
            {item.image ? (
              <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            ) : (
              <MaterialCommunityIcons name={m?.icon ?? 'information-outline'} size={44} color={color} />
            )}
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          {item.badge && <Badge label={item.badge} color={item.badgeColor ?? color} />}
          {item.category && <Badge label={item.category} color={colors.textDim} />}
          {item.mine && <Badge label="Senin ilanın" />}
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
        {item.subtitle && <Text style={{ color: colors.textDim, fontSize: 16, marginTop: 4 }}>{item.subtitle}</Text>}
        {item.price && <Text style={{ color: colors.accent, fontSize: 22, fontWeight: '800', marginTop: 10 }}>{item.price}</Text>}

        <View style={styles.actions}>
          {item.phone && <Action icon="phone" label="Ara" onPress={() => callPhone(item.phone!)} />}
          {item.lat && item.lng ? (
            <Action icon="navigation" label="Yol tarifi" onPress={() => openDirections(item.lat!, item.lng!, item.title)} />
          ) : item.address ? (
            // Konumu kesin bilinmeyen yerler: haritada ad + adresle aranır
            <Action
              icon="navigation"
              label="Yol tarifi"
              onPress={() =>
                Linking.openURL(
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.title}, ${item.address}`)}${item.placeId ? `&query_place_id=${item.placeId}` : ''}`,
                )
              }
            />
          ) : null}
          {m?.postable && !item.mine && (!backend || item.ownerId) && (
            <Action
              icon="message-circle"
              label="Mesaj"
              onPress={async () => {
                if (!backend) return router.push('/mesajlar');
                if (!requireLogin()) return;
                try {
                  const c = await api.startConversation(item.id);
                  router.push(`/sohbet/${c.id}` as never);
                } catch (e) {
                  Alert.alert('Mesaj gönderilemedi', errorText(e));
                }
              }}
            />
          )}
          <Action icon={fav ? 'heart' : 'heart'} label={fav ? 'Favoride' : 'Favori'} onPress={() => toggleFavorite(item.id)} />
        </View>

        {item.moduleId === 'etkinlik' && item.startsAt && item.startsAt > Date.now() - 3 * 3600e3 && (
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            <Button
              style={{ flex: 1 }}
              variant="ghost"
              icon="calendar"
              label="Takvime ekle"
              onPress={() =>
                addToCalendar({
                  title: item.title,
                  startsAt: item.startsAt!,
                  endsAt: item.endsAt,
                  location: item.address ?? item.subtitle,
                  details: item.body,
                }).catch(() => Alert.alert('Takvim açılamadı', 'Telefonunda bir takvim uygulaması bulunamadı.'))
              }
            />
            {item.externalUrl && (
              <Button style={{ flex: 1 }} icon="tag" label="Bilet al" onPress={() => Linking.openURL(item.externalUrl!)} />
            )}
          </View>
        )}

        {item.externalUrl && item.moduleId !== 'etkinlik' && (
          <Button
            style={{ marginBottom: 14 }}
            label={item.moduleId === 'haberler' ? (item.source ? `Haberin tamamı: ${item.source}` : 'Kaynağında oku') : 'Resmi web sitesi'}
            icon="external-link"
            variant="ghost"
            onPress={() => Linking.openURL(item.externalUrl!)}
          />
        )}

        {(item.body || item.date || item.address || item.meta || item.district) && (
          <Card style={{ padding: 16, gap: 12 }}>
            {item.body && <Text style={{ color: colors.text, fontSize: 15.5, lineHeight: 23 }}>{item.body}</Text>}
            {item.date && <InfoLine icon="clock" text={item.date} />}
            {item.district && <InfoLine icon="map" text={item.neighborhoods?.length ? `${item.district}: ${item.neighborhoods.map((n) => n.charAt(0).toLocaleUpperCase('tr-TR') + n.slice(1)).join(', ')}` : item.district} />}
            {item.address && <InfoLine icon="map-pin" text={item.address} />}
            {item.phone && <InfoLine icon="phone" text={item.phone} />}
            {item.meta?.map((x) => <InfoLine key={x.label} icon="info" text={`${x.label}: ${x.value}`} />)}
          </Card>
        )}

        {item.lat && item.lng && !(Platform.OS === 'ios' && item.coordsSource === 'google') && (
          <View style={[styles.map, { borderColor: colors.border }]}>
            <MapView
              style={StyleSheet.absoluteFill}
              liteMode
              customMapStyle={isDark ? darkMapStyle : []}
              userInterfaceStyle={isDark ? 'dark' : 'light'}
              initialRegion={{ latitude: item.lat, longitude: item.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
              scrollEnabled={false}
              zoomEnabled={false}
            >
              <Marker coordinate={{ latitude: item.lat, longitude: item.lng }} pinColor={color} />
            </MapView>
          </View>
        )}
        {item.lat && item.lng && item.coordsSource && item.coordsSource !== 'elle' && !(Platform.OS === 'ios' && item.coordsSource === 'google') && (
          <Text style={{ color: colors.textFaint, fontSize: 11.5, marginTop: 6 }}>
            {item.coordsSource === 'google' ? 'Konum: Google' : 'Konum: © OpenStreetMap katkıcıları'}
          </Text>
        )}

        {item.moduleId === 'kan' && !item.mine && (
          <Button
            style={{ marginTop: 18 }}
            label="Bağışçı olabilirim"
            icon="droplet"
            variant="danger"
            onPress={() =>
              Alert.alert('Teşekkürler!', 'Çağrı sahibine bağışçı olabileceğin iletilecek. İstersen hemen arayabilirsin.', [
                { text: 'Tamam' },
                ...(item.phone ? [{ text: 'Ara', onPress: () => callPhone(item.phone!) }] : []),
              ])
            }
          />
        )}

        {REVIEWABLE.includes(item.moduleId) && <Reviews target={{ listingId: item.id }} ownerId={item.ownerId} />}

        {adsAllowed(item.moduleId) ? <AdBanner slot="detail" parentPadding={16} /> : null}

        {isAdmin && !item.mine && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            {!item.ownerId && (
              <Button
                style={{ flex: 1 }}
                label="Düzenle"
                icon="edit-2"
                variant="ghost"
                onPress={() => router.push({ pathname: '/yonetim/kayit', params: { id: item.id } } as never)}
              />
            )}
            <Button
              style={{ flex: 1 }}
              label={item.ownerId ? 'İlanı kaldır' : 'Sil'}
              icon="trash-2"
              variant="danger"
              onPress={() =>
                Alert.alert('Yönetici: sil', `"${item.title}" kalıcı olarak silinecek.`, [
                  { text: 'Vazgeç', style: 'cancel' },
                  {
                    text: 'Sil',
                    style: 'destructive',
                    onPress: () =>
                      api
                        .deleteListing(item.id)
                        .then(refreshListings)
                        .then(() => router.back())
                        .catch((e) => Alert.alert('Silinemedi', errorText(e))),
                  },
                ])
              }
            />
          </View>
        )}

        {item.mine && backend && (
          <Button
            style={{ marginTop: 18 }}
            label="Düzenle"
            icon="edit-2"
            onPress={() => router.push({ pathname: '/ilan-ekle', params: { id: item.id } } as never)}
          />
        )}
        {item.mine && (
          <Button
            style={{ marginTop: 10 }}
            label="İlanı kaldır"
            icon="trash-2"
            variant="ghost"
            onPress={() =>
              Alert.alert('İlanı kaldır', 'Bu ilan kalıcı olarak silinecek.', [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Sil',
                  style: 'destructive',
                  onPress: () =>
                    removeMyItem(item.id)
                      .then(() => router.back())
                      .catch((e) => Alert.alert('Silinemedi', errorText(e))),
                },
              ])
            }
          />
        )}
      </ScrollView>
    </Screen>
  );
}

function InfoLine({ icon, text }: { icon: React.ComponentProps<typeof Feather>['name']; text: string }) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Feather name={icon} size={17} color={colors.textDim} style={{ marginTop: 2 }} />
      <Text style={{ color: colors.textDim, flex: 1, fontSize: 14.5 }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 150, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  counter: { position: 'absolute', right: 28, bottom: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  title: { fontSize: 24, fontWeight: '800', marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginVertical: 18 },
  action: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 18, borderWidth: 1 },
  map: { height: 180, borderRadius: 22, overflow: 'hidden', marginTop: 16, borderWidth: 1 },
});
