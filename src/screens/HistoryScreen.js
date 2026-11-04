import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { relativeTime } from '../components/NoteRow';
import { Screen, Title, Card } from '../components/ui';

export default function HistoryScreen({ navigation, route }) {
  const { colors, fonts } = useTheme();
  const { revisions, restore } = useNotes();
  const [revs, setRevs] = useState(null);
  const id = route.params.id;

  useEffect(() => {
    revisions(id).then((r) => setRevs([...r].reverse()));
  }, [id, revisions]);

  return (
    <Screen>
      <View style={{ alignItems: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={() => navigation.goBack()} hitSlop={12}>
          <Ionicons name="close" size={26} color={colors.textMuted} />
        </Pressable>
      </View>
      <Title eyebrow="Nothing is ever lost">History</Title>
      {revs && !revs.length ? <Text style={{ fontFamily: fonts.sans, color: colors.textMuted }}>No earlier versions yet.</Text> : null}
      {(revs || []).map((r, i) => (
        <Card key={r.at} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={{ fontFamily: fonts.sansSemi, fontSize: 13, color: colors.textMuted }}>
              {i === 0 ? 'Latest · ' : ''}{relativeTime(r.at)} · {new Date(r.at).toLocaleString()}
            </Text>
            {i > 0 ? (
              <Pressable onPress={async () => { await restore(id, r.at); navigation.goBack(); }} hitSlop={8}>
                <Text style={{ fontFamily: fonts.sansSemi, fontSize: 13, color: colors.primary }}>Restore</Text>
              </Pressable>
            ) : null}
          </View>
          <Text numberOfLines={6} style={{ fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.text }}>{r.body || '(empty)'}</Text>
        </Card>
      ))}
    </Screen>
  );
}
