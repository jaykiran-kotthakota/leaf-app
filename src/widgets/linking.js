import { getStateFromPath as defaultGetStateFromPath } from '@react-navigation/native';

const editor = (params) => ({ routes: [{ name: 'Main' }, { name: 'Editor', params }] });

/** Deep links from widgets: leaf://note/<id>, leaf://new[?template=checklist], leaf://search. */
export const linking = {
  prefixes: ['leaf://'],
  config: { screens: { Main: { screens: { Notes: '', Search: 'search', Tasks: 'tasks', Settings: 'settings' } }, Editor: 'note/:id' } },
  getStateFromPath(path, options) {
    const [rawPath, query = ''] = path.replace(/^\/+/, '').split('?');
    if (rawPath === 'new') {
      const template = new URLSearchParams(query).get('template');
      return editor(template === 'checklist' ? { template } : {});
    }
    return defaultGetStateFromPath(path, options);
  },
};
