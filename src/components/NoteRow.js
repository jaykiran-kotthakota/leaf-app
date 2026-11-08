import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { deriveTitle } from '../core/derive';

export function relativeTime(iso, now = new Date()) {
  const s = Math.max(0, (now - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

// Preview = body after the title line, with markdown markers stripped.
const preview = (body) => body.split('\n').filter((l) => l.trim()).slice(1).join(' ')
  .replace(/[-*]\s+\[[xX]\]\s+/g, '☑ ').replace(/[-*]\s+\[ \]\s+/g, '☐ ').replace(/@(\d{4}-\d{2}-\d{2}) \d{2}:\d{2}/g, '📅').replace(/^#+\s+|[-*]\s+/g, '').slice(0, 160);

export default function NoteRow({ note, snippet, onPress }) {
  const { colors, fonts } = useTheme();
  const title = deriveTitle(note.body) || 'Untitled';
  const body = snippet ?? preview(note.body);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}>
      <View style={styles.top}>
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.sansSemi, fontSize: 16, color: colors.text }}>{title}</Text>
        {note.pinned ? <Ionicons name="bookmark" size={14} color={colors.primary} /> : null}
        {note.syncError === 'too_large' ? (
          <View accessible accessibilityLabel="Too large to sync"><Ionicons name="cloud-offline-outline" size={14} color={colors.danger} /></View>
        ) : null}
        {note.archived ? <Ionicons name="archive-outline" size={14} color={colors.textFaint} /> : null}
        <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.textFaint }}>{relativeTime(note.updatedAt)}</Text>
      </View>
      {body ? <Text numberOfLines={2} style={{ fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 4 }}>{body}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 8 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
