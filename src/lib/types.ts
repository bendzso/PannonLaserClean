// Közös típusok a szerver és a kliens között

export type ImageMedia = { id: number; type: 'image'; src: string; thumb: string; width: number | null; height: number | null };
export type VideoMedia = {
	id: number;
	type: 'video';
	provider: 'youtube' | 'facebook' | 'tiktok';
	url: string;
	embed: string;
	thumb: string | null;
	vertical: boolean;
};
export type Media = ImageMedia | VideoMedia;
export type Work = { id: number; title: string; description: string; visible: boolean; media: Media[] };
export type Pair = {
	id: number;
	title: string;
	visible: boolean;
	before: { src: string; thumb: string };
	after: { src: string; thumb: string };
};
