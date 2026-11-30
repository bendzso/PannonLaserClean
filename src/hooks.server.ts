import { redirect, error, type Handle } from '@sveltejs/kit';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { SESSION_COOKIE, sessionAdmin } from '$lib/server/auth';
import { UPLOAD_DIR } from '$lib/server/upload';

const MIME: Record<string, string> = {
	webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png'
};

export const handle: Handle = async ({ event, resolve }) => {
	const { pathname } = event.url;

	// Feltöltött képek kiszolgálása (a build mappán kívülről)
	if (pathname.startsWith('/uploads/')) {
		const abs = path.normalize(path.join(UPLOAD_DIR, decodeURIComponent(pathname.slice('/uploads/'.length))));
		if (!abs.startsWith(UPLOAD_DIR + path.sep)) error(404);
		try {
			const s = await stat(abs);
			if (!s.isFile()) error(404);
			const ext = abs.split('.').pop()?.toLowerCase() ?? '';
			return new Response(new Uint8Array(await readFile(abs)), {
				headers: {
					'content-type': MIME[ext] ?? 'application/octet-stream',
					'content-length': String(s.size),
					// a fájlnevek egyediek, így nyugodtan cache-elhetők
					'cache-control': 'public, max-age=31536000, immutable'
				}
			});
		} catch {
			error(404);
		}
	}

	event.locals.admin = sessionAdmin(event.cookies.get(SESSION_COOKIE));

	if (pathname.startsWith('/admin') && pathname !== '/admin/belepes' && !event.locals.admin) {
		if (pathname.startsWith('/admin/api')) error(401, 'Bejelentkezés szükséges.');
		redirect(303, '/admin/belepes');
	}

	const response = await resolve(event);
	if (pathname.startsWith('/admin')) {
		response.headers.set('x-robots-tag', 'noindex, nofollow');
		response.headers.set('cache-control', 'no-store');
	}
	return response;
};
