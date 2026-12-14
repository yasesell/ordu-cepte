import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, Screen } from '../components/ui';
import { hasTimes, nextDepartures, type BusLine, type Item } from '../data/items';
import { useApp } from '../lib/store';

type Msg = { id: string; from: 'me' | 'bot'; text: string; link?: { label: string; href: string } };

const SUGGESTIONS = ['Nöbetçi eczane nerede?', 'Açık kafe var mı?', 'Bu hafta etkinlik', 'Merkez–Akyazı otobüsü', 'Gezilecek yerler'];

/**
 * Şimdilik uygulama içindeki verilerden cevap veren kural tabanlı asistan.
 * Gerçek yapay zekâ için: kendi sunucunuzda bir /ask uç noktası açıp
 * soruyu + şehir verisini bir LLM API'sine gönderin, burada `answer` yerine onu çağırın.
 * (API anahtarını asla uygulamanın içine koymayın.)
 */
function answer(q: string, all: Item[], busLines: BusLine[]): Omit<Msg, 'id' | 'from'> {
  const itemsFor = (m: string) => all.filter((i) => i.moduleId === m);
  const s = q.toLocaleLowerCase('tr-TR');
  const has = (...w: string[]) => w.some((x) => s.includes(x));

  if (has('eczane', 'ilaç')) {
    const n = itemsFor('eczane').filter((e) => e.category === 'Nöbetçi');
    return { text: `Bu gece nöbetçi eczaneler:\n${n.map((e) => `• ${e.title} — ${e.address}`).join('\n')}`, link: { label: 'Eczaneleri gör', href: '/modul/eczane' } };
  }
  if (has('kafe', 'kahve', 'cafe')) {
    const k = itemsFor('firmalar').filter((f) => f.category === 'Kafe');
    return { text: `Şu an açık kafeler:\n${k.map((f) => `• ${f.title} — ${f.address}`).join('\n')}`, link: { label: 'Firmalar', href: '/modul/firmalar' } };
  }
  if (has('restoran', 'yemek', 'acık', 'acıktım', 'sipariş')) {
    return { text: 'Sofra\'dan eve sipariş verebilirsin. İlk siparişte ILKSOFRA koduyla 100 ₺ indirim var.', link: { label: 'Sofra\'yı aç', href: '/siparis/sofra' } };
  }
  if (has('etkinlik', 'konser', 'tiyatro', 'akşam', 'festival')) {
    const e = itemsFor('etkinlik');
    return { text: `Yaklaşan etkinlikler:\n${e.map((x) => `• ${x.title} — ${x.date}, ${x.subtitle}`).join('\n')}`, link: { label: 'Etkinlikler', href: '/modul/etkinlik' } };
  }
  if (has('otobüs', 'otobus', 'hat', 'durak')) {
    const lines = busLines.map((l) => `• ${l.code} ${l.name}${hasTimes(l) ? `: ${nextDepartures(l, new Date(), 2).join(', ') || 'bugün sefer kalmadı'}` : ''}`);
    return { text: `Sıradaki kalkışlar:\n${lines.join('\n')}`, link: { label: 'Otobüs saatleri', href: '/otobus' } };
  }
  if (has('taksi')) {
    const t = itemsFor('taksi')[0];
    if (!t) return { text: 'Taksi durakları için Taksi ekranına bak.', link: { label: 'Taksi', href: '/modul/taksi' } };
    return { text: `En yakın durak: ${t.title} (${t.subtitle}). Taksi ekranından tek dokunuşla arayabilirsin.`, link: { label: 'Taksi durakları', href: '/modul/taksi' } };
  }
  if (has('boztepe', 'teleferik')) {
    return { text: 'Boztepe\'ye sahildeki teleferik istasyonundan yaklaşık 7 dakikada çıkabilirsin. 8 numaralı otobüs de Boztepe\'ye gider.', link: { label: 'Gezilecek yerler', href: '/modul/gezi' } };
  }
  if (has('gez', 'gör', 'tur', 'yayla')) {
    return { text: `Ordu'da mutlaka gör:\n${itemsFor('gezi').map((g) => `• ${g.title} — ${g.subtitle}`).join('\n')}`, link: { label: 'Gezilecek yerler', href: '/modul/gezi' } };
  }
  if (has('kesinti', 'elektrik', 'su ')) {
    return { text: itemsFor('kesinti').map((k) => `• ${k.title}: ${k.subtitle} — ${k.date}`).join('\n'), link: { label: 'Kesintiler', href: '/modul/kesinti' } };
  }
  if (has('hastane', 'acil', 'ambulans')) {
    return { text: 'Acil durumda 112\'yi ara. En yakın acil servis: Ordu Eğitim ve Araştırma Hastanesi (7/24).', link: { label: 'Acil numaralar', href: '/modul/acil' } };
  }
  if (has('iş', 'eleman', 'çalış')) {
    return { text: `Ordu'da ${itemsFor('is').length} açık iş ilanı var.`, link: { label: 'İş ilanları', href: '/modul/is' } };
  }
  if (has('namaz', 'ezan', 'iftar')) return { text: 'Bugünkü vakitler için Namaz Vakitleri ekranına bakabilirsin.', link: { label: 'Namaz vakitleri', href: '/namaz' } };
  if (has('merhaba', 'selam')) return { text: 'Merhaba! Ordu hakkında her şeyi sorabilirsin: eczane, ulaşım, etkinlik, yeme-içme…' };
  return { text: 'Bunu tam anlayamadım. Eczane, otobüs, taksi, kafe, etkinlik, gezilecek yerler ya da kesintiler hakkında sorabilirsin.' };
}

