import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../components/Text';
import * as api from '../lib/api';
import { useApp } from '../lib/store';
import { errorText } from '../lib/supabase';

/** Google girişinden sonra uygulama bu adresle açılırsa oturumu burada tamamlarız */
export default function OAuthCallback() {
  const { colors } = useApp();
  const url = Linking.useURL();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!url) return;
    api
      .finishOAuthRedirect(url)
      .catch((e) => setError(errorText(e)))
      .finally(() => {
        setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/')), error ? 2500 : 300);
      });
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 24 }}>
      {error ? <Text style={{ color: colors.danger, textAlign: 'center' }}>{error}</Text> : <ActivityIndicator color={colors.accent} />}
    </View>
  );
}
