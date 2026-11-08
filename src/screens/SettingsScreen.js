import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Switch, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { exportAll, pickImport } from '../data/backup';
import { describeError } from '../utils/errors';
import UpdateCard from '../components/UpdateCard';
import AccountCard from '../components/AccountCard';
import { Screen, Title, SectionLabel, Card } from '../components/ui';

import { useDialog } from '../components/Dialog';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Success messages are a short toast (suite spec §8); errors use the in-app dialog.
function Toast({ message, onDone }) {
  const { colors, fonts } = useTheme();
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [message]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View accessibilityLiveRegion="polite" style={[styles.toast, { backgroundColor: colors.ink }]}>
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: colors.bg }}>{message}</Text>
    </View>
  );
}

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
  const [toast, setToast] = useState(null);
  const dialog = useDialog();
  const live = notes.filter((n) => !n.deleted);
  const chevron = <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />;

  const run = (key, fn, context) => async () => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      dialog.notify({ title: `${context} didn't finish`, message: describeError(e, context) });
    } finally {
      setBusy(null);
    }
  };

  const doImport = run('import', async () => {
    const fresh = await pickImport(live);
    if (fresh.length) await importMany(fresh);
    setToast(fresh.length ? `Added ${plural(fresh.length, 'note')}` : 'No new notes found (duplicates are skipped)');
  }, 'Import');

  return (
    <View style={{ flex: 1 }}>
    <Screen>
      <Title eyebrow="Make it yours">Settings</Title>

      <SectionLabel>Account</SectionLabel>
      <AccountCard />

      <SectionLabel>Your notes are yours</SectionLabel>
      <Card>
        <Row icon="download-outline" title={busy === 'export' ? 'Exporting…' : 'Export all notes'} subtitle={`${live.length} notes as Markdown files in a .zip`} right={chevron} onPress={run('export', async () => { await exportAll(live); setToast(`Exported ${plural(live.length, 'note')}`); }, 'Export')} />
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
        Leaf · works offline; sign in to sync
      </Text>
    </Screen>
    {toast ? <Toast message={toast} onDone={() => setToast(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
  divider: { height: 1, marginVertical: 12 },
  toast: { position: 'absolute', bottom: 110, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, maxWidth: 560 },
});
