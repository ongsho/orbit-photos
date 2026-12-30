import { queryClient } from '#lib/queries/client.ts';
import { getSessionsQuery } from '#lib/queries/session.query.ts';
import { authenticate } from '#lib/utils/auth.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ url }) => {
  await authenticate(url);
  await queryClient.query(getSessionsQuery());
};
