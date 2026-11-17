import React, { useEffect, useRef, useState } from 'react';
import { View, TextInput, Pressable, ScrollView, StyleSheet, Platform, Share, KeyboardAvoidingView, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { applyChange, toggleTask } from '../core/edit';
import { deriveTitle } from '../core/derive';
import { pinAll, onEnterPin } from '../core/dates';
import { deviceTz } from '../core/model';
import { useDialog } from '../components/Dialog';
import MarkdownView from '../components/MarkdownView';
import FormatBar from '../components/FormatBar';
import { keyboardGap } from '../core/keyboard';
import { applyFormat } from '../core/format';

export default function EditorScreen({ navigation, route }) {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const api = useNotes();
  const dialog = useDialog();
  const id = route?.params?.id;
  // A new note gets its id up front but is only written once something is typed.
  // Widget "New checklist" (leaf://new?template=checklist) starts the body with an open task.
  const template = route?.params?.template === 'checklist' ? { body: '- [ ] ' } : undefined;
  const note = useRef(api.notes.find((n) => n.id === id) || api.newNote(template)).current;
  const [body, setBody] = useState(note.body);
  const [pinned, setPinned] = useState(note.pinned);
  const pinnedRef = useRef(note.pinned);
  // Existing notes open read-only; a brand-new note opens straight into editing.
  const [reading, setReading] = useState(!!id);
  const [selection, setSelection] = useState(undefined);
  // Android: pin FormatBar to the keyboard's top edge. Measured against our own window, so it is
  // right whether or not the system resized the window (edge-to-edge) — never lifted twice.
  const [windowH, setWindowH] = useState(0);
  const [keyboardTopY, setKeyboardTopY] = useState(null);
  useEffect(() => {
    if (Platform.OS === 'ios') return undefined;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboardTopY(e.endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardTopY(null));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const barGap = Platform.OS === 'ios' ? 0 : keyboardTopY == null ? insets.bottom : keyboardGap(windowH, keyboardTopY);
  const cursor = useRef(note.body.length);
  const selEnd = useRef(note.body.length);
  const isNew = !id;

  useEffect(() => {
    if (!isNew) api.patch(note.id, { openedAt: new Date().toISOString() });
    // Leaving the editor pins any relative due dates and writes immediately, so nothing is lost.
    const off = navigation.addListener?.('beforeRemove', () => {
      pinAndFlush();
    });
    return off;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = (text) => {
    latest.current = text;
    setBody(text);
    if (isNew && !text.trim() && !note.body) return;
    // The user clearing their own note in the editor is intentional, so it may overwrite (unlike sync).
    // Existing notes only take the body (repo merges); a new note's first write carries the pin state.
    api.edit({ ...note, body: text, pinned: pinnedRef.current }, { force: !text.trim() });
  };

  const latest = useRef(note.body);
  const pinAndFlush = () => {
    const pinned = pinAll(latest.current, new Date(), deviceTz());
    if (pinned !== latest.current) commit(pinned);
    // Ask for notification permission only after a note with a dated task is finished, never mid-typing.
    if (/@\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(pinned)) api.askNotificationPermission();
    return api.flush();
  };

  const onChangeText = (next) => {
    const res = applyChange(body, next, cursor.current);
    // A finished line (Enter pressed) gets its "tomorrow 5pm" frozen into a fixed date.
    if (res.cursor != null) {
      const pinned = onEnterPin(res.text, res.cursor, new Date(), deviceTz());
      res.text = pinned.text;
      res.cursor = pinned.cursor;
    }
    commit(res.text);
    if (res.cursor != null) {
      cursor.current = res.cursor;
      selEnd.current = res.cursor;
      setSelection({ start: res.cursor, end: res.cursor });
    } else {
      selEnd.current = cursor.current;
    }
  };

  const onFormat = (kind) => {
    const start = Math.min(cursor.current, body.length);
    const end = Math.min(Math.max(selEnd.current, start), body.length);
    const res = applyFormat(body, { start, end }, kind);
    commit(res.text);
    cursor.current = res.selection.start;
    selEnd.current = res.selection.end;
    setSelection(res.selection);
  };

  const togglePin = () => {
    pinnedRef.current = !pinned;
    setPinned(!pinned);
    if (!isNew || body.trim()) api.patch(note.id, { pinned: !pinned });
  };

  const del = async () => {
    const yes = await dialog.confirm({ title: 'Delete note?', message: 'You can still restore it from History until it syncs.', confirmLabel: 'Delete note', destructive: true });
    if (!yes) return;
    await api.flush();
    await api.remove(note.id);
    navigation.goBack();
  };

  const tool = (icon, label, onPress, active) => (
    <Pressable accessibilityLabel={label} onPress={onPress} hitSlop={10} style={styles.tool}>
      <Ionicons name={icon} size={22} color={active ? colors.primary : colors.textMuted} />
    </Pressable>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      enabled={Platform.OS === 'ios'}
      onLayout={(e) => setWindowH(e.nativeEvent.layout.height)}
      style={[styles.flex, { backgroundColor: colors.bg }]}
    >
      <View style={[styles.bar, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        {tool('chevron-back', 'Back', () => navigation.goBack())}
        <View style={{ flex: 1 }} />
        {tool(reading ? 'create-outline' : 'eye-outline', reading ? 'Edit mode' : 'Read mode', () => setReading(!reading), reading)}
        {tool(pinned ? 'bookmark' : 'bookmark-outline', pinned ? 'Unpin note' : 'Pin note', togglePin, pinned)}
        {!isNew ? tool('time-outline', 'History', async () => { await api.flush(); navigation.navigate('History', { id: note.id }); }) : null}
        {tool('share-outline', 'Share', () => Share.share({ message: body, title: deriveTitle(body) }).catch(() => {}))}
        {!isNew ? tool('trash-outline', 'Delete', () => { del(); }) : null}
      </View>

      {reading ? (
        <ScrollView contentContainerStyle={[styles.page, { flexGrow: 1 }]}>
          <Pressable
            accessibilityLabel="Edit note body"
            onPress={() => { cursor.current = body.length; selEnd.current = body.length; setSelection({ start: body.length, end: body.length }); setReading(false); }}
            style={{ flexGrow: 1, minHeight: 300 }}
          >
            <MarkdownView body={body} onToggle={(line) => commit(toggleTask(body, line))} />
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={[styles.page, { flexGrow: 1 }]} keyboardShouldPersistTaps="handled">
          <TextInput
            accessibilityLabel="Note text"
            autoFocus={isNew || !!selection}
            multiline
            value={body}
            selection={selection}
            onSelectionChange={(e) => {
              cursor.current = e.nativeEvent.selection.start;
              selEnd.current = e.nativeEvent.selection.end ?? e.nativeEvent.selection.start;
              setSelection(undefined);
            }}
            onChangeText={onChangeText}
            onBlur={pinAndFlush}
            placeholder={'Start typing…\n\nTips: "- " makes a list, "[] " a checkbox, #tags organise.'}
            placeholderTextColor={colors.textFaint}
            textAlignVertical="top"
            style={[styles.input, { color: colors.text, fontFamily: fonts.sans }]}
          />
        </ScrollView>
      )}
      {reading ? null : (
        <View style={{ paddingBottom: barGap }}>
          <FormatBar onFormat={onFormat} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  tool: { padding: 6 },
  page: { padding: 20, width: '100%', maxWidth: 760, marginHorizontal: 'auto' },
  input: { flex: 1, minHeight: 400, fontSize: 17, lineHeight: 26, ...Platform.select({ web: { outlineStyle: 'none' }, default: {} }) },
});
