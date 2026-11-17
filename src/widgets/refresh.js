import { Platform } from 'react-native';
import { repo } from '../data/repo';
import { WIDGET_NAMES, renderLeafWidget } from './render';

/** Redraw every placed Leaf widget from the repo. No-op off Android; never throws. */
export async function refreshWidgets() {
  if (Platform.OS !== 'android') return;
  try {
    const { requestWidgetUpdate } = require('react-native-android-widget');
    const notes = await repo.all();
    await Promise.all(WIDGET_NAMES.map((widgetName) => requestWidgetUpdate({ widgetName, renderWidget: () => renderLeafWidget(widgetName, notes) })));
  } catch {
    // Widgets are best-effort; the app must never fail because of them.
  }
}
