import React from 'react';
import { ScrollView, Pressable, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

// [kind, accessibility label, Ionicons name or text glyph]
export const FORMATS = [
  ['h1', 'Heading 1', { text: 'H1' }],
  ['h2', 'Heading 2', { text: 'H2' }],
  ['checkbox', 'Checkbox', { icon: 'checkbox-outline' }],
  ['bullet', 'Bullet list', { icon: 'list' }],
  ['numbered', 'Numbered list', { text: '1.' }],
  ['bold', 'Bold', { text: 'B', style: { fontWeight: '700' } }],
  ['italic', 'Italic', { text: 'I', style: { fontStyle: 'italic' } }],
  ['strike', 'Strikethrough', { text: 'S', style: { textDecorationLine: 'line-through' } }],
  ['code', 'Code', { icon: 'code-slash' }],
  ['quote', 'Quote', { icon: 'chatbox-ellipses-outline' }],
  ['link', 'Link', { icon: 'link' }],
  ['divider', 'Divider', { icon: 'remove' }],
  ['date', 'Due today', { icon: 'alarm-outline' }],
  ['outdent', 'Outdent', { icon: 'arrow-back' }],
  ['indent', 'Indent', { icon: 'arrow-forward' }],
];

/** Horizontal strip of formatting buttons shown above the keyboard while editing. */
export default function FormatBar({ onFormat }) {
  const { colors, fonts } = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {FORMATS.map(([kind, label, g]) => (
          <Pressable key={kind} accessibilityRole="button" accessibilityLabel={`Format: ${label}`} onPress={() => onFormat(kind)} style={styles.btn}>
            {g.icon ? (
              <Ionicons name={g.icon} size={20} color={colors.textMuted} />
            ) : (
              <Text style={[{ color: colors.textMuted, fontFamily: fonts.sansSemi, fontSize: 16 }, g.style]}>{g.text}</Text>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { paddingHorizontal: 4, alignItems: 'center' },
  btn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
