import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/fonts';

const SAMPLES = [
  { icon: 'document-text-outline', title: 'Meeting notes', meta: 'Edited today' },
  { icon: 'checkbox-outline', title: 'Grocery list', meta: '3 tasks · 1 done' },
  { icon: 'bulb-outline', title: 'App idea: habit tracker', meta: 'Yesterday' },
];

export default function WelcomeScreen({ navigation }) {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.wordmark, { color: colors.text }]}>Leaf</Text>

        <View style={[styles.preview, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.previewLabel, { color: colors.textMuted }]}>Your notes</Text>
          {SAMPLES.map((s, i) => (
            <View key={s.title} style={[styles.sampleRow, i < SAMPLES.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
              <Ionicons name={s.icon} size={22} color={colors.primary} />
              <View style={styles.sampleTextCol}>
                <Text style={[styles.sampleName, { color: colors.text }]}>{s.title}</Text>
                <Text style={[styles.sampleMeta, { color: colors.textMuted }]}>{s.meta}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.headline, { color: colors.text }]}>Your thoughts, beautifully simple.</Text>
        <Text style={[styles.body, { color: colors.textMuted }]}>
          Markdown notes and tasks that sync across your devices. No ads, no limits, free forever.
        </Text>

        <View style={styles.spacer} />

        <Pressable
          style={({ pressed }) => [styles.button, { backgroundColor: colors.primary }, pressed && styles.pressed]}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Get started</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Login')} style={styles.secondary}>
          <Text style={[styles.secondaryText, { color: colors.text }]}>I already have an account</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 32, paddingBottom: 24, maxWidth: 520, width: '100%', alignSelf: 'center' },
  wordmark: { fontFamily: fonts.serif, fontSize: 24 },
  preview: { borderWidth: 1, borderRadius: 24, padding: 20, marginTop: 40, marginBottom: 32, transform: [{ rotate: '-1.5deg' }] },
  previewLabel: { fontFamily: fonts.sans, fontSize: 13, marginBottom: 8 },
  sampleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  sampleTextCol: { flex: 1, marginLeft: 12 },
  sampleName: { fontFamily: fonts.sansMedium, fontSize: 14 },
  sampleMeta: { fontFamily: fonts.sans, fontSize: 13, marginTop: 1 },
  headline: { fontFamily: fonts.serif, fontSize: 44, lineHeight: 48, letterSpacing: -1 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24, marginTop: 16, marginBottom: 32 },
  spacer: { flex: 1 },
  button: { borderRadius: 18, paddingVertical: 18, alignItems: 'center' },
  pressed: { opacity: 0.85 },
  buttonText: { fontFamily: fonts.sansBold, fontSize: 16 },
  secondary: { paddingVertical: 16, alignItems: 'center' },
  secondaryText: { fontFamily: fonts.sans, fontSize: 15 },
});

