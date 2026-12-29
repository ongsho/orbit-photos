import { Route } from '#lib/route.ts';
import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) =>
  redirect(307, Route.login({ continue: Route.continue(url.searchParams.get('continue'), Route.photos()) }));
