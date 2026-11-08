import React from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { useNotes } from '../data/NotesContext';
import { currentUser } from '../sync/googleAuth';
import { profileSummary } from '../core/profile';
import { Card } from './ui';

/** Settings → Account: who's signed in; opens the Profile screen. */
export default function AccountCard() {
  const { colors, fonts } = useTheme();
  const navigation = useNavigation();
  const { notes, settings, sync } = useNotes();
  const p = profileSummary({ user: currentUser(), displayName: settings?.displayName, notes });

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => navigation.navigate('Profile')}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {p.photo ? <Image source={{ uri: p.photo }} style={{ width: 44, height: 44, borderRadius: 22 }} /> : (
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryMuted, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.sansSemi, fontSize: 16, color: colors.primary }}>{p.initials}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.sansSemi, fontSize: 16, color: colors.text }}>{p.name}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: colors.textMuted, marginTop: 2 }}>
              {p.method === 'google' ? p.email : 'Not signed in — tap to back up with Google'}
            </Text>
            {sync && p.method === 'google' ? (
              <View accessibilityLabel={`Sync: ${sync.label}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: sync.state === 'ok' ? colors.primary : sync.state === 'error' ? colors.danger : colors.accent }} />
                <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.textMuted }}>{sync.label}</Text>
              </View>
            ) : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </View>
      </Card>
    </Pressable>
  );
}
