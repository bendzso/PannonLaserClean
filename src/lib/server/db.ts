import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { env } from '$env/dynamic/private';
import { youtubeVideo } from './video';
import type { Media, VideoMedia, Work, Pair } from '$lib/types';
export type { Media, Work, Pair };

export const DATA_DIR = path.resolve(env.DATA_DIR || './data');

let _db: Database.Database | null = null;

export function db(): Database.Database {
	if (_db) return _db;
	mkdirSync(DATA_DIR, { recursive: true });
	_db = new Database(path.join(DATA_DIR, 'plc.db'));
	_db.pragma('journal_mode = WAL');
	_db.pragma('foreign_keys = ON');
	init(_db);
	return _db;
}

function init(d: Database.Database) {
	d.exec(`
		CREATE TABLE IF NOT EXISTS settings (
			key   TEXT PRIMARY KEY,
			value TEXT NOT NULL
		);

		CREATE TABLE IF NOT EXISTS admins (
			id            INTEGER PRIMARY KEY AUTOINCREMENT,
			email         TEXT UNIQUE NOT NULL,
			password_hash TEXT NOT NULL,
			created_at    TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE TABLE IF NOT EXISTS sessions (
			token_hash TEXT PRIMARY KEY,
			admin_id   INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
			expires_at INTEGER NOT NULL
		);

		CREATE TABLE IF NOT EXISTS works (
			id          INTEGER PRIMARY KEY AUTOINCREMENT,
			title       TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			visible     INTEGER NOT NULL DEFAULT 1,
			sort_order  INTEGER NOT NULL DEFAULT 0,
			created_at  TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE TABLE IF NOT EXISTS work_media (
			id         INTEGER PRIMARY KEY AUTOINCREMENT,
			work_id    INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
			type       TEXT NOT NULL CHECK (type IN ('image', 'video')),
			src        TEXT,
			thumb      TEXT,
			width      INTEGER,
			height     INTEGER,
			provider   TEXT,
			url        TEXT,
			embed      TEXT,
			vertical   INTEGER NOT NULL DEFAULT 0,
			sort_order INTEGER NOT NULL DEFAULT 0
		);

		CREATE TABLE IF NOT EXISTS ba_pairs (
			id           INTEGER PRIMARY KEY AUTOINCREMENT,
			title        TEXT NOT NULL DEFAULT '',
			before_src   TEXT NOT NULL,
			before_thumb TEXT NOT NULL,
			after_src    TEXT NOT NULL,
			after_thumb  TEXT NOT NULL,
			visible      INTEGER NOT NULL DEFAULT 1,
			sort_order   INTEGER NOT NULL DEFAULT 0,
			created_at   TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE INDEX IF NOT EXISTS idx_media_work ON work_media(work_id, sort_order);
	`);

	// A meglévő galéria tartalmát egyszer betöltjük, hogy az adminban szerkeszthető legyen.
	const seeded = d.prepare(`SELECT value FROM settings WHERE key = 'gallery_seeded'`).get();
	if (!seeded) {
		const tx = d.transaction(() => {
			const imgs = ['image-01.jpg', 'image-02.webp', 'image-03.webp', 'image-04.webp', 'image-05.webp', 'image-06.png', 'image-07.jpeg', 'image-08.jpg'];
			const items: ({ video: string } | { img: string })[] = [
				{ video: 'SXeeRgEY2UE' },
				...imgs.slice(0, 4).map((img) => ({ img })),
				{ video: 'IkzPEzGcQx0' },
				...imgs.slice(4).map((img) => ({ img }))
			];
			let order = 0, vid = 0, pic = 0;
			const insWork = d.prepare(`INSERT INTO works (title, sort_order) VALUES (?, ?)`);
			for (const it of items) {
				const title = 'video' in it ? `Lézertisztítás videó ${++vid}` : `Lézertisztítás – ${++pic}`;
				const workId = Number(insWork.run(title, order++).lastInsertRowid);
				if ('video' in it) {
					insertMedia(d, workId, { type: 'video', ...youtubeVideo(it.video, false) });
				} else {
					const src = `/gallery/${it.img}`;
					insertMedia(d, workId, { type: 'image', src, thumb: src });
				}
			}
			d.prepare(`INSERT INTO settings (key, value) VALUES ('gallery_seeded', '1')`).run();
		});
		tx();
	}
}

