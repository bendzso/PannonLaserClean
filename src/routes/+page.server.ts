import { listWorks, listPairs } from '$lib/server/db';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'public, max-age=60' });
	return { works: listWorks(true), pairs: listPairs(true) };
};
