import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Text, TextInput } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, Screen } from '../../components/ui';
import * as api from '../../lib/api';
import { useApp } from '../../lib/store';
import { errorText } from '../../lib/supabase';

/** Gerçek zamanlı ilan sohbeti (Supabase Realtime) */
export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, user } = useApp();
  const insets = useSafeAreaInsets();
  const [conv, setConv] = useState<api.Conversation | null>(null);
  const [msgs, setMsgs] = useState<api.ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const listRef = useRef<FlatList<api.ChatMessage>>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([api.fetchConversation(id), api.fetchMessages(id)])
      .then(([c, m]) => {
        if (!alive) return;
        setConv(c);
        setMsgs(m);
      })
      .catch((e) => Alert.alert('Sohbet açılamadı', errorText(e)))
      .finally(() => alive && setLoading(false));
    const unsub = api.subscribeMessages(id, (m) => setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m])));
    return () => {
      alive = false;
      unsub();
    };
  }, [id]);

  const send = async () => {
    const body = text.trim();
    if (!body || !user) return;
    setText('');
    try {
      await api.sendMessage(id, user.id, body);
    } catch (e) {
      setText(body);
      Alert.alert('Gönderilemedi', errorText(e));
    }
  };

  return (
    <Screen
      title={conv?.title ?? 'Sohbet'}
      right={conv?.listing_id ? <IconButton icon="info" onPress={() => router.push(`/detay/${conv.listing_id}` as never)} /> : undefined}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={insets.top + 50}>
        {loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />
        ) : (
          <FlatList
            ref={listRef}
            data={msgs}
            keyExtractor={(m) => String(m.id)}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            contentContainerStyle={{ padding: 16, gap: 8 }}
            ListEmptyComponent={<Text style={{ color: colors.textDim, textAlign: 'center', marginTop: 30 }}>İlk mesajı sen yaz 👋</Text>}
            renderItem={({ item }) => {
              const me = item.sender_id === user?.id;
              return (
                <View style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '80%', padding: 12, borderRadius: 18, backgroundColor: me ? colors.accentSoft : colors.surface }}>
                  <Text style={{ color: colors.text, fontSize: 15 }}>{item.body}</Text>
                  <Text style={{ color: colors.textFaint, fontSize: 11, marginTop: 4, alignSelf: 'flex-end' }}>
                    {new Date(item.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              );
            }}
          />
        )}
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, paddingBottom: insets.bottom + 12 }}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={send}
            placeholder="Mesaj yaz…"
            placeholderTextColor={colors.textFaint}
            maxLength={2000}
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
