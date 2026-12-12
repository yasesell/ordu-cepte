import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from 'react-native';
import { Text, TextInput } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Empty, Screen } from '../components/ui';
import { CHATS } from '../data/items';
import * as api from '../lib/api';
import { useApp } from '../lib/store';

/** Backend açıkken: gerçek sohbet listesi */
function Inbox() {
  const { colors, user } = useApp();
  const [list, setList] = useState<api.Conversation[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      setList(await api.fetchConversations());
    } catch {
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user) {
    return (
      <Screen title="Mesajlar">
        <Empty icon="message-lock-outline" title="Giriş yapmadın" text="İlan sahipleriyle mesajlaşmak için giriş yap." />
        <View style={{ paddingHorizontal: 16 }}>
          <Button label="Giriş yap" icon="log-in" onPress={() => router.push('/giris')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="Mesajlar">
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={loading ? undefined : <Empty icon="message-outline" title="Mesajın yok" text="Bir ilanın detayından satıcıya mesaj gönderebilirsin." />}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/sohbet/${item.id}` as never)}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }}>{item.title[0]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: colors.text, fontWeight: '700', fontSize: 15.5 }}>{item.title}</Text>
                <Text numberOfLines={1} style={{ color: colors.textDim, marginTop: 2 }}>
                  {item.seller_id === user.id ? 'Alıcı · ' : 'Satıcı · '}
                  {item.last_message ?? 'Henüz mesaj yok'}
                </Text>
              </View>
              <Text style={{ color: colors.textFaint, fontSize: 12 }}>
                {new Date(item.updated_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
              </Text>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

export default function MessagesScreen() {
  const { backend } = useApp();
  return backend ? <Inbox /> : <Messages />;
}

type Line = { id: string; me: boolean; text: string };

function Messages() {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  const [openId, setOpenId] = useState<string | null>(null);
  const [threads, setThreads] = useState<Record<string, Line[]>>(
    Object.fromEntries(CHATS.map((c) => [c.id, [{ id: c.id + '0', me: false, text: c.last }]])),
  );
  const [text, setText] = useState('');
  const chat = CHATS.find((c) => c.id === openId);

  if (chat) {
    const lines = threads[chat.id] ?? [];
    const send = () => {
      if (!text.trim()) return;
      setThreads((t) => ({ ...t, [chat.id]: [...lines, { id: `${Date.now()}`, me: true, text: text.trim() }] }));
      setText('');
    };
    return (
      <Screen title={chat.name} right={<Pressable onPress={() => setOpenId(null)}><Text style={{ color: colors.accent, fontWeight: '700' }}>Tümü</Text></Pressable>}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={insets.top + 50}>
          <FlatList
            data={lines}
            keyExtractor={(l) => l.id}
            contentContainerStyle={{ padding: 16, gap: 8 }}
            renderItem={({ item }) => (
              <View style={{ alignSelf: item.me ? 'flex-end' : 'flex-start', maxWidth: '80%', padding: 12, borderRadius: 18, backgroundColor: item.me ? colors.accentSoft : colors.surface }}>
                <Text style={{ color: colors.text, fontSize: 15 }}>{item.text}</Text>
              </View>
            )}
          />
          <View style={{ flexDirection: 'row', gap: 8, padding: 12, paddingBottom: insets.bottom + 12 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={send}
              placeholder="Mesaj yaz…"
              placeholderTextColor={colors.textFaint}
              style={{ flex: 1, backgroundColor: colors.surface, color: colors.text, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: colors.border }}
            />
            <Pressable onPress={send} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="send" size={20} color={colors.onAccent} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen title="Mesajlar">
      <FlatList
        data={CHATS}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => {
          const lines = threads[item.id] ?? [];
          return (
            <Pressable onPress={() => setOpenId(item.id)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 18 }}>{item.name[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15.5 }}>{item.name}</Text>
                  <Text numberOfLines={1} style={{ color: colors.textDim, marginTop: 2 }}>{lines[lines.length - 1]?.text}</Text>
                </View>
                <Text style={{ color: colors.textFaint, fontSize: 12 }}>{item.time}</Text>
              </Card>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
