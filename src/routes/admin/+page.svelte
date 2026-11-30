<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();

	const cover = (w: (typeof data.works)[number]) => w.media.find((m) => m.thumb)?.thumb ?? null;
	const counts = (w: (typeof data.works)[number]) => {
		const i = w.media.filter((m) => m.type === 'image').length;
		const v = w.media.length - i;
		return [i && `${i} kép`, v && `${v} videó`].filter(Boolean).join(', ') || 'üres';
	};
</script>

<div class="flex flex-wrap items-end justify-between gap-4 mb-6">
	<div>
		<h1 class="text-2xl font-bold text-white">Galéria – munkák</h1>
		<p class="text-sm text-gray-400">Egy munka = kép- és videósorozat. A legfelső jelenik meg először (nagy kártyán).</p>
	</div>
	<form method="POST" action="?/create" use:enhance class="flex gap-2">
		<input name="title" placeholder="Új munka címe" class="field w-64" required />
		<button class="btn btn-primary whitespace-nowrap">+ Új munka</button>
	</form>
</div>
{#if form?.error}<p class="text-sm text-red-400 mb-4">{form.error}</p>{/if}

{#if data.works.length === 0}
	<div class="panel text-center text-gray-400 py-12">Még nincs munka. Hozd létre az elsőt fent.</div>
{:else}
	<ul class="space-y-2">
		{#each data.works as w, i (w.id)}
			<li class="panel !p-3 flex items-center gap-4 {w.visible ? '' : 'opacity-55'}">
				<a href="/admin/munka/{w.id}" class="shrink-0 w-24 h-16 rounded-lg overflow-hidden bg-white/5 grid place-items-center">
					{#if cover(w)}
						<img src={cover(w)} alt="" class="w-full h-full object-cover" />
					{:else}
						<span class="text-xs text-gray-500">nincs kép</span>
					{/if}
				</a>
				<a href="/admin/munka/{w.id}" class="flex-1 min-w-0">
					<div class="font-semibold text-white truncate">{w.title || '(cím nélkül)'}</div>
					<div class="text-xs text-gray-400">{counts(w)}{w.visible ? '' : ' · rejtett'}</div>
				</a>
				<div class="flex items-center gap-1.5">
					<form method="POST" action="?/move" use:enhance>
						<input type="hidden" name="id" value={w.id} /><input type="hidden" name="dir" value="-1" />
						<button class="icon-btn" disabled={i === 0} title="Feljebb" aria-label="Feljebb">↑</button>
					</form>
					<form method="POST" action="?/move" use:enhance>
						<input type="hidden" name="id" value={w.id} /><input type="hidden" name="dir" value="1" />
						<button class="icon-btn" disabled={i === data.works.length - 1} title="Lejjebb" aria-label="Lejjebb">↓</button>
					</form>
					<form method="POST" action="?/toggle" use:enhance>
						<input type="hidden" name="id" value={w.id} />
						<button class="btn btn-ghost !px-3 !py-1.5 !text-xs">{w.visible ? 'Elrejt' : 'Megjelenít'}</button>
					</form>
					<a href="/admin/munka/{w.id}" class="btn btn-ghost !px-3 !py-1.5 !text-xs">Szerkeszt</a>
					<form
						method="POST"
						action="?/delete"
						use:enhance={({ cancel }) => {
							if (!confirm(`Biztosan törlöd: „${w.title}”? A képei is törlődnek.`)) cancel();
						}}
					>
						<input type="hidden" name="id" value={w.id} />
						<button class="btn btn-danger !px-3 !py-1.5 !text-xs">Törlés</button>
					</form>
				</div>
			</li>
		{/each}
	</ul>
{/if}
