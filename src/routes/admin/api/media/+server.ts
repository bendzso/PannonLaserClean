import { json, error } from '@sveltejs/kit';
import { saveImage, deleteUploads, UploadError } from '$lib/server/upload';
import { addMedia, getWork, getPair, replacePairImage } from '$lib/server/db';
import type { RequestHandler } from './$types';

/**
 * Egy kép feltöltése (fájlonként külön kérés, hogy a nagy sorozatok se akadjanak el).
 *  target = work        + id → kép hozzáadása a munkához
 *  target = pair-before | pair-after + id → előtte/utána kép cseréje
 *  target = temp        → csak mentés (új előtte/utána párhoz)
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.admin) error(401);
	const f = await request.formData();
	const file = f.get('file');
	const target = String(f.get('target') ?? '');
	const id = Number(f.get('id'));

	if (target === 'work' && !getWork(id)) error(404, 'A munka nem található.');
	if ((target === 'pair-before' || target === 'pair-after') && !getPair(id)) error(404, 'A képpár nem található.');
	if (!['work', 'pair-before', 'pair-after', 'temp'].includes(target)) error(400, 'Ismeretlen cél.');

	let img;
	try {
		img = await saveImage(file as File);
	} catch (e) {
		if (e instanceof UploadError) error(400, e.message);
		console.error(e);
		error(500, 'A kép feldolgozása nem sikerült.');
	}

	if (target === 'work') {
		const mediaId = addMedia(id, { type: 'image', ...img });
		return json({ id: mediaId, ...img });
	}
	if (target === 'pair-before' || target === 'pair-after') {
		const side = target === 'pair-before' ? 'before' : 'after';
		const old = getPair(id)![side];
		replacePairImage(id, side, img);
		deleteUploads([old.src, old.thumb]);
	}
	return json(img);
};
