import React, { useState } from 'react';
import { View, Text, Pressable, Switch, StyleSheet, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { exportAll, pickImport } from '../data/backup';
import { describeError } from '../utils/errors';
import UpdateCard from '../components/UpdateCard';
import { Screen, Title, SectionLabel, Card } from '../components/ui';

const say = (title, msg) => (Platform.OS === 'web' ? window.alert(`${title}\n\n${msg}`) : Alert.alert(title, msg));

function Row({ icon, title, subtitle, right, onPress }) {
  const { colors, fonts } = useTheme();
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={styles.row}>
      <Ionicons name={icon} size={20} color={colors.textMuted} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: colors.text }}>{title}</Text>
        {subtitle ? <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.textMuted, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { colors, fonts, isDarkMode, toggleTheme } = useTheme();
  const { notes, settings, updateSettings, importMany } = useNotes();
  const [busy, setBusy] = useState(null);
  const live = notes.filter((n) => !n.deleted);
  const chevron = <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />;

  const run = (key, fn, context) => async () => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      say(`${context} didn't finish`, describeError(e, context));
    } finally {
      setBusy(null);
    }
  };

  const doImport = run('import', async () => {
    const fresh = await pickImport(live);
    if (fresh.length) await importMany(fresh);
    say('Import finished', fresh.length ? `Added ${fresh.length} note${fresh.length === 1 ? '' : 's'}.` : 'No new notes found (duplicates are skipped).');
  }, 'Import');

  return (
    <Screen>
      <Title eyebrow="Make it yours">Settings</Title>

      <SectionLabel>Your notes are yours</SectionLabel>
      <Card>
        <Row icon="download-outline" title={busy === 'export' ? 'Exporting…' : 'Export all notes'} subtitle={`${live.length} notes as Markdown files in a .zip`} right={chevron} onPress={run('export', () => exportAll(live), 'Export')} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Row icon="push-outline" title={busy === 'import' ? 'Importing…' : 'Import notes'} subtitle="A Leaf export, or any .md / .txt files" right={chevron} onPress={doImport} />
      </Card>

      <SectionLabel>Writing</SectionLabel>
      <Card>
        <Row
          icon="flash-outline"
          title="Open straight to a new note"
          subtitle="Start typing the moment Leaf opens"
          right={<Switch value={!!settings?.openToCapture} onValueChange={(v) => updateSettings({ openToCapture: v })} trackColor={{ true: colors.primary }} />}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Row icon="contrast-outline" title="Dark mode" right={<Switch value={isDarkMode} onValueChange={toggleTheme} trackColor={{ true: colors.primary }} />} />
      </Card>

      <Card style={{ marginTop: 24, backgroundColor: colors.primaryMuted, borderColor: colors.primaryMuted }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.text }}>Free, for good.</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 6 }}>
          No note limits, no ads, no AI upsells. Features that are free today stay free. Your notes export as plain Markdown, any time.
        </Text>
      </Card>

      <SectionLabel>About & updates</SectionLabel>
      <UpdateCard />

      <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 28 }}>
        Leaf · everything stays on this device
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
  divider: { height: 1, marginVertical: 12 },
});
