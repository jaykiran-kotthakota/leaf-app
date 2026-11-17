import { linking } from '../linking';

const leaf = (p) => linking.getStateFromPath(p, linking.config);
const route = (state) => { let r = state.routes[state.routes.length - 1]; while (r.state) r = r.state.routes[r.state.routes.length - 1]; return r; };

test('prefix is the leaf scheme', () => expect(linking.prefixes).toContain('leaf://'));
test('note/<id> opens that note (view mode)', () => expect(route(leaf('note/abc'))).toMatchObject({ name: 'Editor', params: { id: 'abc' } }));
test('new opens a blank note', () => expect(route(leaf('new'))).toMatchObject({ name: 'Editor', params: {} }));
test('checklist template opens the editor with the template', () =>
  expect(route(leaf('new?template=checklist'))).toMatchObject({ name: 'Editor', params: { template: 'checklist' } }));
test('search opens the Search tab', () => expect(route(leaf('search'))).toMatchObject({ name: 'Search' }));
