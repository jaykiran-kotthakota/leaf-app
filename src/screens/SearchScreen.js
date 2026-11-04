import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { createIndex } from '../search';
import { deriveTags, tagLabels } from '../core/derive';
import { Screen, Title, Chip, SectionLabel } from '../components/ui';
import NoteRow from '../components/NoteRow';

export default function SearchScreen({ navigation }) {
  const { colors, fonts } = useTheme();
  const { notes } = useNotes();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState(null);

  // Rebuilt when notes change; MiniSearch indexes thousands of notes in well under a frame budget.
  const index = useMemo(() => createIndex(notes), [notes]);
  const byId = useMemo(() => Object.fromEntries(notes.map((n) => [n.id, n])), [notes]);
  const tags = useMemo(() => {
    const counts = {};
    const labels = {};
    notes.forEach((n) => {
      deriveTags(n.body).forEach((t) => { counts[t] = (counts[t] || 0) + 1; });
      Object.entries(tagLabels(n.body)).forEach(([k, v]) => { if (!labels[k]) labels[k] = v; });
    });
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map((k) => ({ key: k, label: labels[k], count: counts[k] }));
  }, [notes]);

  const results = q.trim() || tag ? index.search(q, { tag }) : [];

  return (
    <Screen>
      <Title eyebrow="Find anything">Search</Title>
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          accessibilityLabel="Search notes"
          value={q}
          onChangeText={setQ}
          placeholder="Words, typos welcome…"
          placeholderTextColor={colors.textFaint}
          autoCorrect={false}
          style={[styles.input, { color: colors.text, fontFamily: fonts.sans }]}
        />
      </View>
      {tags.length ? (
        <View style={styles.tags}>
          {tags.slice(0, 20).map((t) => (
            <Chip key={t.key} label={`#${t.label} ${t.count}`} active={tag === t.key} onPress={() => setTag(tag === t.key ? null : t.key)} />
          ))}
        </View>
      ) : null}
      {q.trim() || tag ? <SectionLabel right={`${results.length}`}>Results</SectionLabel> : null}
      {results.map((r) => byId[r.id] ? <NoteRow key={r.id} note={byId[r.id]} snippet={q.trim() ? r.snippet : undefined} onPress={() => navigation.navigate('Editor', { id: r.id })} /> : null)}
      {(q.trim() || tag) && !results.length ? (
        <Text style={{ fontFamily: fonts.sans, color: colors.textMuted, marginTop: 12 }}>Nothing matches yet.</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 16, paddingVertical: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
});
