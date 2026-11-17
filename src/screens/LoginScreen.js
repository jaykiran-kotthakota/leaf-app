import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/fonts';
import { signInAnonymously } from 'firebase/auth';
import { getServices } from '../sync/firebase';
import { signInWithGoogle } from '../sync/googleAuth';
import { useDialog } from '../components/Dialog';
import { describeError } from '../utils/errors';

const CANCELLED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'cancelled', '-5', '12501', 'SIGN_IN_CANCELLED']);

export default function LoginScreen() {
  const { colors } = useTheme();
  const { notify } = useDialog();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGuestLogin = async () => {
    setLoading(true);
    try {
      const s = getServices();
      if (s) await signInAnonymously(s.auth);
    } catch (error) {
      notify({ title: "Couldn't sign in", message: describeError(error, 'Sign-in') });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      if (!CANCELLED.has(String(error?.code))) {
        notify({ title: "Couldn't sign in", message: describeError(error, 'Google sign-in') });
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const disabled = loading || googleLoading;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.inner}>
        <Text style={[styles.wordmark, { color: colors.text }]}>Leaf</Text>

        <View style={styles.content}>
          <Text style={[styles.headline, { color: colors.text }]}>Sign in to keep your notes safe.</Text>
          <Text style={[styles.body, { color: colors.textMuted }]}>
            Your notes sync to your account so they're safe across devices.
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.googleBtn, { backgroundColor: colors.text }, pressed && styles.pressed, disabled && styles.disabled]}
          onPress={handleGoogleLogin}
          disabled={disabled}
        >
          {googleLoading ? (
            <ActivityIndicator color={colors.bg} />
          ) : (
            <View style={styles.btnRow}>
              <Ionicons name="logo-google" size={20} color={colors.bg} style={styles.googleIcon} />
              <Text style={[styles.googleBtnText, { color: colors.bg }]}>Sign in with Google</Text>
            </View>
          )}
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.guestBtn, pressed && styles.pressed, disabled && styles.disabled]}
          onPress={handleGuestLogin}
          disabled={disabled}
        >
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={[styles.guestText, { color: colors.text }]}>Continue as guest</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 28, paddingTop: 32, paddingBottom: 24, maxWidth: 480, width: '100%', alignSelf: 'center' },
  wordmark: { fontFamily: fonts.serif, fontSize: 24 },
  content: { flex: 1, justifyContent: 'center' },
  headline: { fontFamily: fonts.serif, fontSize: 42, lineHeight: 46, letterSpacing: -1 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24, marginTop: 16 },
  googleBtn: { paddingVertical: 18, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  btnRow: { flexDirection: 'row', alignItems: 'center' },
  googleIcon: { marginRight: 10 },
  googleBtnText: { fontFamily: fonts.sansSemi, fontSize: 16 },
  guestBtn: { paddingVertical: 18, alignItems: 'center' },
  guestText: { fontFamily: fonts.sans, fontSize: 15 },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
});

