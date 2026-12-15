import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AdminGuard from '../../components/AdminGuard';
import { Text } from '../../components/Text';
import { Badge, Card, Chip, Empty, Screen, SectionTitle } from '../../components/ui';
import { openUrl } from '../../lib/actions';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

export default function BillingAdmin() {
  return (
    <AdminGuard title="Abonelik ve gelir">
      <Billing />
    </AdminGuard>
  );
}

const CORP = '#12B8B0';
const ADFREE = '#7A6DE3';
const PRODUCT: Record<string, { name: string; color: string }> = {
  kurumsal_yillik: { name: 'Kurumsal', color: CORP },
  reklamsiz_yillik: { name: 'Reklamsız', color: ADFREE },
};
const STATE: Record<string, string> = {
  SUBSCRIPTION_STATE_ACTIVE: 'Aktif',
  SUBSCRIPTION_STATE_IN_GRACE_PERIOD: 'Ödeme bekleniyor',
  SUBSCRIPTION_STATE_CANCELED: 'İptal edildi, süre sonunda biter',
  SUBSCRIPTION_STATE_ON_HOLD: 'Askıda',
  SUBSCRIPTION_STATE_PAUSED: 'Duraklatıldı',
  SUBSCRIPTION_STATE_EXPIRED: 'Süresi doldu',
  ELLE: 'Elle verildi',
};
const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

