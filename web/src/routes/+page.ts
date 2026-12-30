import type { PageLoad } from './$types';

// The parent layout initializes the session and handles maintenance mode.
export const load: PageLoad = () => ({ meta: { title: 'Orbit Photos' } });
