import { saveRemoteImage } from './upload';

export type ParsedVideo = {
	provider: 'youtube' | 'facebook' | 'tiktok';
	url: string;
	embed: string;
	thumb: string | null;
	vertical: boolean;
};

export class VideoError extends Error {}

export function youtubeVideo(id: string, shorts: boolean): ParsedVideo {
	return {
		provider: 'youtube',
		url: shorts ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
		embed: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
		thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
		vertical: shorts
	};
}

/** Átirányítások követése (rövid linkek feloldása). */
async function resolveRedirects(url: string): Promise<string> {
	try {
		const res = await fetch(url, {
			redirect: 'follow',
			headers: { 'user-agent': 'Mozilla/5.0 (compatible; PLC-site/1.0)' },
			signal: AbortSignal.timeout(8000)
		});
		res.body?.cancel();
		return res.url || url;
	} catch {
		return url;
	}
}

/** TikTok bélyegkép oEmbed-ből, helyi fájlba mentve (a TikTok kép-linkjei lejárnak). */
async function tiktokThumb(videoUrl: string): Promise<string | null> {
	try {
		const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(videoUrl)}`, {
			signal: AbortSignal.timeout(8000)
		});
		if (!res.ok) return null;
		const data = (await res.json()) as { thumbnail_url?: string };
		if (!data.thumbnail_url?.startsWith('https://')) return null;
		return await saveRemoteImage(data.thumbnail_url);
	} catch {
		return null;
	}
}

const TIKTOK_ID = /\/(?:video|v|embed\/v2|embed|photo)\/(\d{8,})/;

/** YouTube / Facebook / TikTok link feldolgozása beágyazható formára. */
export async function parseVideo(input: string): Promise<ParsedVideo> {
	let url = input.trim();
	if (!url) throw new VideoError('Adj meg egy videó linket.');
	if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

	let host: string;
	try {
		host = new URL(url).hostname.toLowerCase().replace(/^(www|m|mobile|web)\./, '');
	} catch {
		throw new VideoError('Érvénytelen link.');
	}

	// YouTube
	const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
	if (yt) return youtubeVideo(yt[1], url.includes('/shorts/'));

	// TikTok
	if (host.endsWith('tiktok.com')) {
		let m = url.match(TIKTOK_ID);
		if (!m) {
			url = await resolveRedirects(url); // vm.tiktok.com / vt.tiktok.com / tiktok.com/t/…
			m = url.match(TIKTOK_ID);
		}
		if (!m) throw new VideoError('A TikTok linkből nem sikerült kiolvasni a videó azonosítóját. Másold be a videó teljes linkjét (…/video/123…).');
		const clean = url.split('?')[0];
		return {
			provider: 'tiktok',
			url: clean,
			embed: `https://www.tiktok.com/embed/v2/${m[1]}`,
			thumb: await tiktokThumb(clean),
			vertical: true
		};
	}

	// Facebook
	if (host.endsWith('facebook.com') || host === 'fb.watch' || host === 'fb.com') {
		if (host === 'fb.watch' || url.includes('/share/')) {
			const r = await resolveRedirects(url);
			if (r.includes('facebook.com') && !r.includes('/login')) url = r;
		}
		const u = new URL(url);
		for (const p of ['mibextid', 'rdid', 'share_url', 's', 'fs', '__tn__']) u.searchParams.delete(p);
		const clean = u.toString();
		return {
			provider: 'facebook',
			url: clean,
			embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(clean)}&show_text=false`,
			thumb: null,
			vertical: /\/reels?\//.test(clean)
		};
	}

	throw new VideoError('Csak YouTube, Facebook vagy TikTok videó linket lehet megadni.');
}
