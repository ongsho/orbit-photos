import { authenticate } from '#lib/utils/auth.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ url }) => {
  await authenticate(url);
};
