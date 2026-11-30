export type Uploaded = { id?: number; src: string; thumb: string; width: number; height: number };

/** Egy fájl feltöltése az /admin/api/media végpontra, folyamatjelzéssel (XHR). */
export function uploadFile(
	file: File,
	target: 'work' | 'pair-before' | 'pair-after' | 'temp',
	id: number | null,
	onProgress?: (pct: number) => void
): Promise<Uploaded> {
	return new Promise((resolve, reject) => {
		const fd = new FormData();
		fd.append('file', file);
		fd.append('target', target);
		if (id != null) fd.append('id', String(id));
		const xhr = new XMLHttpRequest();
		xhr.open('POST', '/admin/api/media');
		xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
		xhr.onload = () => {
			let body: any = null;
			try {
				body = JSON.parse(xhr.responseText);
			} catch {
				/* nem JSON */
			}
			if (xhr.status >= 200 && xhr.status < 300) resolve(body);
			else if (xhr.status === 413) reject(new Error(`„${file.name}” túl nagy a szervernek.`));
			else reject(new Error(body?.message ?? `Hiba a feltöltéskor (${xhr.status}).`));
		};
		xhr.onerror = () => reject(new Error('Hálózati hiba a feltöltés közben.'));
		xhr.send(fd);
	});
}
