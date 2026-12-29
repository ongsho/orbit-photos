import { compareInventory } from 'src/gallery/utils/orbit-reconcile.js';

it('reports missing, extra and incorrectly sized originals without deleting objects', () => {
  expect(
    compareInventory(
      [
        { path: 'a', bytes: '2' },
        { path: 'b', bytes: '3' },
        { path: 'c', bytes: '2' },
      ],
      [
        { key: 'a', size: 2 },
        { key: 'b', size: 2 },
        { key: 'd', size: 7 },
      ],
    ),
  ).toEqual({ missing: 1, wrongSize: 1, untracked: 1 });
});
