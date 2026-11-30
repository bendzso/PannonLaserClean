import { fail } from '@sveltejs/kit';
import { listPairs, createPair, getPair, updatePair, deletePair, move } from '$lib/server/db';
import { deleteUploads, isOwnUpload } from '$lib/server/upload';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ pairs: listPairs(false) });

export const actions: Actions = {
	create: async ({ request }) => {
		const f = await request.formData();
		const title = String(f.get('title') ?? '').trim();
		const b = { src: f.get('before_src'), thumb: f.get('before_thumb') };
		const a = { src: f.get('after_src'), thumb: f.get('after_thumb') };
		if (![b.src, b.thumb, a.src, a.thumb].every(isOwnUpload)) return fail(400, { error: 'Töltsd fel mindkét képet.' });
		createPair(title, b as { src: string; thumb: string }, a as { src: string; thumb: string });
		return { created: true };
	},
	save: async ({ request }) => {
		const f = await request.formData();
		const id = Number(f.get('id'));
		if (getPair(id)) updatePair(id, String(f.get('title') ?? '').trim(), f.get('visible') === 'on');
	},
	toggle: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		const p = getPair(id);
		if (p) updatePair(id, p.title, !p.visible);
	},
	move: async ({ request }) => {
		const f = await request.formData();
		move('ba_pairs', Number(f.get('id')), Number(f.get('dir')) < 0 ? -1 : 1);
	},
	delete: async ({ request }) => {
		deleteUploads(deletePair(Number((await request.formData()).get('id'))));
	}
};