// ------------------------------------------------------------------ típusok

type MediaRow = {
	id: number; work_id: number; type: 'image' | 'video'; src: string | null; thumb: string | null;
	width: number | null; height: number | null; provider: string | null; url: string | null;
	embed: string | null; vertical: number;
};

function rowToMedia(r: MediaRow): Media {
	if (r.type === 'image') {
		return { id: r.id, type: 'image', src: r.src!, thumb: r.thumb || r.src!, width: r.width, height: r.height };
	}
	return {
		id: r.id, type: 'video', provider: r.provider as VideoMedia['provider'], url: r.url!, embed: r.embed!,
		thumb: r.thumb, vertical: !!r.vertical
	};
}

// ------------------------------------------------------------------ munkák (galéria)

export function listWorks(onlyVisible: boolean): Work[] {
	const d = db();
	const works = d
		.prepare(`SELECT id, title, description, visible FROM works ${onlyVisible ? 'WHERE visible = 1' : ''} ORDER BY sort_order, id`)
		.all() as { id: number; title: string; description: string; visible: number }[];
	const media = d.prepare(`SELECT * FROM work_media ORDER BY sort_order, id`).all() as MediaRow[];
	const byWork = new Map<number, Media[]>();
	for (const m of media) {
		if (!byWork.has(m.work_id)) byWork.set(m.work_id, []);
		byWork.get(m.work_id)!.push(rowToMedia(m));
	}
	return works
		.map((w) => ({ ...w, visible: !!w.visible, media: byWork.get(w.id) ?? [] }))
		.filter((w) => !onlyVisible || w.media.length > 0);
}

export function getWork(id: number): Work | null {
	const w = db().prepare(`SELECT id, title, description, visible FROM works WHERE id = ?`).get(id) as
		| { id: number; title: string; description: string; visible: number }
		| undefined;
	if (!w) return null;
	const media = db().prepare(`SELECT * FROM work_media WHERE work_id = ? ORDER BY sort_order, id`).all(id) as MediaRow[];
	return { ...w, visible: !!w.visible, media: media.map(rowToMedia) };
}

export function createWork(title: string, description: string, visible: boolean): number {
	const d = db();
	// Új munka a lista elejére kerül
	d.prepare(`UPDATE works SET sort_order = sort_order + 1`).run();
	return Number(d.prepare(`INSERT INTO works (title, description, visible, sort_order) VALUES (?, ?, ?, 0)`).run(title, description, visible ? 1 : 0).lastInsertRowid);
}

export function updateWork(id: number, title: string, description: string, visible: boolean) {
	db().prepare(`UPDATE works SET title = ?, description = ?, visible = ? WHERE id = ?`).run(title, description, visible ? 1 : 0, id);
}

/** Törli a munkát, visszaadja a törlendő fájlokat. */
export function deleteWork(id: number): string[] {
	const files = (db().prepare(`SELECT src, thumb FROM work_media WHERE work_id = ?`).all(id) as { src: string | null; thumb: string | null }[])
		.flatMap((r) => [r.src, r.thumb])
		.filter((f): f is string => !!f);
	db().prepare(`DELETE FROM works WHERE id = ?`).run(id);
	return files;
}

type NewMedia =
	| { type: 'image'; src: string; thumb: string; width?: number; height?: number }
	| { type: 'video'; provider: string; url: string; embed: string; thumb: string | null; vertical: boolean };

function insertMedia(d: Database.Database, workId: number, m: NewMedia): number {
	const next = (d.prepare(`SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM work_media WHERE work_id = ?`).get(workId) as { n: number }).n;
	if (m.type === 'image') {
		return Number(
			d.prepare(`INSERT INTO work_media (work_id, type, src, thumb, width, height, sort_order) VALUES (?, 'image', ?, ?, ?, ?, ?)`)
				.run(workId, m.src, m.thumb, m.width ?? null, m.height ?? null, next).lastInsertRowid
		);
	}
	return Number(
		d.prepare(`INSERT INTO work_media (work_id, type, provider, url, embed, thumb, vertical, sort_order) VALUES (?, 'video', ?, ?, ?, ?, ?, ?)`)
			.run(workId, m.provider, m.url, m.embed, m.thumb, m.vertical ? 1 : 0, next).lastInsertRowid
	);
}

