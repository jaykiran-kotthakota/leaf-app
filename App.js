import React, { useRef } from 'react';
import { View, Platform, StyleSheet, useWindowDimensions, Pressable, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';

import NotesScreen from './src/screens/NotesScreen';
import SearchScreen from './src/screens/SearchScreen';
import TasksScreen from './src/screens/TasksScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import EditorScreen from './src/screens/EditorScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { fontAssets, fonts } from './src/theme/fonts';
import { NotesProvider, useNotes } from './src/data/NotesContext';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const navRef = createNavigationContainerRef();

const TABS = {
  Notes: { label: 'Notes', active: 'document-text', inactive: 'document-text-outline' },
  Search: { label: 'Search', active: 'search', inactive: 'search-outline' },
  Tasks: { label: 'Tasks', active: 'checkbox', inactive: 'checkbox-outline' },
  Settings: { label: 'Settings', active: 'settings', inactive: 'settings-outline' },
};

function useTabPress(state, navigation) {
  return (route, index) => {
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (state.index !== index && !event.defaultPrevented) {
      navigation.navigate(route.name);
    }
  };
}

// "+" always opens a fresh note; it's only created once something is typed.
const openAdd = (state, navigation) => navigation.navigate('Editor', {});

const AddButton = ({ onPress }) => {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityLabel="New note" onPress={onPress} style={({ pressed }) => [styles.addBtn, { backgroundColor: colors.primary }, pressed && { opacity: 0.85 }]}>
      <Ionicons name="add" size={30} color={colors.onPrimary} />
    </Pressable>
  );
};

const MobileBottomTabs = ({ state, navigation }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const onPress = useTabPress(state, navigation);

  const renderTab = (route, index) => {
    const isFocused = state.index === index;
    const tab = TABS[route.name];
    return (
      <Pressable key={route.key} onPress={() => onPress(route, index)} style={styles.tabItem}>
        <Ionicons name={isFocused ? tab.active : tab.inactive} size={24} color={isFocused ? colors.text : colors.textMuted} />
        <Text style={[styles.tabLabel, { color: isFocused ? colors.text : colors.textMuted, fontFamily: isFocused ? fonts.sansSemi : fonts.sans }]}>
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.tabBar, { backgroundColor: colors.bg, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.slice(0, 2).map((r, i) => renderTab(r, i))}
      <View style={styles.tabItem}>
        <AddButton onPress={() => openAdd(state, navigation)} />
      </View>
      {state.routes.slice(2).map((r, i) => renderTab(r, i + 2))}
    </View>
  );
};

const WebSidebar = ({ state, navigation }) => {
  const { colors } = useTheme();
  const onPress = useTabPress(state, navigation);

  return (
    <View style={[styles.sidebar, { backgroundColor: colors.bg, borderRightColor: colors.border }]}>
      <Text style={[styles.sidebarTitle, { color: colors.text }]}>Leaf</Text>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const tab = TABS[route.name];
        return (
          <Pressable
            key={route.key}
            onPress={() => onPress(route, index)}
            style={[styles.sidebarLink, isFocused && { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name={isFocused ? tab.active : tab.inactive} size={20} color={isFocused ? colors.text : colors.textMuted} />
            <Text style={[styles.sidebarLinkText, { color: isFocused ? colors.text : colors.textMuted, fontFamily: isFocused ? fonts.sansSemi : fonts.sans }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
      <Pressable onPress={() => openAdd(state, navigation)} style={[styles.sidebarAdd, { backgroundColor: colors.primary }]}>
        <Ionicons name="add" size={20} color={colors.onPrimary} />
        <Text style={[styles.sidebarAddText, { color: colors.onPrimary }]}>New note</Text>
      </Pressable>
    </View>
  );
};

function MainTabs() {
  const { width } = useWindowDimensions();
  const isWebWide = Platform.OS === 'web' && width > 768;
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      tabBar={(props) => (isWebWide ? <WebSidebar {...props} /> : <MobileBottomTabs {...props} />)}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg, marginLeft: isWebWide ? 250 : 0 } }}
    >
      <Tab.Screen name="Notes" component={NotesScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function RootApp() {
  const [fontsLoaded] = useFonts(fontAssets);
  const { colors, isDarkMode } = useTheme();
  const { settings } = useNotes();
  const captured = useRef(false);

  // Open-to-capture: launch straight into a blank note with the keyboard up (Settings can turn it off).
  const onReady = () => {
    if (captured.current || !settings?.openToCapture) return;
    captured.current = true;
    navRef.navigate('Editor', {});
  };

  const navTheme = {
    ...DefaultTheme,
    colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.surface, primary: colors.primary, text: colors.text, border: colors.border },
  };

  if (!fontsLoaded || !settings) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <View style={[styles.webContainer, { backgroundColor: colors.bg }]}>
      <NavigationContainer ref={navRef} theme={navTheme} onReady={onReady}>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="Editor" component={EditorScreen} />
          <Stack.Screen name="History" component={HistoryScreen} options={{ presentation: 'modal' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <NotesProvider>
          <RootApp />
        </NotesProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  webContainer: { flex: 1, width: '100%' },
  tabBar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, paddingTop: 10 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 12, marginTop: 4 },
  addBtn: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sidebar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 250, borderRightWidth: 1, paddingVertical: 32, paddingHorizontal: 20, gap: 6 },
  sidebarTitle: { fontFamily: fonts.serif, fontSize: 28, marginBottom: 32, paddingHorizontal: 12 },
  sidebarLink: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: 'transparent' },
  sidebarLinkText: { fontSize: 15, marginLeft: 12 },
  sidebarAdd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, paddingVertical: 12, borderRadius: 14 },
  sidebarAddText: { fontFamily: fonts.sansSemi, fontSize: 15, marginLeft: 8 },
});
