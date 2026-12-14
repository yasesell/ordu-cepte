import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import * as api from '../lib/api';
import { useApp } from '../lib/store';
import { errorText } from '../lib/supabase';
import { Text, TextInput } from './Text';
import { Button, Card, SectionTitle } from './ui';

const ago = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });

function Stars({ value, size = 16, onChange }: { value: number; size?: number; onChange?: (v: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: onChange ? 6 : 2 }} accessibilityLabel={`5 üzerinden ${value} yıldız`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          disabled={!onChange}
          onPress={() => onChange?.(n)}
          hitSlop={6}
          accessibilityRole={onChange ? 'button' : undefined}
          accessibilityLabel={onChange ? `${n} yıldız` : undefined}
        >
          <MaterialCommunityIcons name={n <= value ? 'star' : 'star-outline'} size={size} color="#F2C94C" />
        </Pressable>
      ))}
    </View>
  );
}

/** İşletme ya da kayıt için yorumlar: ortalama, liste ve kendi puanını verme/düzenleme */
export default function Reviews({ target, ownerId }: { target: api.ReviewTarget; ownerId?: string }) {
  const { colors, backend, user, requireLogin } = useApp();
  const [list, setList] = useState<api.Review[] | null>(null);
  const [writing, setWriting] = useState(false);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const key = 'listingId' in target ? target.listingId : target.shopId;

  const load = useCallback(async () => {
    try {
      setList(await api.fetchReviews(target));
    } catch {
      setList([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (backend) void load();
  }, [backend, load]);

  if (!backend) return null;
  const mine = list?.find((r) => r.user_id === user?.id);
  const isOwner = !!user && user.id === ownerId;
  const avg = list && list.length ? list.reduce((a, r) => a + r.rating, 0) / list.length : 0;

  const startWriting = () => {
    if (!requireLogin()) return;
    setRating(mine?.rating ?? 0);
    setBody(mine?.body ?? '');
    setWriting(true);
  };

  const submit = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await api.saveReview(user.id, target, rating, body.trim(), mine?.id);
      setWriting(false);
      await load();
    } catch (e) {
      Alert.alert('Kaydedilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    mine &&
    Alert.alert('Yorumu sil', 'Yorumun ve puanın silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteReview(mine.id);
            setWriting(false);
            await load();
          } catch (e) {
            Alert.alert('Silinemedi', errorText(e));
          }
        },
      },
    ]);

  return (
    <View>
      <SectionTitle>Yorumlar</SectionTitle>
      <Card style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ color: colors.text, fontSize: 30, fontWeight: '800' }}>{list?.length ? avg.toFixed(1) : '–'}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Stars value={Math.round(avg)} />
            <Text style={{ color: colors.textDim, fontSize: 13 }}>{list?.length ? `${list.length} değerlendirme` : 'Henüz değerlendirme yok'}</Text>
          </View>
        </View>

        {!isOwner && !writing && (
          <Button variant="ghost" icon="star" label={mine ? 'Yorumunu düzenle' : 'Puan ver ve yorum yaz'} onPress={startWriting} />
        )}

        {writing && (
          <View style={{ gap: 10 }}>
            <Stars value={rating} size={30} onChange={setRating} />
            <TextInput
              value={body}
              onChangeText={setBody}
              multiline
              maxLength={1000}
              placeholder="Deneyimini kısaca yaz (isteğe bağlı)"
              placeholderTextColor={colors.textFaint}
              style={{ minHeight: 80, color: colors.text, backgroundColor: colors.surface2, borderRadius: 12, padding: 12, textAlignVertical: 'top' }}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button style={{ flex: 1 }} variant="ghost" label="Vazgeç" onPress={() => setWriting(false)} />
              <Button style={{ flex: 1 }} label={busy ? 'Kaydediliyor…' : 'Kaydet'} icon="check" disabled={busy || rating === 0} onPress={submit} />
            </View>
            {mine && (
              <Text onPress={remove} style={{ color: colors.danger, fontWeight: '600', alignSelf: 'center', padding: 6 }}>
                Yorumumu sil
              </Text>
            )}
          </View>
        )}

        {list?.map((r) => (
          <View key={r.id} style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 12, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ color: colors.text, fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>{r.name}</Text>
              <Stars value={r.rating} size={13} />
              <Text style={{ color: colors.textFaint, fontSize: 12, marginLeft: 'auto' }}>{ago(r.created_at)}</Text>
            </View>
            {!!r.body && <Text style={{ color: colors.text, lineHeight: 20 }}>{r.body}</Text>}
          </View>
        ))}
      </Card>
    </View>
  );
}
