import { queryClient } from '#lib/queries/client.ts';
import { getSessionsQuery } from '#lib/queries/session.query.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
  await parent();
  await queryClient.query(getSessionsQuery());
};