export function addMedia(workId: number, m: NewMedia): number {
	return insertMedia(db(), workId, m);
}

export function deleteMedia(workId: number, mediaId: number): string[] {
	const r = db().prepare(`SELECT src, thumb FROM work_media WHERE id = ? AND work_id = ?`).get(mediaId, workId) as
		| { src: string | null; thumb: string | null }
		| undefined;
	if (!r) return [];
	db().prepare(`DELETE FROM work_media WHERE id = ?`).run(mediaId);
	return [r.src, r.thumb].filter((f): f is string => !!f);
}

export function setMediaVertical(workId: number, mediaId: number, vertical: boolean) {
	db().prepare(`UPDATE work_media SET vertical = ? WHERE id = ? AND work_id = ? AND type = 'video'`).run(vertical ? 1 : 0, mediaId, workId);
}

// ------------------------------------------------------------------ sorrend

type Table = 'works' | 'work_media' | 'ba_pairs';

/** Egy elem mozgatása egy hellyel feljebb/lejjebb. `scope` a work_media-nál a munka azonosítója. */
export function move(table: Table, id: number, dir: -1 | 1, scope?: number) {
	const d = db();
	const where = table === 'work_media' ? `WHERE work_id = ${Number(scope)}` : '';
	const ids = (d.prepare(`SELECT id FROM ${table} ${where} ORDER BY sort_order, id`).all() as { id: number }[]).map((r) => r.id);
	const i = ids.indexOf(id);
	const j = i + dir;
	if (i < 0 || j < 0 || j >= ids.length) return;
	[ids[i], ids[j]] = [ids[j], ids[i]];
	const upd = d.prepare(`UPDATE ${table} SET sort_order = ? WHERE id = ?`);
	d.transaction(() => ids.forEach((x, k) => upd.run(k, x)))();
}

// ------------------------------------------------------------------ előtte / utána

type PairRow = {
	id: number; title: string; visible: number; before_src: string; before_thumb: string; after_src: string; after_thumb: string;
};

function rowToPair(r: PairRow): Pair {
	return {
		id: r.id, title: r.title, visible: !!r.visible,
		before: { src: r.before_src, thumb: r.before_thumb },
		after: { src: r.after_src, thumb: r.after_thumb }
	};
}

export function listPairs(onlyVisible: boolean): Pair[] {
	return (db().prepare(`SELECT * FROM ba_pairs ${onlyVisible ? 'WHERE visible = 1' : ''} ORDER BY sort_order, id`).all() as PairRow[]).map(rowToPair);
}

export function createPair(title: string, before: { src: string; thumb: string }, after: { src: string; thumb: string }) {
	const d = db();
	const next = (d.prepare(`SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM ba_pairs`).get() as { n: number }).n;
	return Number(
		d.prepare(`INSERT INTO ba_pairs (title, before_src, before_thumb, after_src, after_thumb, sort_order) VALUES (?, ?, ?, ?, ?, ?)`)
			.run(title, before.src, before.thumb, after.src, after.thumb, next).lastInsertRowid
	);
}

export function getPair(id: number): Pair | null {
	const r = db().prepare(`SELECT * FROM ba_pairs WHERE id = ?`).get(id) as PairRow | undefined;
	return r ? rowToPair(r) : null;
}

export function updatePair(id: number, title: string, visible: boolean) {
	db().prepare(`UPDATE ba_pairs SET title = ?, visible = ? WHERE id = ?`).run(title, visible ? 1 : 0, id);
}

export function replacePairImage(id: number, side: 'before' | 'after', img: { src: string; thumb: string }) {
	db().prepare(`UPDATE ba_pairs SET ${side}_src = ?, ${side}_thumb = ? WHERE id = ?`).run(img.src, img.thumb, id);
}

export function deletePair(id: number): string[] {
	const p = getPair(id);
	if (!p) return [];
	db().prepare(`DELETE FROM ba_pairs WHERE id = ?`).run(id);
	return [p.before.src, p.before.thumb, p.after.src, p.after.thumb];
}