const tl = (n: number) => `${n.toLocaleString('tr-TR')} ₺`;
const date = (s: string | null) => (s ? new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const daysLeft = (s: string | null) => (s ? Math.ceil((new Date(s).getTime() - Date.now()) / 86400000) : null);

type Filter = 'aktif' | 'kurumsal' | 'reklamsiz' | 'bitecek' | 'biten';

function Billing() {
  const { colors } = useApp();
  const [data, setData] = useState<api.BillingSummary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<Filter>('aktif');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api.adminBillingSummary());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => void load(), [load]));

  const rows = useMemo(() => {
    const l = data?.liste ?? [];
    switch (filter) {
      case 'aktif':
        return l.filter((r) => r.aktif);
      case 'kurumsal':
        return l.filter((r) => r.aktif && r.urun === 'kurumsal_yillik');
      case 'reklamsiz':
        return l.filter((r) => r.aktif && r.urun === 'reklamsiz_yillik');
      case 'bitecek':
        return l.filter((r) => r.aktif && (daysLeft(r.bitis) ?? 999) <= 30);
      case 'biten':
        return l.filter((r) => !r.aktif);
    }
  }, [data, filter]);

  const o = data?.ozet;
  const maxMonth = Math.max(1, ...(data?.aylar ?? []).map((m) => m.tutar));
  const yearTotal = (data?.aylar ?? []).reduce((s, m) => s + m.tutar, 0);

  return (
    <Screen title="Abonelik ve gelir">
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
      >
        {!!error && <Empty icon="alert-circle-outline" title="Özet alınamadı" text={error} />}

        {o && (
          <>
            <Card style={{ padding: 18 }}>
              <Text style={{ color: colors.textDim, fontSize: 13 }}>Aktif aboneliklerin yıllık brüt tutarı</Text>
              <Text style={{ color: colors.text, fontSize: 32, fontWeight: '800', marginTop: 4 }}>{tl(o.yillik_gelir)}</Text>
              <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>
                Kurumsal 500 ₺, reklamsız 149,99 ₺ üzerinden. Google'ın payı ve KDV düşülmemiştir; elle verilen üyelikler dahil değildir.
              </Text>
            </Card>

            <View style={styles.grid}>
              <Tile label="Kurumsal" value={o.kurumsal_aktif} sub={o.elle_kurumsal ? `${o.elle_kurumsal} tanesi elle` : 'aktif üye'} color={CORP} />
              <Tile label="Reklamsız" value={o.reklamsiz_aktif} sub="aktif abone" color={ADFREE} />
              <Tile label="30 gün içinde bitecek" value={o.bitecek_30} sub={o.iptal_edilmis ? `${o.iptal_edilmis} tanesi iptal edilmiş` : 'yenilenmesi bekleniyor'} color="#E9B44C" />
              <Tile label="Süresi dolan" value={o.suresi_dolan} sub="toplam" color={colors.textFaint} />
            </View>

            <SectionTitle>{`Son 12 ay · ${tl(yearTotal)}`}</SectionTitle>
            <Card style={{ padding: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 4 }}>
                {data!.aylar.map((m) => (
                  <View key={m.ay} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                    {m.adet > 0 && <Text style={{ color: colors.textDim, fontSize: 10, marginBottom: 2 }}>{m.adet}</Text>}
                    <View
                      style={{
                        width: '70%',
                        height: Math.max(m.tutar ? 4 : 2, (m.tutar / maxMonth) * 90),
                        borderRadius: 4,
                        backgroundColor: m.tutar ? colors.accent : colors.border,
                      }}
                    />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
                {data!.aylar.map((m) => (
                  <Text key={m.ay} style={{ flex: 1, textAlign: 'center', color: colors.textFaint, fontSize: 10 }}>
                    {AYLAR[Number(m.ay.slice(5, 7)) - 1]}
                  </Text>
                ))}
              </View>
              <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 10 }}>Çubuklar o ay başlayan aboneliklerin brüt tutarı, üstündeki sayı adet.</Text>
            </Card>

            <SectionTitle>Abonelikler</SectionTitle>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
              {(
                [
                  ['aktif', 'Aktif'],
                  ['kurumsal', 'Kurumsal'],
                  ['reklamsiz', 'Reklamsız'],
                  ['bitecek', '30 günde bitecek'],
                  ['biten', 'Süresi dolan'],
                ] as [Filter, string][]
              ).map(([k, label]) => (
                <Chip key={k} label={label} active={filter === k} onPress={() => setFilter(k)} />
              ))}
            </ScrollView>

            {rows.length === 0 ? (
              <Empty icon="account-cash-outline" title="Bu listede abonelik yok" />
            ) : (
              <Card style={{ paddingVertical: 4 }}>
                {rows.map((r, i) => {
                  const p = PRODUCT[r.urun] ?? { name: r.urun, color: colors.textDim };
                  const left = daysLeft(r.bitis);
                  return (
                    <View
                      key={`${r.eposta}-${r.urun}-${i}`}
                      style={[styles.row, { borderBottomColor: colors.border, borderBottomWidth: i === rows.length - 1 ? 0 : StyleSheet.hairlineWidth }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '700' }} numberOfLines={1}>
                          {r.ad || r.eposta || 'Bilinmeyen hesap'}
                        </Text>
                        {!!r.eposta && r.ad && (
                          <Text style={{ color: colors.textDim, fontSize: 12.5 }} numberOfLines={1}>
                            {r.eposta}
                          </Text>
                        )}
                        <Text style={{ color: colors.textFaint, fontSize: 12.5, marginTop: 2 }}>
                          {`${STATE[r.durum ?? ''] ?? r.durum ?? '—'} · bitiş ${date(r.bitis)}${r.aktif && left != null ? ` (${left} gün)` : ''}`}
                        </Text>
                      </View>
                      <Badge label={p.name} color={p.color} />
                    </View>
                  );
                })}
              </Card>
            )}

            <Text
              onPress={() => openUrl('https://play.google.com/console')}
              style={{ color: colors.accent, fontSize: 13, textAlign: 'center', marginTop: 16, lineHeight: 19 }}
            >
              Kesin gelir, iade ve ödemeler için Google Play Console → Para kazanma
            </Text>
            <Text style={{ color: colors.textFaint, fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 17 }}>
              Reklamsız abonelik, satın alan kişi uygulamada giriş yapmışsa burada görünür.
            </Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function Tile({ label, value, sub, color }: { label: string; value: number; sub?: string; color: string }) {
  const { colors } = useApp();
  return (
    <Card style={{ width: '48%', flexGrow: 1, padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <Text style={{ color: colors.textDim, fontSize: 13 }}>{label}</Text>
      </View>
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 4 }}>{value}</Text>
      {sub && <Text style={{ color: colors.textFaint, fontSize: 12, marginTop: 2 }}>{sub}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
});
