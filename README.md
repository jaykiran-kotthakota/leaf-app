# Leaf

A fast, local-first notes app for Android and web. It opens straight into a blank note, saves everything as you type, finds notes even with typos, turns checklist items with dates into reminders, and can sync notes between devices.

Android package: `com.jaykiran.leaf` · Firebase project: `nudge-e8f56` · Expo SDK 58 · React Native 0.88

## What it does

| Tab | What you see |
|---|---|
| **Notes** | A daily "Worth another look" card (3 older notes to keep, pin or archive), **Pinned**, **Inbox**, and an archive section |
| **Search** | Instant fuzzy search across all notes (typo tolerant, prefix matching, includes archived notes), plus tag chips |
| **Tasks** | Every open checklist item from every note, grouped: overdue, today, upcoming, anytime. Tick one to complete it in its note |
| **Settings** | Export/import, open-to-capture, dark mode, Account (Profile), sync status, updates |

Note editor:
- **View mode** for existing notes: tap the text to edit; tap a checkbox to tick it.
- **Edit mode** for new notes, opening with the keyboard up.
- **Formatting toolbar** above the keyboard: headings, lists, checkboxes, bold, italic, strikethrough, code, quote, divider, link, indent, date.
- Typing shortcuts: `- ` list, `1. ` numbered, `[] ` checkbox, `[x] ` done checkbox, `# ` heading, `> ` quote, `---` divider.
- **Dates on tasks:** "call bank tomorrow 5pm" becomes a fixed date when you finish the line, so it reminds you on the right day.
- **History:** the last 50 versions of each note, with restore.
- **Share, pin, delete** from the top bar.

## Using it — Android

1. Install and open. You land on a blank note, ready to type.
2. Type. Your note is saved as you type and whenever you leave the app.
3. Use the toolbar above the keyboard for formatting, or type shortcuts.
4. Tap **+** for a new note, or use the widgets: **Recent notes**, **New note** (New note / New checklist / Search), and **Tasks** (tick tasks from the home screen).
5. Use **Search** to find anything, including words you misspell.
6. Use **Tasks** to see everything due, and tick items off.
7. Settings → **Export all notes** saves a zip of Markdown files; **Import** brings them back. Notes never need an account.
8. Settings → Account → **Sign in with Google** to sync notes to your other devices and the web. Notes you write while signed out stay on the phone.

## Using it — Web

Open the hosted site or run it locally. The same notes, search, tasks and formatting work in the browser. Sign in with the same Google account to see the notes from your phone.

## Commands

```bash
# install (from the workspace root that holds node_modules)
npm install

# run in the browser
npx expo start --web --port 8093

# tests (206)
npx jest

# web build
npx expo export --platform web --output-dir dist

# Android release APK on this Mac
npx eas-cli@latest build -p android --profile preview --local --output leaf.apk
adb install -r leaf.apk

# over-the-air update for code-only changes
npx eas-cli@latest update --channel preview --environment preview --platform android
```

Configuration: Firebase settings come from `EXPO_PUBLIC_FIREBASE_*` and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in a git-ignored `.env`, or EAS environment variables. Leaf's data rules are in `docs/firestore-notes-rules.patch` (apply to the shared `firestore.rules` in the Nudge repo, then deploy).

## Tables and data stored

Cloud (Firestore, project `nudge-e8f56`, only after you sign in):

| Path | Contents |
|---|---|
| `users/{uid}` | display name (shared with the other apps; Leaf writes only this field) |
| `users/{uid}/notes/{id}` | one document per note: markdown body, pinned, archived, created/updated/opened times, tombstones for deleted notes |

Revision history is kept on the phone only and is never synced.

On the phone (AsyncStorage, local only):

| Key | Contents |
|---|---|
| `leaf.notes` | every note (tombstones included, so deletes propagate) |
| `leaf.revisions.{noteId}` | up to 50 earlier versions of that note (about 1 MB cap per note) |
| `leaf.settings` | open-to-capture, display name, preferences |
| `leaf.resurfaced` | which notes were shown in the daily card, so they aren't repeated for 30 days |
| `leaf.auto_archived_on` | the day auto-archive last ran |

## How data flows

1. Typing is saved to the phone about every 400 ms, and immediately when you leave the note or the app goes to the background.
2. Every save creates a revision (at most one per minute per note), so you can restore earlier versions.
3. Notes not touched for 90 days are archived automatically (never pinned ones); they stay searchable.
4. Tasks with dates schedule reminders on the phone; ticking a task from a widget edits its note.
5. When signed in, notes sync: when two devices change the same note, the later version wins and the other is kept as a "conflict copy", so nothing is lost. Notes over 900 KB stay on the phone.

## Project layout

```
src/core/        pure logic: derive titles/tags/tasks, editing helpers, revisions, resurface, export
src/data/        local store with locked writes, notes context, saver
src/search/      fuzzy search index
src/notify/      task reminders
src/sync/        Firebase, three-way merge with conflict copies, Google sign-in
src/screens/     Notes, Search, Tasks, Settings, Editor, History, Profile
src/widgets/     Android home-screen widgets
src/components/  toolbar, markdown view, pill navigation, dialogs
```

## Status

Verified: 206 unit tests pass; web build works; notes, search, tasks, the formatting toolbar, export/import and the home-screen widgets were installed and tested on Android. Sync and Google sign-in need the Firestore rules deployed for the shared project before they work end to end.
