import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import LogoMark from '../components/LogoMark';
import { Text } from '../components/Text';
import { Button, Field, Screen } from '../components/ui';
import * as api from '../lib/api';
import { useApp } from '../lib/store';
import { errorText } from '../lib/supabase';

type Step = 'email' | 'code' | 'name';

export default function Login() {
  const { colors, isDark, backend, user, account, updateAccountName } = useApp();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Zaten girişliyse ve isim adımında değilsek geri dön
  useEffect(() => {
    if (user && step !== 'name') router.back();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      await api.sendLoginCode(email.trim().toLowerCase());
      setStep('code');
      setCooldown(60);
    });

  const [link, setLink] = useState('');
  const [showLink, setShowLink] = useState(false);

  const verify = (viaLink = false) =>
    run(async () => {
      const session = viaLink ? await api.verifyLoginLink(link) : await api.verifyLoginCode(email.trim().toLowerCase(), code.trim());
      if (!session) throw new Error('Giriş yapılamadı');
      // Yeni üyelerin profil adı e-postanın baş kısmıdır; gerçek adını soralım
      const p = await api.fetchProfile(session.user.id);
      if (!p || p.name === email.trim().toLowerCase().split('@')[0]) {
        setName('');
        setStep('name');
      } else {
        router.back();
      }
    });

  // Google dönüşü uygulamaya ayrı bir bağlantı olarak da gelebilir; oturum hangi yoldan kurulursa kurulsun ekranı kapat
  const googlePending = React.useRef(false);
  useEffect(() => {
    if (user && googlePending.current) {
      googlePending.current = false;
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }
  }, [user]);

  const google = () =>
    run(async () => {
      googlePending.current = true;
      try {
        const session = await api.signInWithGoogle();
        if (session) {
          googlePending.current = false;
          if (router.canGoBack()) router.back();
          else router.replace('/');
        } else if (Platform.OS === 'android') {
          googlePending.current = false;
          throw new Error('Google girişi tamamlanmadı. Hesap seçilmeden pencere kapandı; tekrar dene.');
        }
      } catch (e) {
        googlePending.current = false;
        throw e;
      }
    });

  const saveName = () =>
    run(async () => {
      await updateAccountName(name.trim());
      router.back();
    });

  if (!backend) {
    return (
      <Screen title="Giriş">
        <View style={{ padding: 24 }}>
          <Text style={{ color: colors.text, fontSize: 16, lineHeight: 24 }}>
            Uygulama şu an çevrimdışı modda (örnek verilerle) çalışıyor. Üyelik için .env dosyasına Supabase anahtarlarını ekle.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
          {step === 'email' ? (
            <View style={{ marginBottom: 22 }}>
              <LogoMark size={64} onDark={isDark} />
            </View>
          ) : (
            <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <MaterialCommunityIcons name={step === 'name' ? 'account-edit-outline' : 'email-fast-outline'} size={36} color={colors.accent} />
            </View>
          )}

          {step === 'email' && (
            <>
              <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800' }}>Ordu Cepte'ye hoş geldin</Text>
              <Text style={{ color: colors.textDim, fontSize: 15.5, marginTop: 8, marginBottom: 28 }}>
                Google hesabınla tek dokunuşla gir ya da e-postana bir giriş kodu gönderelim. Şifre yok.
              </Text>
              <Pressable
                onPress={google}
                disabled={busy}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  height: 54,
                  borderRadius: 16,
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#DADCE0',
                  opacity: pressed || busy ? 0.7 : 1,
                })}
              >
                <MaterialCommunityIcons name="google" size={22} color="#4285F4" />
                <Text style={{ color: '#1F1F1F', fontSize: 16, fontWeight: '600' }}>Google ile devam et</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 24 }}>
                <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
                <Text style={{ color: colors.textFaint, fontSize: 13.5 }}>veya e-posta ile</Text>
                <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
              </View>
              <Field
                label="E-posta"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                placeholder="ornek@mail.com"
                onSubmitEditing={() => emailOk && sendCode()}
              />
              <Button label="Kod gönder" icon="send" disabled={!emailOk || busy} onPress={sendCode} />
            </>
          )}

          {step === 'code' && (
            <>
              <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800' }}>Kodu gir</Text>
              <Text style={{ color: colors.textDim, fontSize: 15.5, marginTop: 8, marginBottom: 28 }}>
                {email.trim()} adresine gelen 6 haneli kodu yaz. Gelmediyse spam klasörüne bak.
              </Text>
              <Field
                label="Giriş kodu"
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                placeholder="••••••"
                onSubmitEditing={() => code.length === 6 && verify()}
              />
              <Button label="Giriş yap" icon="log-in" disabled={code.length !== 6 || busy} onPress={() => verify()} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 }}>
                <Pressable onPress={() => { setStep('email'); setCode(''); }}>
                  <Text style={{ color: colors.textDim }}>E-postayı değiştir</Text>
                </Pressable>
                <Pressable disabled={cooldown > 0 || busy} onPress={sendCode}>
                  <Text style={{ color: cooldown ? colors.textFaint : colors.accent, fontWeight: '700' }}>
                    {cooldown ? `Tekrar gönder (${cooldown})` : 'Tekrar gönder'}
                  </Text>
                </Pressable>
              </View>

              {/* Kod yerine bağlantı gelirse */}
              <View style={{ marginTop: 28, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
                {!showLink ? (
                  <Pressable onPress={() => setShowLink(true)}>
                    <Text style={{ color: colors.accent, fontWeight: '600' }}>E-postada kod yerine bağlantı mı var?</Text>
                  </Pressable>
                ) : (
                  <>
                    <Text style={{ color: colors.textDim, marginBottom: 12, lineHeight: 20 }}>
                      E-postadaki bağlantıya dokunma. Basılı tut, "Bağlantıyı kopyala"yı seç ve buraya yapıştır.
                    </Text>
                    <Field
                      label="Giriş bağlantısı"
                      value={link}
                      onChangeText={setLink}
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholder="https://…supabase.co/auth/v1/verify?…"
                    />
                    <Button label="Bağlantıyla giriş yap" icon="link" variant="ghost" disabled={!api.parseLoginLink(link) || busy} onPress={() => verify(true)} />
                  </>
                )}
              </View>
            </>
          )}

          {step === 'name' && (
            <>
              <Text style={{ color: colors.text, fontSize: 28, fontWeight: '800' }}>Seni nasıl çağıralım?</Text>
              <Text style={{ color: colors.textDim, fontSize: 15.5, marginTop: 8, marginBottom: 28 }}>
                İlanlarında ve mesajlarda bu ad görünür.
              </Text>
              <Field label="Ad soyad" value={name} onChangeText={setName} placeholder={account.name} autoCapitalize="words" />
              <Button label="Devam" icon="check" disabled={name.trim().length < 2 || busy} onPress={saveName} />
              <Pressable onPress={() => router.back()} style={{ marginTop: 18, alignSelf: 'center' }}>
                <Text style={{ color: colors.textDim }}>Şimdilik geç</Text>
              </Pressable>
            </>
          )}

          {busy && <ActivityIndicator style={{ marginTop: 20 }} color={colors.accent} />}
          {!!error && <Text style={{ color: colors.danger, marginTop: 16, fontSize: 15 }}>{error}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
