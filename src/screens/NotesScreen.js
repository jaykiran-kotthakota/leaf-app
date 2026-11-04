import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { pickResurface, autoArchive } from '../core/resurface';
import { deriveTitle } from '../core/derive';
import { localString } from '../core/time';
import { deviceTz, makeNote } from '../core/model';
import { Screen, Title, SectionLabel, Card, Chip, Button } from '../components/ui';
import NoteRow from '../components/NoteRow';

const SHOWN_KEY = 'leaf.resurfaced';
const ARCHIVED_DAY_KEY = 'leaf.auto_archived_on';

const STARTERS = [
  '# Welcome to Leaf\nEverything you type is saved instantly and kept on this device.\n\n- Type "- " for a list\n- Type "[] " for a checkbox\n- Add #tags anywhere to organise\n\nOlder notes come back to you on the home screen, so nothing gets lost.',
  '# Groceries #home\n- [ ] milk\n- [ ] bread\n- [ ] pick up parcel tomorrow 6pm',
  '# Ideas #ideas\nA place for half-formed thoughts. Search finds them even if you misspell a word.',
];

function greeting(d) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function ResurfaceCard({ picks, onOpen, onKeep, onPin, onArchive }) {
  const { colors, fonts } = useTheme();
  return (
    <Card style={{ backgroundColor: colors.ink, borderColor: colors.ink }}>
      <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.onInk, opacity: 0.7 }}>From your archive of thoughts</Text>
      <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.onInk, marginTop: 2, marginBottom: 12 }}>Worth another look</Text>
      {picks.map((n) => (
        <View key={n.id} style={[styles.pick, { borderTopColor: 'rgba(255,255,255,0.12)' }]}>
          <Pressable style={{ flex: 1 }} onPress={() => onOpen(n)}>
            <Text numberOfLines={1} style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: colors.onInk }}>{deriveTitle(n.body) || 'Untitled'}</Text>
          </Pressable>
          {[['checkmark', 'Keep', onKeep], ['bookmark-outline', 'Pin', onPin], ['archive-outline', 'Archive', onArchive]].map(([icon, label, fn]) => (
            <Pressable key={label} accessibilityLabel={`${label} ${deriveTitle(n.body)}`} onPress={() => fn(n)} hitSlop={8} style={{ padding: 4 }}>
              <Ionicons name={icon} size={19} color={colors.onInk} style={{ opacity: 0.8 }} />
            </Pressable>
          ))}
        </View>
      ))}
    </Card>
  );
}

export default function NotesScreen({ navigation }) {
  const { colors, fonts } = useTheme();
  const { notes, loaded, patch, importMany } = useNotes();
  const [shown, setShown] = useState(null);
  const [dismissed, setDismissed] = useState([]);
  const [showArchived, setShowArchived] = useState(false);
  const now = new Date();
  const day = localString(now, deviceTz()).slice(0, 10);

  useEffect(() => {
    AsyncStorage.getItem(SHOWN_KEY).then((v) => setShown(v ? JSON.parse(v) : {})).catch(() => setShown({}));
  }, []);

  // Once a day, quietly archive notes untouched for 90 days (they stay searchable).
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.getItem(ARCHIVED_DAY_KEY).then(async (last) => {
      if (last === day) return;
      for (const id of autoArchive(notes, new Date())) await patch(id, { archived: true });
      await AsyncStorage.setItem(ARCHIVED_DAY_KEY, day);
    }).catch(() => {});
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const picks = useMemo(() => (shown ? pickResurface(notes, day, shown).filter((n) => !dismissed.includes(n.id)) : []), [notes, shown, day, dismissed]);

  // Remember what was shown so the same note doesn't come back for 30 days.
  useEffect(() => {
    if (!shown || !picks.length) return;
    const next = { ...shown };
    let changed = false;
    picks.forEach((n) => { if (next[n.id] !== day) { next[n.id] = day; changed = true; } });
    if (changed) AsyncStorage.setItem(SHOWN_KEY, JSON.stringify(next)).catch(() => {});
  }, [picks, shown, day]);

  const dismiss = (n) => setDismissed((d) => [...d, n.id]);
  const live = notes.filter((n) => !n.archived).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const pinned = live.filter((n) => n.pinned);
  const recent = live.filter((n) => !n.pinned);
  const archived = notes.filter((n) => n.archived).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const open = (n) => navigation.navigate('Editor', { id: n.id });

  return (
    <Screen>
      <Title eyebrow={now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}>{greeting(now)}</Title>

      {picks.length ? (
        <ResurfaceCard
          picks={picks}
          onOpen={open}
          onKeep={dismiss}
          onPin={(n) => { patch(n.id, { pinned: true }); dismiss(n); }}
          onArchive={(n) => { patch(n.id, { archived: true }); dismiss(n); }}
        />
      ) : null}

      {loaded && !notes.length ? (
        <Card>
          <Ionicons name="leaf-outline" size={26} color={colors.primary} />
          <Text style={{ fontFamily: fonts.serif, fontSize: 24, color: colors.text, marginTop: 8 }}>A blank page.</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 4, marginBottom: 14 }}>
            Tap + to write your first note, or start with a few examples.
          </Text>
          <Button label="Add 3 starter notes" variant="secondary" onPress={() => importMany(STARTERS.map((body) => makeNote({ body })))} />
        </Card>
      ) : null}

      {pinned.length ? (
        <>
          <SectionLabel right={`${pinned.length}`}>Pinned</SectionLabel>
          {pinned.map((n) => <NoteRow key={n.id} note={n} onPress={() => open(n)} />)}
        </>
      ) : null}

      {recent.length ? (
        <>
          <SectionLabel right={`${recent.length}`}>Inbox</SectionLabel>
          {recent.map((n) => <NoteRow key={n.id} note={n} onPress={() => open(n)} />)}
        </>
      ) : null}

      {archived.length ? (
        <View style={{ marginTop: 16, alignItems: 'flex-start' }}>
          <Chip label={showArchived ? 'Hide archive' : `Archive · ${archived.length}`} onPress={() => setShowArchived(!showArchived)} />
          {showArchived ? <View style={{ alignSelf: 'stretch', marginTop: 10 }}>{archived.map((n) => <NoteRow key={n.id} note={n} onPress={() => open(n)} />)}</View> : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pick: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
});
