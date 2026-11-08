import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { formatDueToken } from '../core/dates';

const HEADING = /^(#{1,6})\s+(.*)$/;
const TASK = /^(\s*)[-*]\s+\[( |x|X)\]\s+(.*)$/;
const BULLET = /^(\s*)[-*]\s+(.*)$/;
const NUMBERED = /^(\s*)(\d+)\.\s+(.*)$/;
const QUOTE = /^(\s*)>\s?(.*)$/;
const DIVIDER = /^\s*(-{3,}|\*{3,})\s*$/;
const INDENT = /^(\s+)(.*)$/;
const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
const INLINE_RE = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|(?<![\w])_[^_]+_(?![\w])|@\d{4}-\d{2}-\d{2} \d{2}:\d{2})/g;
const TAG = /(^|\s)(#[\p{L}\p{N}_/-]+)/gu;

function Inline({ text, style }) {
  const { colors, fonts } = useTheme();
  // **bold**, _italic_, ~~strike~~, `code`, [links](url), due dates and #tags; everything else is plain text.
  const parts = [];
  text.split(INLINE_RE).forEach((chunk, i) => {
    if (!chunk) return;
    if (/^~~[^~]+~~$/.test(chunk)) {
      parts.push(<Text key={`s${i}`} style={{ textDecorationLine: 'line-through' }}>{chunk.slice(2, -2)}</Text>);
      return;
    }
    if (/^`[^`]+`$/.test(chunk)) {
      parts.push(<Text key={`c${i}`} style={{ fontFamily: MONO, fontSize: 15, backgroundColor: colors.surfaceAlt || colors.border }}>{chunk.slice(1, -1)}</Text>);
      return;
    }
    if (/^_[^_]+_$/.test(chunk)) {
      parts.push(<Text key={`i${i}`} style={{ fontStyle: 'italic' }}>{chunk.slice(1, -1)}</Text>);
      return;
    }
    const link = chunk.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      parts.push(
        <Text key={`l${i}`} accessibilityRole="link" style={{ color: colors.primary, textDecorationLine: 'underline' }}
          onPress={(e) => { e?.stopPropagation?.(); Linking.openURL(link[2]).catch(() => {}); }}>{link[1]}</Text>,
      );
      return;
    }
    const due = chunk.match(/^@(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/);
    if (due) {
      parts.push(<Text key={`d${i}`} style={{ color: colors.accent, fontFamily: fonts.sansMedium, fontSize: 14 }}>{`  ⏰ ${formatDueToken(due[1], due[2])}`}</Text>);
      return;
    }
    if (/^\*\*[^*]+\*\*$/.test(chunk)) {
      parts.push(<Text key={`b${i}`} style={{ fontFamily: fonts.sansSemi }}>{chunk.slice(2, -2)}</Text>);
      return;
    }
    let last = 0;
    for (const m of chunk.matchAll(TAG)) {
      const at = m.index + m[1].length;
      parts.push(chunk.slice(last, at));
      parts.push(<Text key={`t${i}-${at}`} style={{ color: colors.primary, fontFamily: fonts.sansMedium }}>{m[2]}</Text>);
      last = at + m[2].length;
    }
    parts.push(chunk.slice(last));
  });
  return <Text style={style}>{parts}</Text>;
}

/** Rendered Markdown with tappable checkboxes. */
export default function MarkdownView({ body, onToggle }) {
  const { colors, fonts } = useTheme();
  const base = { fontFamily: fonts.sans, fontSize: 17, lineHeight: 26, color: colors.text };

  return (
    <View>
      {body.split('\n').map((line, i) => {
        const key = `${i}`;
        let m;
        if ((m = line.match(HEADING))) {
          const size = [32, 26, 22, 20, 18, 17][m[1].length - 1];
          return <Inline key={key} text={m[2]} style={{ ...base, fontFamily: fonts.serif, fontSize: size, lineHeight: size * 1.25, marginTop: i ? 12 : 0, marginBottom: 4 }} />;
        }
        if ((m = line.match(TASK))) {
          const done = m[2] !== ' ';
          return (
            <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`Toggle ${m[3]}`} onPress={(e) => { e?.stopPropagation?.(); onToggle(i); }} style={[styles.row, { paddingLeft: m[1].length * 8 }]}>
              <Ionicons name={done ? 'checkbox' : 'square-outline'} size={22} color={done ? colors.primary : colors.textMuted} />
              <Inline text={m[3]} style={{ ...base, flex: 1, color: done ? colors.textMuted : colors.text, textDecorationLine: done ? 'line-through' : 'none' }} />
            </Pressable>
          );
        }
        if ((m = line.match(BULLET)) || (m = line.match(NUMBERED))) {
          const numbered = m.length === 4;
          return (
            <View key={key} style={[styles.row, { paddingLeft: m[1].length * 8 }]}>
              <Text style={{ ...base, color: colors.textMuted, minWidth: 22 }}>{numbered ? `${m[2]}.` : '•'}</Text>
              <Inline text={numbered ? m[3] : m[2]} style={{ ...base, flex: 1 }} />
            </View>
          );
        }
        if ((m = line.match(DIVIDER))) {
          return <View key={key} accessibilityLabel="Divider" style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 12 }} />;
        }
        if ((m = line.match(QUOTE))) {
          return (
            <View key={key} accessibilityLabel="Quote" style={{ borderLeftWidth: 3, borderLeftColor: colors.primary, paddingLeft: 12, marginLeft: m[1].length * 8, marginVertical: 2 }}>
              <Inline text={m[2]} style={{ ...base, color: colors.textMuted }} />
            </View>
          );
        }
        if ((m = line.match(INDENT)) && m[2].trim()) {
          return <Inline key={key} text={m[2]} style={{ ...base, paddingLeft: m[1].length * 8 }} />;
        }
        if (!line.trim()) return <View key={key} style={{ height: 12 }} />;
        return <Inline key={key} text={line} style={base} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 2 },
});
