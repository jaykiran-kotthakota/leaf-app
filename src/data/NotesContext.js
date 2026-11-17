import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { repo } from './repo';
import { createSaver } from './saver';
import { makeNote, deviceTz } from '../core/model';
import { taskAlerts, syncIfAllowed } from '../notify/tasks';
import { adapter } from '../notify/adapter';
import { startCloudSync, onSession, currentSession } from '../sync';
import { syncSummary } from '../sync/status';
import { refreshWidgets } from '../widgets/refresh';

const NotesContext = createContext(null);
export const useNotes = () => useContext(NotesContext);

export function NotesProvider({ children }) {
  const [notes, setNotes] = useState(null); // null = still loading
  const [settings, setSettings] = useState(null);
  const saver = useRef(createSaver(repo, 400)).current;
  // Cloud sync is optional: without Firebase config or network the app stays local-only.
  const [cloud, setCloud] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const refresh = useCallback(async () => {
    const [all, s] = await Promise.all([repo.all(), repo.settings()]);
    setNotes(all);
    setSettings(s);
  }, []);

  useEffect(() => {
    refresh();
    const off = repo.onWrite(() => {
      refresh();
      refreshWidgets();
    });
    // Never lose the last keystrokes: write the pending body as soon as the app leaves the foreground.
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') saver.flush().then(() => currentSession()?.flush()).catch(() => {});
    });
    return () => {
      off();
      sub.remove();
    };
  }, [refresh, saver]);

  useEffect(() => {
    const off = onSession(setCloud);
    setCloud(currentSession());
    startCloudSync({ repo, onChange: () => { setLastSyncedAt(new Date().toISOString()); refresh(); refreshWidgets(); } }).catch(() => {});
    return off;
  }, [refresh]);

  // Keep OS notifications in step with dated checklist items whenever notes change.
  useEffect(() => {
    if (!notes) return;
    syncIfAllowed(adapter, taskAlerts(notes, new Date(), deviceTz())).catch(() => {});
  }, [notes]);

  const value = useMemo(() => ({
    notes: notes || [],
    cloud,
    sync: syncSummary({ notes: notes || [], connected: !!cloud, lastSyncedAt }),
    loaded: notes !== null,
    settings,
    newNote: (fields) => makeNote(fields),
    /** Debounced save while typing. */
    edit: (note, opts) => saver.schedule(note, opts),
    flush: () => saver.flush(),
    saveNow: (note, opts) => repo.save(note, opts),
    patch: (id, fields) => repo.patch(id, fields),
    remove: (id) => repo.remove(id),
    restore: (id, at) => repo.restore(id, at),
    revisions: (id) => repo.revisions(id),
    importMany: (list) => repo.importMany(list),
    askNotificationPermission: async () => {
      if (await adapter.ensurePermission()) await syncIfAllowed(adapter, taskAlerts(notes || [], new Date(), deviceTz()));
    },
    updateSettings: async (p) => {
      await repo.saveSettings(p);
      refresh();
    },
  }), [notes, settings, saver, refresh, cloud, lastSyncedAt]);

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}
