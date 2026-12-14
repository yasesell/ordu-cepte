import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Text } from '../../components/Text';
import { Button, Card, Chip, Field, Screen, SectionTitle } from '../../components/ui';
import { BUS_COLORS, type BusLine } from '../../data/items';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

export default function BusAdmin() {
  return (
    <AdminGuard title="Otobüs hatları">
      <Editor />
    </AdminGuard>
  );
}

/** "6:30, 07.00 7:15" → ["06:30","07:00","07:15"]; geçersizleri ayıklar */
const parseTimes = (v: string) =>
  [
    ...new Set(
      (v.match(/\d{1,2}[:.]\d{2}/g) ?? [])
        .map((t) => {
          const [h, m] = t.split(/[:.]/).map(Number);
          return h < 24 && m < 60 ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` : null;
        })
        .filter((x): x is string => !!x),
    ),
  ].sort();

const blank = (): BusLine => ({
  id: '',
  code: '',
  name: '',
  stops: [],
  color: BUS_COLORS[0],
  times: { weekday: [], saturday: [], sunday: [] },
  verified: false,
});

function Editor() {
  const { colors, busLines, refreshListings } = useApp();
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState<{ line: BusLine; original?: string } | null>(null);
  const [text, setText] = useState({ stops: '', weekday: '', saturday: '', sunday: '' });
  const [busy, setBusy] = useState(false);

  const start = (l?: BusLine) => {
    const line = l ? { ...l } : blank();
    setEditing({ line, original: l?.code });
    setText({
      stops: line.stops.join('\n'),
      weekday: line.times.weekday.join(' '),
      saturday: line.times.saturday.join(' '),
      sunday: line.times.sunday.join(' '),
    });
  };
  const patch = (p: Partial<BusLine>) => setEditing((e) => (e ? { ...e, line: { ...e.line, ...p } } : e));

  const save = async () => {
    if (!editing) return;
    const l: BusLine = {
      ...editing.line,
      code: editing.line.code.trim().toUpperCase(),
      name: editing.line.name.trim(),
      stops: text.stops.split('\n').map((s) => s.trim()).filter(Boolean),
      times: { weekday: parseTimes(text.weekday), saturday: parseTimes(text.saturday), sunday: parseTimes(text.sunday) },
    };
    setBusy(true);
    try {
      await api.adminSaveBusLine(l, editing.original);
      await refreshListings();
      setEditing(null);
    } catch (e) {
      Alert.alert('Kaydedilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!editing?.original) return;
    Alert.alert('Hattı sil', `${editing.original} numaralı hat silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.adminDeleteBusLine(editing.original!);
            await refreshListings();
            setEditing(null);
          } catch (e) {
            Alert.alert('Silinemedi', errorText(e));
          }
        },
      },
    ]);
  };

  if (editing) {
    const l = editing.line;
    return (
      <Screen title={editing.original ? `Hat ${editing.original}` : 'Yeni hat'}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
            <Field label="Hat numarası *" value={l.code} onChangeText={(v) => patch({ code: v })} autoCapitalize="characters" placeholder="Örn. 52A" />
            <Field label="Güzergâh *" value={l.name} onChangeText={(v) => patch({ name: v })} placeholder="Örn. Şehir Hastanesi – Merkez" />
            <Field label="Duraklar (her satıra bir durak)" value={text.stops} onChangeText={(v) => setText((t) => ({ ...t, stops: v }))} multiline />
            <SectionTitle>Kalkış saatleri (ilk duraktan)</SectionTitle>
            <Text style={{ color: colors.textFaint, fontSize: 12.5, marginBottom: 10 }}>
              Saatleri boşlukla ya da virgülle ayırarak yaz: 06:30 07:00 07:30. O gün sefer yoksa boş bırak.
            </Text>
            <Field label="Hafta içi" value={text.weekday} onChangeText={(v) => setText((t) => ({ ...t, weekday: v }))} multiline placeholder="06:30 07:00 07:30" />
            <Field label="Cumartesi" value={text.saturday} onChangeText={(v) => setText((t) => ({ ...t, saturday: v }))} multiline />
            <Field label="Pazar" value={text.sunday} onChangeText={(v) => setText((t) => ({ ...t, sunday: v }))} multiline />
            <Field label="Not (isteğe bağlı)" value={l.note ?? ''} onChangeText={(v) => patch({ note: v || undefined })} placeholder="Örn. Yaz tarifesi" />
            <SectionTitle>Renk</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              {BUS_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => patch({ color: c })}
                  accessibilityLabel={`Renk ${c}`}
                  style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, borderWidth: l.color === c ? 3 : 0, borderColor: colors.text }}
                />
              ))}
            </View>
            <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 14, gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>Bilgiler doğrulandı</Text>
                <Text style={{ color: colors.textDim, fontSize: 13 }}>Kapalıyken kullanıcılara "henüz doğrulanmadı" notu gösterilir.</Text>
              </View>
              <Switch value={l.verified} onValueChange={(v) => patch({ verified: v })} />
            </Card>
            <Button label={busy ? 'Kaydediliyor…' : 'Kaydet'} icon="check" disabled={busy || !l.code.trim() || l.name.trim().length < 3} onPress={save} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Button style={{ flex: 1 }} variant="ghost" label="Vazgeç" onPress={() => setEditing(null)} />
              {editing.original && <Button style={{ flex: 1 }} variant="danger" label="Sil" icon="trash-2" onPress={remove} />}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen title="Otobüs hatları">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30 }}>
        <Text style={{ color: colors.textDim, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>
          Hat listesi otobusnezaman.com'daki güzergâhlardan alındı ve henüz doğrulanmadı. Belediye tarifesiyle karşılaştırıp saatleri ekle, sonra "doğrulandı" olarak işaretle.
        </Text>
        <Card>
          {busLines.map((l, i) => (
            <Pressable key={l.id} onPress={() => start(l)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
              <View style={{ minWidth: 46, height: 36, paddingHorizontal: 6, borderRadius: 10, backgroundColor: l.color, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#0B1827', fontWeight: '900' }}>{l.code}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{l.name}</Text>
                <Text style={{ color: colors.textDim, fontSize: 12.5 }}>
                  {l.times.weekday.length} hafta içi sefer · {l.verified ? 'doğrulandı' : 'doğrulanmadı'}
                </Text>
              </View>
              <Chip label="Düzenle" onPress={() => start(l)} />
            </Pressable>
          ))}
        </Card>
        <Button style={{ marginTop: 14 }} label="Yeni hat ekle" icon="plus" onPress={() => start()} />
      </ScrollView>
    </Screen>
  );
}
