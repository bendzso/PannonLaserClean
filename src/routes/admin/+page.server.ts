import { fail, redirect } from '@sveltejs/kit';
import { listWorks, createWork, getWork, updateWork, deleteWork, move } from '$lib/server/db';
import { deleteUploads } from '$lib/server/upload';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ works: listWorks(false) });

export const actions: Actions = {
	create: async ({ request }) => {
		const f = await request.formData();
		const title = String(f.get('title') ?? '').trim();
		if (!title) return fail(400, { error: 'Adj címet a munkának.' });
		const id = createWork(title, '', true);
		redirect(303, `/admin/munka/${id}`);
	},
	toggle: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		const w = getWork(id);
		if (w) updateWork(id, w.title, w.description, !w.visible);
	},
	move: async ({ request }) => {
		const f = await request.formData();
		move('works', Number(f.get('id')), Number(f.get('dir')) < 0 ? -1 : 1);
	},
	delete: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		deleteUploads(deleteWork(id));
	}
};
