import { expect, it } from 'vitest';
import { load } from './+page.ts';

it('keeps the public home page independent of the session and initial setup', () => {
  expect(load({} as Parameters<typeof load>[0])).toEqual({ meta: { title: 'Orbit Photos' } });
});
