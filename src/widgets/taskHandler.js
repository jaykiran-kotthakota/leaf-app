import { repo as defaultRepo } from '../data/repo';
import { toggleTask } from '../core/edit';
import { renderLeafWidget } from './render';
import { refreshWidgets } from './refresh';

const OPEN_TASK = /^(\s*[-*]\s+\[) (\].*)$/;
const taskText = (raw) => (raw.match(/^\s*[-*]\s+\[[ xX]\]\s+(.*)$/)?.[1] ?? '').trim();

/** Line to toggle: the reported line if it's still that open task, else the first open task with the same text. */
function findLine(body, line, text) {
  const lines = body.split('\n');
  const at = lines[line];
  if (at !== undefined && OPEN_TASK.test(at) && taskText(at) === text) return line;
  return lines.findIndex((l) => OPEN_TASK.test(l) && taskText(l) === text);
}

/** Tick a task from the widget, with the app closed. Saves through repo.save (records a revision). */
export async function completeTask({ noteId, line, text }, { repo = defaultRepo } = {}) {
  try {
    const note = await repo.get(noteId);
    if (!note) return;
    const at = findLine(note.body, Number(line), String(text ?? ''));
    if (at < 0) return;
    await repo.save({ ...note, body: toggleTask(note.body, at) });
    await refreshWidgets();
  } catch {
    // Never crash the headless task.
  }
}

export async function widgetTaskHandler({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }) {
  if (widgetAction === 'WIDGET_DELETED') return;
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'COMPLETE_TASK') await completeTask(clickActionData || {});
  // OPEN_URI / OPEN_APP clicks are handled natively and never reach here.
  const rep = renderLeafWidget(widgetInfo.widgetName, await defaultRepo.all());
  if (rep) renderWidget(rep);
}
