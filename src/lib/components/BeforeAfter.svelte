<script lang="ts">
	import { onMount } from 'svelte';
	import type { Pair } from '$lib/types';

	let { pairs = [] }: { pairs: Pair[] } = $props();

	let section: HTMLElement;

	// Ha még nincs feltöltött képpár, helykitöltők jelennek meg
	const placeholders = ['Rozsdás fém alkatrész', 'Festett acél felület', 'Mezőgazdasági gép'];
	const count = $derived(pairs.length || placeholders.length);

	let sliders = $state<number[]>([]);
	$effect(() => {
		if (sliders.length !== count) sliders = Array.from({ length: count }, () => 50);
	});

	let dragging = $state<number | null>(null);

	function setFromPointer(e: PointerEvent, i: number) {
		const el = e.currentTarget as HTMLElement;
		const rect = el.getBoundingClientRect();
		sliders[i] = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
	}

	function down(e: PointerEvent, i: number) {
		dragging = i;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		setFromPointer(e, i);
	}

	function moveP(e: PointerEvent, i: number) {
		if (dragging === i) setFromPointer(e, i);
	}

	function keys(e: KeyboardEvent, i: number) {
		if (e.key === 'ArrowLeft') sliders[i] = Math.max(0, sliders[i] - 5);
		else if (e.key === 'ArrowRight') sliders[i] = Math.min(100, sliders[i] + 5);
		else return;
		e.preventDefault();
	}

	const cols = $derived(count === 1 ? 'md:grid-cols-1 max-w-3xl mx-auto' : count === 2 || count === 4 ? 'md:grid-cols-2' : 'md:grid-cols-3');

	onMount(() => {
		const obs = new IntersectionObserver(
			(entries) => entries.forEach((e) => e.target.classList.toggle('visible', e.isIntersecting)),
			{ threshold: 0.1 }
		);
		section.querySelectorAll('.fade-in').forEach((el) => obs.observe(el));
		return () => obs.disconnect();
	});
</script>

<section id="elotte-utana" class="py-24 lg:py-32 bg-[#0c0c0c] relative" bind:this={section}>
	<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
		<div class="text-center mb-16 fade-in">
			<div class="orange-line mx-auto"></div>
			<h2 class="section-title text-white mb-4">Előtte / Utána</h2>
			<p class="text-gray-500">Húzza a csúszkát a különbség megtekintéséhez</p>
		</div>

		<div class="grid grid-cols-1 {cols} gap-6">
			{#each { length: count } as _, i}
				{@const pair = pairs[i]}
				<div class="fade-in" style="transition-delay: {Math.min(i, 6) * 0.12}s;">
					<div
						class="slider-wrap relative rounded-xl overflow-hidden border border-[#2a2a2a] aspect-[4/3] cursor-col-resize select-none touch-pan-y bg-[#1a1a1a]"
						onpointerdown={(e) => down(e, i)}
						onpointermove={(e) => moveP(e, i)}
						onpointerup={() => (dragging = null)}
						onpointercancel={() => (dragging = null)}
						role="slider"
						tabindex="0"
						aria-label="Előtte / utána összehasonlítás: {pair?.title ?? placeholders[i]}"
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={Math.round(sliders[i] ?? 50)}
						onkeydown={(e) => keys(e, i)}
					>
						<!-- UTÁNA (alsó réteg) -->
						{#if pair}
							<img src={pair.after.src} alt="Utána: {pair.title}" draggable="false" loading="lazy" class="absolute inset-0 w-full h-full object-cover pointer-events-none" />
						{:else}
							<div class="absolute inset-0 flex items-center justify-center">
								<svg class="w-12 h-12 text-blue-500/20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
							</div>
						{/if}
						<div class="absolute bottom-2 right-3 text-xs font-semibold text-blue-300 bg-black/55 backdrop-blur px-2 py-0.5 rounded">UTÁNA</div>

						<!-- ELŐTTE (vágott réteg) -->
						<div class="absolute inset-0 overflow-hidden" style="clip-path: inset(0 {100 - (sliders[i] ?? 50)}% 0 0);">
							{#if pair}
								<img src={pair.before.src} alt="Előtte: {pair.title}" draggable="false" loading="lazy" class="absolute inset-0 w-full h-full object-cover pointer-events-none" />
							{:else}
								<div class="absolute inset-0 bg-[#111] flex items-center justify-center">
									<svg class="w-12 h-12 text-orange-500/20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
								</div>
							{/if}
							<div class="absolute bottom-2 left-3 text-xs font-semibold text-orange-300 bg-black/55 backdrop-blur px-2 py-0.5 rounded">ELŐTTE</div>
						</div>

						<!-- Elválasztó vonal + fogantyú -->
						<div
							class="absolute top-0 bottom-0 z-10 flex items-center justify-center pointer-events-none"
							style="left: {sliders[i] ?? 50}%; transform: translateX(-50%);"
						>
							<div class="w-0.5 h-full bg-white/70"></div>
							<div class="absolute w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-xl">
								<svg class="w-5 h-5 text-gray-800" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l-3 3 3 3M16 9l3 3-3 3" /></svg>
							</div>
						</div>
					</div>
					<p class="text-gray-400 text-sm text-center mt-3">{pair?.title ?? placeholders[i]}</p>
				</div>
			{/each}
		</div>
	</div>
</section>
