import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { collectTasks } from '../notify/tasks';
import { toggleTask } from '../core/edit';
import { deviceTz } from '../core/model';
import { Screen, Title, SectionLabel, Card } from '../components/ui';

const when = (t) => (t.at ? t.at.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : null);

function TaskItem({ t, overdue, onToggle, onOpen }) {
  const { colors, fonts } = useTheme();
  return (
    <Pressable onPress={onOpen} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={`Complete ${t.title}`} onPress={onToggle} hitSlop={10}>
        <Ionicons name="square-outline" size={22} color={colors.textMuted} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: colors.text }}>{t.title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: fonts.sans, fontSize: 12, marginTop: 2, color: overdue ? colors.danger : colors.textMuted }}>
          {[overdue ? 'Overdue' : null, when(t), t.noteTitle || 'Untitled'].filter(Boolean).join(' · ')}
        </Text>
      </View>
    </Pressable>
  );
}

export default function TasksScreen({ navigation }) {
  const { colors, fonts } = useTheme();
  const { notes, saveNow } = useNotes();
  const g = collectTasks(notes, new Date(), deviceTz());
  const byId = Object.fromEntries(notes.map((n) => [n.id, n]));

  const complete = async (t) => {
    const n = byId[t.noteId];
    if (!n) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await saveNow({ ...n, body: toggleTask(n.body, t.line) });
  };

  const section = (label, items, overdue) => (items.length ? (
    <>
      <SectionLabel right={`${items.length}`}>{label}</SectionLabel>
      {items.map((t) => (
        <TaskItem key={`${t.noteId}:${t.line}`} t={t} overdue={overdue} onToggle={() => complete(t)} onOpen={() => navigation.navigate('Editor', { id: t.noteId })} />
      ))}
    </>
  ) : null);

  const empty = !g.overdue.length && !g.today.length && !g.upcoming.length && !g.someday.length;

  return (
    <Screen>
      <Title eyebrow="From every note">Tasks</Title>
      {empty ? (
        <Card>
          <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.text }}>No open tasks.</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 6 }}>
            Type “[] ” in any note to add a checkbox. Add a time — “call bank tomorrow 5pm” — and Leaf reminds you.
          </Text>
        </Card>
      ) : null}
      {section('Overdue', g.overdue, true)}
      {section('Today', g.today)}
      {section('Upcoming', g.upcoming)}
      {section('Anytime', g.someday)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 8 },
});