export default function AskCity() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { colors, listings, busLines } = useApp();
  const insets = useSafeAreaInsets();
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 'w', from: 'bot', text: 'Merhaba, ben Ordu Cepte asistanı. Şehirle ilgili ne merak ediyorsun?' },
  ]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef<FlatList<Msg>>(null);
  const asked = useRef(false);

  const send = (t: string) => {
    const v = t.trim();
    if (!v) return;
    setMsgs((m) => [...m, { id: `${Date.now()}`, from: 'me', text: v }]);
    setText('');
    setTyping(true);
    setTimeout(() => {
      setMsgs((m) => [...m, { id: `${Date.now()}b`, from: 'bot', ...answer(v, listings, busLines) }]);
      setTyping(false);
    }, 600);
  };

  useEffect(() => {
    if (q && !asked.current) {
      asked.current = true;
      send(q);
    }
  }, [q]);

  return (
    <Screen title="Şehre sor">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={insets.top + 50}>
        <FlatList
          ref={listRef}
          data={msgs}
          keyExtractor={(m) => m.id}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          renderItem={({ item }) => {
            const me = item.from === 'me';
            return (
              <View style={[styles.bubble, me ? { alignSelf: 'flex-end', backgroundColor: colors.accentSoft } : { alignSelf: 'flex-start', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
                {!me && <MaterialCommunityIcons name="creation" size={16} color="#9B8CF2" style={{ marginBottom: 4 }} />}
                <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>{item.text}</Text>
                {item.link && (
                  <Pressable onPress={() => router.push(item.link!.href as never)} style={[styles.link, { borderColor: colors.border }]}>
                    <Text style={{ color: colors.accent, fontWeight: '700' }}>{item.link.label}</Text>
                    <Feather name="arrow-right" size={16} color={colors.accent} />
                  </Pressable>
                )}
              </View>
            );
          }}
          ListFooterComponent={typing ? <Text style={{ color: colors.textDim, marginTop: 6 }}>Yazıyor…</Text> : undefined}
        />
        {msgs.length <= 2 && (
          <View>
            <FlatList
              horizontal
              data={SUGGESTIONS}
              keyExtractor={(s) => s}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}
              renderItem={({ item }) => <Chip label={item} onPress={() => send(item)} />}
            />
          </View>
        )}
        <View style={[styles.inputBar, { borderColor: colors.border, backgroundColor: colors.surface, marginBottom: insets.bottom + 10 }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => send(text)}
            placeholder="Bir şey sor…"
            placeholderTextColor={colors.textFaint}
            returnKeyType="send"
            style={{ flex: 1, color: colors.text, fontSize: 15.5, paddingVertical: 10 }}
          />
          <Pressable onPress={() => send(text)} style={[styles.send, { backgroundColor: colors.accentSoft }]}>
            <Feather name="arrow-up" size={22} color={colors.text} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '86%', padding: 14, borderRadius: 20 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, borderWidth: 1.5, borderRadius: 28, paddingLeft: 18, paddingRight: 6, paddingVertical: 6 },
  send: { width: 48, height: 44, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
