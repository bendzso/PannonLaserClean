<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { uploadFile, type Uploaded } from '$lib/admin/upload';

	let { data, form } = $props();

	// Új pár: a képek azonnal feltöltődnek, a pár a „Hozzáadás” gombbal jön létre
	let newPair = $state<{ before: Uploaded | null; after: Uploaded | null }>({ before: null, after: null });
	let pct = $state<{ before: number | null; after: number | null }>({ before: null, after: null });
	let err = $state<string | null>(null);
	let replacing = $state<string | null>(null);

	async function pickNew(side: 'before' | 'after', file: File | undefined) {
		if (!file) return;
		err = null;
		pct[side] = 0;
		try {
			newPair[side] = await uploadFile(file, 'temp', null, (p) => (pct[side] = p));
		} catch (e) {
			err = (e as Error).message;
		}
		pct[side] = null;
	}

	async function replace(id: number, side: 'before' | 'after', file: File | undefined) {
		if (!file) return;
		err = null;
		replacing = `${id}-${side}`;
		try {
			await uploadFile(file, side === 'before' ? 'pair-before' : 'pair-after', id);
			await invalidateAll();
		} catch (e) {
			err = (e as Error).message;
		}
		replacing = null;
	}

	const sides = [
		{ key: 'before', label: 'Előtte', color: 'text-orange-300' },
		{ key: 'after', label: 'Utána', color: 'text-blue-300' }
	] as const;
</script>

<h1 class="text-2xl font-bold text-white">Előtte / Utána</h1>
<p class="text-sm text-gray-400 mb-6">Képpárok a csúszkás összehasonlításhoz. Lehetőleg azonos szögből, azonos méretarányban (4:3) fotózz.</p>

{#if err}<p class="text-sm text-red-400 mb-4">{err}</p>{/if}

<!-- Új pár -->
<form
	method="POST"
	action="?/create"
	class="panel mb-8"
	use:enhance={() =>
		async ({ result, update }) => {
			await update();
			if (result.type === 'success') newPair = { before: null, after: null };
		}}
>
	<h2 class="font-semibold text-white mb-4">Új képpár</h2>
	<div class="grid sm:grid-cols-2 gap-4 mb-4 max-w-2xl">
		{#each sides as s}
			{@const img = newPair[s.key]}
			<label class="block cursor-pointer">
				<span class="label {s.color}">{s.label}</span>
				<div class="aspect-[4/3] rounded-xl border-2 border-dashed border-white/15 hover:border-white/30 overflow-hidden grid place-items-center bg-white/[0.02]">
					{#if img}
						<img src={img.thumb} alt="" class="w-full h-full object-cover" />
					{:else if pct[s.key] != null}
						<span class="text-sm text-gray-300">{pct[s.key] === 100 ? 'feldolgozás…' : pct[s.key] + '%'}</span>
					{:else}
						<span class="text-sm text-gray-400">Kép kiválasztása</span>
					{/if}
				</div>
				<input type="file" accept="image/*,.heic,.heif" class="hidden" onchange={(e) => pickNew(s.key, e.currentTarget.files?.[0])} />
			</label>
			<input type="hidden" name="{s.key}_src" value={img?.src ?? ''} />
			<input type="hidden" name="{s.key}_thumb" value={img?.thumb ?? ''} />
		{/each}
	</div>
	<div class="flex flex-wrap gap-2 max-w-2xl">
		<input name="title" class="field flex-1 min-w-48" placeholder="Felirat, pl. Rozsdás kerítéselem" />
		<button class="btn btn-primary" disabled={!newPair.before || !newPair.after}>Hozzáadás</button>
	</div>
	{#if form?.error}<p class="text-sm text-red-400 mt-2">{form.error}</p>{/if}
</form>

<!-- Meglévő párok -->
{#if data.pairs.length === 0}
	<div class="panel text-center text-gray-400 py-10">Még nincs képpár – addig a weboldalon helykitöltők látszanak.</div>
{:else}
	<ul class="space-y-3">
		{#each data.pairs as p, i (p.id)}
			<li class="panel !p-3 flex flex-col md:flex-row gap-4 {p.visible ? '' : 'opacity-55'}">
				<div class="grid grid-cols-2 gap-2 md:w-80 shrink-0">
					{#each sides as s}
						<label class="relative block aspect-[4/3] rounded-lg overflow-hidden bg-white/5 cursor-pointer group" title="Kép cseréje">
							<img src={p[s.key].thumb} alt="" class="w-full h-full object-cover" />
							<span class="absolute bottom-1 left-1 text-[10px] font-bold bg-black/70 px-1.5 rounded {s.color}">{s.label.toUpperCase()}</span>
							<span class="absolute inset-0 grid place-items-center bg-black/60 text-xs text-white transition-opacity {replacing === `${p.id}-${s.key}` ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}">
								{replacing === `${p.id}-${s.key}` ? 'Feltöltés…' : 'Csere'}
							</span>
							<input type="file" accept="image/*,.heic,.heif" class="hidden" onchange={(e) => replace(p.id, s.key, e.currentTarget.files?.[0])} />
						</label>
					{/each}
				</div>
				<form method="POST" action="?/save" use:enhance={() => async ({ update }) => update({ reset: false })} class="flex-1 flex flex-col gap-2 min-w-0">
					<input type="hidden" name="id" value={p.id} />
					<input name="title" class="field" value={p.title} placeholder="Felirat" />
					<label class="flex items-center gap-2 text-sm text-gray-300">
						<input type="checkbox" name="visible" checked={p.visible} class="accent-orange-500 w-4 h-4" /> Megjelenik
					</label>
					<div><button class="btn btn-ghost !py-1.5 !text-xs">Mentés</button></div>
				</form>
				<div class="flex md:flex-col gap-1.5 items-start">
					<form method="POST" action="?/move" use:enhance>
						<input type="hidden" name="id" value={p.id} /><input type="hidden" name="dir" value="-1" />
						<button class="icon-btn" disabled={i === 0} aria-label="Feljebb" title="Feljebb">↑</button>
					</form>
					<form method="POST" action="?/move" use:enhance>
						<input type="hidden" name="id" value={p.id} /><input type="hidden" name="dir" value="1" />
						<button class="icon-btn" disabled={i === data.pairs.length - 1} aria-label="Lejjebb" title="Lejjebb">↓</button>
					</form>
					<form
						method="POST"
						action="?/delete"
						use:enhance={({ cancel }) => {
							if (!confirm('Törlöd ezt a képpárt?')) cancel();
						}}
					>
						<input type="hidden" name="id" value={p.id} />
						<button class="icon-btn hover:!bg-red-500/30" aria-label="Törlés" title="Törlés">✕</button>
					</form>
				</div>
			</li>
		{/each}
	</ul>
{/if}
