<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { uploadFile } from '$lib/admin/upload';

	let { data, form } = $props();
	const work = $derived(data.work);

	type Job = { name: string; pct: number; error?: string; done?: boolean };
	let jobs = $state<Job[]>([]);
	let uploading = $state(false);
	let dragOver = $state(false);
	let fileInput: HTMLInputElement;

	async function upload(files: FileList | File[]) {
		const list = [...files].filter((f) => f.type.startsWith('image/') || /\.(heic|heif|avif)$/i.test(f.name));
		if (!list.length) return;
		uploading = true;
		const start = jobs.length;
		jobs.push(...list.map((f) => ({ name: f.name, pct: 0 })));
		for (let i = 0; i < list.length; i++) {
			const j = jobs[start + i];
			try {
				await uploadFile(list[i], 'work', work.id, (p) => (j.pct = p));
				j.done = true;
				j.pct = 100;
			} catch (e) {
				j.error = (e as Error).message;
			}
		}
		uploading = false;
		await invalidateAll();
		// a sikereseket kis idő múlva eltüntetjük a listából
		setTimeout(() => (jobs = jobs.filter((j) => !j.done)), 1500);
	}

	const providerName = { youtube: 'YouTube', facebook: 'Facebook', tiktok: 'TikTok' } as const;
</script>

<a href="/admin" class="text-sm text-gray-400 hover:text-white">← Vissza a munkákhoz</a>

