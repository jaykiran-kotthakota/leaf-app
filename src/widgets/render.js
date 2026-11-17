import React from 'react';
import { RecentWidget, QuickWidget, TasksWidget } from './LeafWidgets';
import { recentNotesWidgetData, quickNoteWidgetData, tasksWidgetData } from './data';
import { deviceTz } from '../core/model';

export const WIDGET_NAMES = ['LeafRecent', 'LeafQuick', 'LeafTasks'];

/** Light + dark representation; Android picks by the system theme and redraws on change. */
export function renderLeafWidget(widgetName, notes, now = new Date()) {
  const both = (C, data) => ({ light: <C data={data} dark={false} />, dark: <C data={data} dark /> });
  switch (widgetName) {
    case 'LeafRecent': return both(RecentWidget, recentNotesWidgetData(notes, now));
    case 'LeafQuick': return both(QuickWidget, quickNoteWidgetData(notes));
    case 'LeafTasks': return both(TasksWidget, tasksWidgetData(notes, now, deviceTz()));
    default: return null;
  }
}
