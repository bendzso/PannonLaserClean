import { fail, redirect } from '@sveltejs/kit';
import { changePassword, createSession, destroySession } from '$lib/server/auth';
import type { Actions } from './$types';

export const actions: Actions = {
	password: async ({ request, locals, cookies }) => {
		const f = await request.formData();
		const current = String(f.get('current') ?? '');
		const next = String(f.get('next') ?? '');
		const again = String(f.get('again') ?? '');
		if (next !== again) return fail(400, { error: 'A két új jelszó nem egyezik.' });
		const err = changePassword(locals.admin!.id, current, next);
		if (err) return fail(400, { error: err });
		// a jelszócsere minden munkamenetet töröl – ezt az egyet újranyitjuk
		createSession(locals.admin!.id, cookies);
		return { ok: true };
	},
	logout: async ({ cookies }) => {
		destroySession(cookies);
		redirect(303, '/admin/belepes');
	}
};
