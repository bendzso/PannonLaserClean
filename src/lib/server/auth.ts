import { scryptSync, randomBytes, timingSafeEqual, createHash, randomInt } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { dev } from '$app/environment';
import { db } from './db';

export const SESSION_COOKIE = 'plc_session';
const SESSION_DAYS = 7;

/** Az egyetlen admin e-mail cím, a .env ADMIN_EMAIL változójából. */
export function adminEmail(): string {
	return (env.ADMIN_EMAIL ?? '').trim().toLowerCase();
}

// ------------------------------------------------------------------ jelszó

export function hashPassword(password: string): string {
	const salt = randomBytes(16).toString('hex');
	const hash = scryptSync(password, salt, 64).toString('hex');
	return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
	const [salt, hash] = stored.split(':');
	if (!salt || !hash) return false;
	const a = Buffer.from(hash, 'hex');
	const b = scryptSync(password, salt, 64);
	return a.length === b.length && timingSafeEqual(a, b);
}

/** Jól olvasható, erős jelszó (nincs benne 0/O, 1/l/I). Pl. „kT7m-Qx4w-Rz9p-Hb3n” */
export function generatePassword(): string {
	const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	const groups: string[] = [];
	for (let g = 0; g < 4; g++) {
		let s = '';
		for (let i = 0; i < 4; i++) s += chars[randomInt(chars.length)];
		groups.push(s);
	}
	return groups.join('-');
}

// ------------------------------------------------------------------ admin fiók

type AdminRow = { id: number; email: string; password_hash: string };

export function findAdmin(email: string): AdminRow | undefined {
	return db().prepare(`SELECT id, email, password_hash FROM admins WHERE email = ?`).get(email.toLowerCase()) as AdminRow | undefined;
}

/** Van-e már jelszó az engedélyezett admin címhez? */
export function isSetUp(): boolean {
	const email = adminEmail();
	return !!email && !!findAdmin(email);
}

/** Első belépés: jelszó generálása. Csak egyszer működik. */
export function setupAdmin(email: string): { id: number; password: string } | null {
	const allowed = adminEmail();
	if (!allowed || email.toLowerCase() !== allowed || findAdmin(allowed)) return null;
	const password = generatePassword();
	const id = Number(db().prepare(`INSERT INTO admins (email, password_hash) VALUES (?, ?)`).run(allowed, hashPassword(password)).lastInsertRowid);
	return { id, password };
}

export function checkLogin(email: string, password: string): AdminRow | null {
	const allowed = adminEmail();
	if (!allowed || email.toLowerCase() !== allowed) return null;
	const a = findAdmin(allowed);
	if (!a) return null;
	return verifyPassword(password, a.password_hash) ? a : null;
}

export function changePassword(adminId: number, current: string, next: string): string | null {
	const a = db().prepare(`SELECT id, email, password_hash FROM admins WHERE id = ?`).get(adminId) as AdminRow | undefined;
	if (!a || !verifyPassword(current, a.password_hash)) return 'A jelenlegi jelszó nem megfelelő.';
	if (next.length < 10) return 'Az új jelszó legalább 10 karakter legyen.';
	db().prepare(`UPDATE admins SET password_hash = ? WHERE id = ?`).run(hashPassword(next), adminId);
	// Minden más munkamenet kiléptetése
	db().prepare(`DELETE FROM sessions WHERE admin_id = ?`).run(adminId);
	return null;
}

// ------------------------------------------------------------------ munkamenet

const sha = (t: string) => createHash('sha256').update(t).digest('hex');

export function createSession(adminId: number, cookies: Cookies) {
	const token = randomBytes(32).toString('base64url');
	const expires = Date.now() + SESSION_DAYS * 86400_000;
	db().prepare(`DELETE FROM sessions WHERE expires_at < ?`).run(Date.now());
	db().prepare(`INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)`).run(sha(token), adminId, expires);
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: !dev,
		maxAge: SESSION_DAYS * 86400
	});
}

export function sessionAdmin(token: string | undefined): { id: number; email: string } | null {
	if (!token) return null;
	const r = db()
		.prepare(`SELECT a.id, a.email FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ? AND s.expires_at > ?`)
		.get(sha(token), Date.now()) as { id: number; email: string } | undefined;
	return r ?? null;
}

export function destroySession(cookies: Cookies) {
	const token = cookies.get(SESSION_COOKIE);
	if (token) db().prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(sha(token));
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

// ------------------------------------------------------------------ brute-force védelem

const attempts = new Map<string, { count: number; until: number }>();
const MAX_FAILS = 8;
const LOCK_MS = 15 * 60_000;

export function isLocked(ip: string): boolean {
	const a = attempts.get(ip);
	return !!a && a.count >= MAX_FAILS && a.until > Date.now();
}

export function registerFail(ip: string) {
	const a = attempts.get(ip);
	if (!a || a.until < Date.now()) attempts.set(ip, { count: 1, until: Date.now() + LOCK_MS });
	else a.count++;
}

export function clearFails(ip: string) {
	attempts.delete(ip);
}
