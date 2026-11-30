import { fail, redirect } from '@sveltejs/kit';
import { adminEmail, isSetUp, setupAdmin, checkLogin, createSession, isLocked, registerFail, clearFails } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.admin) redirect(303, '/admin');
	return { configured: !!adminEmail(), setUp: isSetUp() };
};

const TOO_MANY = 'Túl sok sikertelen próbálkozás. Próbáld újra 15 perc múlva.';

export const actions: Actions = {
	login: async ({ request, cookies, getClientAddress }) => {
		const ip = getClientAddress();
		if (isLocked(ip)) return fail(429, { error: TOO_MANY });
		const f = await request.formData();
		const email = String(f.get('email') ?? '').trim();
		const password = String(f.get('password') ?? '');
		const admin = checkLogin(email, password);
		if (!admin) {
			registerFail(ip);
			return fail(401, { error: 'Hibás e-mail cím vagy jelszó.', email });
		}
		clearFails(ip);
		createSession(admin.id, cookies);
		redirect(303, '/admin');
	},

	/** Első belépés: jelszó generálása az engedélyezett címhez. */
	setup: async ({ request, cookies, getClientAddress }) => {
		const ip = getClientAddress();
		if (isLocked(ip)) return fail(429, { error: TOO_MANY });
		const f = await request.formData();
		const email = String(f.get('email') ?? '').trim();
		const res = setupAdmin(email);
		if (!res) {
			registerFail(ip);
			if (isSetUp()) return fail(409, { error: 'A jelszó már létre lett hozva. Jelentkezz be vele.' });
			return fail(403, { error: 'Ezzel az e-mail címmel nem lehet belépni.', email });
		}
		clearFails(ip);
		createSession(res.id, cookies);
		return { generated: res.password, email };
	}
};
