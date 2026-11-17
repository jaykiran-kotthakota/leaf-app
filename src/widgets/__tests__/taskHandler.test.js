import { completeTask, widgetTaskHandler } from '../taskHandler';
import { createRepo } from '../../data/repo';

jest.mock('../refresh', () => ({ refreshWidgets: jest.fn(async () => {}) }));
const { refreshWidgets } = require('../refresh');

const memory = () => {
  const m = new Map();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); }, removeItem: async (k) => { m.delete(k); } };
};
const seed = async (body) => {
  const repo = createRepo(memory());
  await repo.save({ id: 'n1', body, pinned: false, archived: false, createdAt: 'x', updatedAt: 'x', openedAt: 'x' });
  return repo;
};
beforeEach(() => jest.clearAllMocks());

test('ticking toggles the reported line and refreshes widgets', async () => {
  const repo = await seed('Shop\n- [ ] milk\n- [ ] eggs');
  await completeTask({ noteId: 'n1', line: 1, text: 'milk' }, { repo });
  expect((await repo.get('n1')).body).toBe('Shop\n- [x] milk\n- [ ] eggs');
  expect((await repo.revisions('n1')).length).toBeGreaterThan(0);
  expect(refreshWidgets).toHaveBeenCalled();
});

test('when lines moved since the widget drew, the matching text is toggled', async () => {
  const repo = await seed('New top line\nShop\n- [ ] milk\n- [ ] eggs');
  await completeTask({ noteId: 'n1', line: 1, text: 'milk' }, { repo });
  expect((await repo.get('n1')).body).toBe('New top line\nShop\n- [x] milk\n- [ ] eggs');
});

test('an already-done or missing task line changes nothing', async () => {
  const repo = await seed('Shop\n- [x] milk');
  await completeTask({ noteId: 'n1', line: 1, text: 'milk' }, { repo });
  expect((await repo.get('n1')).body).toBe('Shop\n- [x] milk');
});

test('a deleted note does nothing and does not throw', async () => {
  const repo = await seed('Shop\n- [ ] milk');
  await repo.remove('n1');
  await expect(completeTask({ noteId: 'n1', line: 1, text: 'milk' }, { repo })).resolves.toBeUndefined();
});

test.each(['LeafRecent', 'LeafQuick', 'LeafTasks'])('WIDGET_UPDATE renders %s in light and dark', async (widgetName) => {
  const renderWidget = jest.fn();
  await widgetTaskHandler({ widgetInfo: { widgetName, widgetId: 1, width: 250, height: 180 }, widgetAction: 'WIDGET_UPDATE', renderWidget });
  expect(renderWidget).toHaveBeenCalledTimes(1);
  const rep = renderWidget.mock.calls[0][0];
  expect(rep.light).toBeTruthy();
  expect(rep.dark).toBeTruthy();
});

test('WIDGET_CLICK COMPLETE_TASK ticks then re-renders the widget', async () => {
  const renderWidget = jest.fn();
  await widgetTaskHandler({
    widgetInfo: { widgetName: 'LeafTasks', widgetId: 1, width: 250, height: 180 },
    widgetAction: 'WIDGET_CLICK', clickAction: 'COMPLETE_TASK', clickActionData: { noteId: 'zzz', line: 0, text: 'x' }, renderWidget,
  });
  expect(renderWidget).toHaveBeenCalledTimes(1);
});