<div class="grid lg:grid-cols-[1fr_22rem] gap-6 mt-4">
	<div class="space-y-6 min-w-0">
		<!-- Médiák -->
		<section class="panel">
			<div class="flex items-center justify-between mb-4">
				<h2 class="font-semibold text-white">Képek és videók <span class="text-gray-500 font-normal">({work.media.length})</span></h2>
				<span class="text-xs text-gray-500">Az első kép a borítókép.</span>
			</div>

			{#if work.media.length === 0}
				<p class="text-sm text-gray-500 mb-4">Még nincs feltöltve semmi.</p>
			{:else}
				<ul class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 mb-4">
					{#each work.media as m, i (m.id)}
						<li class="rounded-xl overflow-hidden border border-white/10 bg-black/30 flex flex-col">
							<div class="relative aspect-[4/3] bg-white/5 grid place-items-center">
								{#if m.thumb}
									<img src={m.thumb} alt="" class="w-full h-full object-cover" loading="lazy" />
								{:else}
									<span class="text-xs text-gray-500">nincs előnézet</span>
								{/if}
								{#if m.type === 'video'}
									<span class="absolute top-1.5 left-1.5 text-[10px] font-bold uppercase tracking-wide bg-black/70 text-white px-1.5 py-0.5 rounded"
										>▶ {providerName[m.provider]}{m.vertical ? ' · álló' : ''}</span
									>
								{/if}
								{#if i === 0}
									<span class="absolute top-1.5 right-1.5 text-[10px] font-bold bg-orange-500 text-[#141529] px-1.5 py-0.5 rounded">BORÍTÓ</span>
								{/if}
							</div>
							<div class="flex items-center gap-1 p-1.5">
								<form method="POST" action="?/move" use:enhance>
									<input type="hidden" name="mid" value={m.id} /><input type="hidden" name="dir" value="-1" />
									<button class="icon-btn" disabled={i === 0} aria-label="Előrébb" title="Előrébb">←</button>
								</form>
								<form method="POST" action="?/move" use:enhance>
									<input type="hidden" name="mid" value={m.id} /><input type="hidden" name="dir" value="1" />
									<button class="icon-btn" disabled={i === work.media.length - 1} aria-label="Hátrébb" title="Hátrébb">→</button>
								</form>
								{#if m.type === 'video'}
									<form method="POST" action="?/vertical" use:enhance>
										<input type="hidden" name="mid" value={m.id} /><input type="hidden" name="vertical" value={m.vertical ? '0' : '1'} />
										<button class="icon-btn !w-auto px-2 text-[11px]" title="Álló / fekvő formátum">{m.vertical ? '9:16' : '16:9'}</button>
									</form>
									<a href={m.url} target="_blank" rel="noopener" class="icon-btn" title="Megnyitás" aria-label="Megnyitás">↗</a>
								{/if}
								<form
									method="POST"
									action="?/remove"
									class="ml-auto"
									use:enhance={({ cancel }) => {
										if (!confirm('Törlöd ezt az elemet?')) cancel();
									}}
								>
									<input type="hidden" name="mid" value={m.id} />
									<button class="icon-btn hover:!bg-red-500/30" aria-label="Törlés" title="Törlés">✕</button>
								</form>
							</div>
						</li>
					{/each}
				</ul>
			{/if}

			<!-- Képfeltöltés -->
			<button
				type="button"
				class="w-full rounded-xl border-2 border-dashed p-6 text-center transition-colors {dragOver
					? 'border-orange-400 bg-orange-400/10'
					: 'border-white/15 hover:border-white/30'}"
				onclick={() => fileInput.click()}
				ondragover={(e) => {
					e.preventDefault();
					dragOver = true;
				}}
				ondragleave={() => (dragOver = false)}
				ondrop={(e) => {
					e.preventDefault();
					dragOver = false;
					if (e.dataTransfer?.files) upload(e.dataTransfer.files);
				}}
				disabled={uploading}
			>
				<div class="text-white font-medium">{uploading ? 'Feltöltés folyamatban…' : 'Képek feltöltése'}</div>
				<div class="text-xs text-gray-400 mt-1">Húzd ide a fájlokat, vagy kattints. Több is kijelölhető. JPG, PNG, WebP, HEIC – max. 40 MB/kép.</div>
			</button>
			<input
				bind:this={fileInput}
				type="file"
				accept="image/*,.heic,.heif"
				multiple
				class="hidden"
				onchange={(e) => {
					const t = e.currentTarget;
					if (t.files) upload(t.files).then(() => (t.value = ''));
				}}
			/>
			{#if jobs.length}
				<ul class="mt-3 space-y-1.5">
					{#each jobs as j}
						<li class="text-xs">
							<div class="flex justify-between gap-2 {j.error ? 'text-red-400' : 'text-gray-300'}">
								<span class="truncate">{j.name}</span>
								<span class="shrink-0">{j.error ? 'hiba' : j.done ? 'kész ✓' : j.pct === 100 ? 'feldolgozás…' : j.pct + '%'}</span>
							</div>
							{#if j.error}
								<div class="text-red-400/80">{j.error}</div>
							{:else}
								<div class="h-1 rounded bg-white/10 mt-1 overflow-hidden"><div class="h-full bg-orange-400 transition-all" style="width:{j.pct}%"></div></div>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}

			<!-- Videó hozzáadása -->
			<form method="POST" action="?/video" use:enhance class="mt-5">
				<label class="label" for="url">Videó hozzáadása linkkel (YouTube, Facebook, TikTok)</label>
				<div class="flex gap-2">
					<input id="url" name="url" class="field" placeholder="https://www.youtube.com/watch?v=…" value={form?.url ?? ''} required />
					<button class="btn btn-ghost shrink-0">Hozzáadás</button>
				</div>
				{#if form?.videoError}<p class="text-sm text-red-400 mt-2">{form.videoError}</p>{/if}
				{#if form?.videoAdded}<p class="text-sm text-green-400 mt-2">Videó hozzáadva.</p>{/if}
				<p class="text-xs text-gray-500 mt-2">A Shorts, Reels és TikTok videók automatikusan álló (9:16) formátumúak; ez a kártyán átállítható.</p>
			</form>
		</section>
	</div>

	<!-- Adatok -->
	<aside>
		<form method="POST" action="?/save" use:enhance={() => async ({ update }) => update({ reset: false })} class="panel space-y-4 lg:sticky lg:top-24">
			<h2 class="font-semibold text-white">Munka adatai</h2>
			<div>
				<label class="label" for="title">Cím</label>
				<input id="title" name="title" class="field" value={work.title} required />
			</div>
			<div>
				<label class="label" for="description">Leírás (opcionális)</label>
				<textarea id="description" name="description" rows="5" class="field">{work.description}</textarea>
			</div>
			<label class="flex items-center gap-2 text-sm text-gray-300">
				<input type="checkbox" name="visible" checked={work.visible} class="accent-orange-500 w-4 h-4" />
				Megjelenik a weboldalon
			</label>
			{#if form?.error}<p class="text-sm text-red-400">{form.error}</p>{/if}
			{#if form?.saved}<p class="text-sm text-green-400">Mentve.</p>{/if}
			<button class="btn btn-primary w-full justify-center">Mentés</button>
		</form>
	</aside>
</div>
