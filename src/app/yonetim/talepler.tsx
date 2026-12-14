import { Image } from 'expo-image';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AdminGuard from '../../components/AdminGuard';
import { Text, TextInput } from '../../components/Text';
import { Button, Card, Chip, Empty, Screen } from '../../components/ui';
import { openDirections, openUrl, shareText } from '../../lib/actions';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

export default function ReportsAdmin() {
  return (
    <AdminGuard title="Vatandaş talepleri">
      <Reports />
    </AdminGuard>
  );
}

type Filter = 'açık' | 'hepsi' | api.CityReport['status'];

function Reports() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState<api.CityReport[]>([]);
  const [filter, setFilter] = useState<Filter>('açık');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.fetchCityReports());
    } catch (e) {
      Alert.alert('Talepler alınamadı', errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => void load(), [load]);

  const shown = useMemo(
    () =>
      rows.filter((r) =>
        filter === 'hepsi' ? true : filter === 'açık' ? r.status !== 'Çözüldü' && r.status !== 'Reddedildi' : r.status === filter,
      ),
    [rows, filter],
  );

  return (
    <Screen title="Vatandaş talepleri">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
        {(['açık', 'hepsi', ...api.REPORT_STATUSES] as Filter[]).map((f) => (
          <Chip key={f} label={f === 'açık' ? 'Açık' : f === 'hepsi' ? 'Hepsi' : f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 30, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
      >
        {shown.length === 0 && !loading ? (
          <Empty icon="clipboard-check-outline" title="Bu listede talep yok" />
        ) : (
          shown.map((r) => (
            <ReportCard key={r.id} r={r} expanded={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} onSaved={load} />
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

function ReportCard({ r, expanded, onToggle, onSaved }: { r: api.CityReport; expanded: boolean; onToggle: () => void; onSaved: () => void }) {
  const { colors } = useApp();
  const [status, setStatus] = useState(r.status);
  const [note, setNote] = useState(r.admin_note ?? '');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api.adminUpdateCityReport(r.id, status, note.trim() || null);
      onSaved();
    } catch (e) {
      Alert.alert('Kaydedilemedi', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  // Belediyeye iletmek için hazır metin (WhatsApp / e-posta vb. ile paylaşılır)
  const forward = () =>
    shareText(
      [
        `Ordu Cepte vatandaş talebi #${r.code}`,
        `Konu: ${r.category}`,
        r.district ? `İlçe: ${r.district}` : '',
        r.address ? `Adres: ${r.address}` : '',
        r.lat != null && r.lng != null ? `Konum: https://maps.google.com/?q=${r.lat},${r.lng}` : '',
        '',
        r.description,
        ...r.images,
      ]
        .filter((x) => x !== '')
        .join('\n'),
    );

  return (
    <Card style={{ padding: 16, gap: 8 }}>
      <Text onPress={onToggle} style={{ color: colors.text, fontWeight: '800' }}>
        {`#${r.code} · ${r.category} · ${r.status}`}
      </Text>
      <Text onPress={onToggle} numberOfLines={expanded ? undefined : 2} style={{ color: colors.text }}>
        {r.description}
      </Text>
      <Text style={{ color: colors.textFaint, fontSize: 12 }}>
        {[r.district, r.address, new Date(r.created_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      {expanded && (
        <>
          {r.images.length > 0 && (
            <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
              {r.images.map((u) => (
                <Image key={u} source={{ uri: u }} onTouchEnd={() => openUrl(u)} style={{ width: 120, height: 120, borderRadius: 12 }} contentFit="cover" />
              ))}
            </ScrollView>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {r.lat != null && r.lng != null && (
              <Button variant="ghost" icon="map-pin" label="Haritada aç" style={{ flex: 1 }} onPress={() => openDirections(r.lat!, r.lng!, `Talep #${r.code}`)} />
            )}
            <Button variant="ghost" icon="share-2" label="Belediyeye ilet" style={{ flex: 1 }} onPress={forward} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {api.REPORT_STATUSES.map((s) => (
              <Chip key={s} label={s} active={status === s} onPress={() => setStatus(s)} />
            ))}
          </View>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Vatandaşa görünecek not (isteğe bağlı)"
            placeholderTextColor={colors.textFaint}
            multiline
            maxLength={500}
            style={{ color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, minHeight: 60 }}
          />
          <Button label={busy ? 'Kaydediliyor…' : 'Kaydet ve bildir'} icon="check" disabled={busy} onPress={save} />
        </>
      )}
    </Card>
  );
}
