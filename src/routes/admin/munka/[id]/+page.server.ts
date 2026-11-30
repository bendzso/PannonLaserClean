import { error, fail } from '@sveltejs/kit';
import { getWork, updateWork, addMedia, deleteMedia, setMediaVertical, move } from '$lib/server/db';
import { parseVideo, VideoError } from '$lib/server/video';
import { deleteUploads } from '$lib/server/upload';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const work = getWork(Number(params.id));
	if (!work) error(404, 'A munka nem található.');
	return { work };
};

const wid = (p: { id: string }) => Number(p.id);

export const actions: Actions = {
	save: async ({ request, params }) => {
		const f = await request.formData();
		const title = String(f.get('title') ?? '').trim();
		if (!title) return fail(400, { error: 'A cím nem lehet üres.' });
		updateWork(wid(params), title, String(f.get('description') ?? '').trim(), f.get('visible') === 'on');
		return { saved: true };
	},
	video: async ({ request, params }) => {
		const url = String((await request.formData()).get('url') ?? '').trim();
		try {
			const v = await parseVideo(url);
			addMedia(wid(params), { type: 'video', ...v });
			return { videoAdded: true };
		} catch (e) {
			if (e instanceof VideoError) return fail(400, { videoError: e.message, url });
			console.error(e);
			return fail(500, { videoError: 'A videó hozzáadása nem sikerült.', url });
		}
	},
	vertical: async ({ request, params }) => {
		const f = await request.formData();
		setMediaVertical(wid(params), Number(f.get('mid')), f.get('vertical') === '1');
	},
	move: async ({ request, params }) => {
		const f = await request.formData();
		move('work_media', Number(f.get('mid')), Number(f.get('dir')) < 0 ? -1 : 1, wid(params));
	},
	remove: async ({ request, params }) => {
		const f = await request.formData();
		deleteUploads(deleteMedia(wid(params), Number(f.get('mid'))));
	}
};
