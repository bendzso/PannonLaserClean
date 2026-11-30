import sharp, { type Sharp } from 'sharp';
import { mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { env } from '$env/dynamic/private';

/** A feltöltések a build mappán KÍVÜL élnek, így egy új telepítés nem törli őket. */
export const UPLOAD_DIR = path.resolve(env.UPLOAD_DIR || './uploads');

const MAX_BYTES = 40 * 1024 * 1024;
const FULL_SIZE = 2400;
const THUMB_SIZE = 720;

export class UploadError extends Error {}

function target(ext: string, suffix = '', base?: string) {
	const now = new Date();
	const sub = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
	const dir = path.join(UPLOAD_DIR, sub);
	mkdirSync(dir, { recursive: true });
	const name = (base ?? randomBytes(8).toString('hex')) + suffix + '.' + ext;
	return { abs: path.join(dir, name), url: `/uploads/${sub}/${name}`, base: base ?? name.split(/[_.]/)[0] };
}

export type SavedImage = { src: string; thumb: string; width: number; height: number };

/**
 * Kép mentése: EXIF szerinti forgatás, metaadatok (pl. GPS) eltávolítása,
 * nagy (max 2400 px) és bélyegkép (720 px) WebP változat.
 */
export async function saveImage(file: File): Promise<SavedImage> {
	if (!(file instanceof File) || file.size === 0) throw new UploadError('Nincs kiválasztva fájl.');
	if (file.size > MAX_BYTES) throw new UploadError(`A fájl túl nagy (${Math.round(file.size / 1048576)} MB, max 40 MB).`);

	const input = Buffer.from(await file.arrayBuffer());
	let img: Sharp;
	try {
		img = sharp(input, { failOn: 'error' }).rotate();
		const meta = await img.metadata();
		if (!meta.width || !meta.height) throw new Error();
	} catch {
		throw new UploadError(`„${file.name}” nem olvasható képfájl (JPG, PNG, WebP vagy HEIC/AVIF ajánlott).`);
	}

	const full = target('webp');
	const thumb = target('webp', '_t', full.base);

	const fullInfo = await img
		.clone()
		.resize({ width: FULL_SIZE, height: FULL_SIZE, fit: 'inside', withoutEnlargement: true })
		.webp({ quality: 84 })
		.toFile(full.abs);
	await img
		.clone()
		.resize({ width: THUMB_SIZE, height: THUMB_SIZE, fit: 'inside', withoutEnlargement: true })
		.webp({ quality: 78 })
		.toFile(thumb.abs);

	return { src: full.url, thumb: thumb.url, width: fullInfo.width, height: fullInfo.height };
}

/** Távoli kép letöltése (pl. TikTok bélyegkép) és mentése. */
export async function saveRemoteImage(url: string): Promise<string | null> {
	const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
	if (!res.ok) return null;
	const buf = Buffer.from(await res.arrayBuffer());
	if (buf.length < 500 || buf.length > MAX_BYTES) return null;
	const t = target('webp', '_t');
	await sharp(buf).rotate().resize({ width: THUMB_SIZE, height: THUMB_SIZE * 2, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(t.abs);
	return t.url;
}

const OWN = /^\/uploads\/\d{4}\/\d{2}\/[a-f0-9]{16}(?:_t)?\.webp$/;

/** Saját feltöltésre mutató URL-e (és létezik-e a fájl). */
export function isOwnUpload(u: unknown): u is string {
	return typeof u === 'string' && OWN.test(u) && existsSync(path.join(UPLOAD_DIR, u.slice('/uploads/'.length)));
}

/** Csak a saját /uploads/ alatti fájlokat törli (a régi /gallery/ képeket nem). */
export function deleteUploads(urls: (string | null | undefined)[]) {
	for (const u of urls) {
		if (!u || !OWN.test(u)) continue;
		const abs = path.join(UPLOAD_DIR, u.slice('/uploads/'.length));
		try {
			if (existsSync(abs)) unlinkSync(abs);
		} catch {
			/* nem baj, ha nem sikerül */
		}
	}
}
