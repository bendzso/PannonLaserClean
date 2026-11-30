<script lang="ts">
	import { onMount } from 'svelte';
	import type { Work, Media } from '$lib/types';

	let { works = [] }: { works: Work[] } = $props();

	let section: HTMLElement;

	const providerName = { youtube: 'YouTube', facebook: 'Facebook', tiktok: 'TikTok' } as const;

	function cover(w: Work): Media {
		return w.media.find((m) => m.type === 'image') ?? w.media[0];
	}

	function counts(w: Work) {
		const img = w.media.filter((m) => m.type === 'image').length;
		return { img, vid: w.media.length - img };
	}

	function span(w: Work, i: number) {
		if (i === 0) return 'col-span-2 row-span-2';
		const c = cover(w);
		if (c.type === 'video' && !c.vertical) return 'col-span-2';
		return '';
	}

	function autoplay(embed: string) {
		return embed + (embed.includes('?') ? '&' : '?') + 'autoplay=1';
	}

	// --------------------------------------------------------------- lightbox
	let lb = $state<{ open: boolean; w: number; m: number }>({ open: false, w: 0, m: 0 });
	const work = $derived(works[lb.w]);
	const current = $derived(work?.media[lb.m]);

	function open(w: number, m = 0) {
		lb = { open: true, w, m };
		document.body.style.overflow = 'hidden';
	}

	function close() {
		lb.open = false;
		document.body.style.overflow = '';
	}

	/** Előre/hátra a munka képsorozatán belül; a végén átlép a következő munkára. */
	function step(dir: 1 | -1) {
		const len = works[lb.w].media.length;
		const m = lb.m + dir;
		if (m >= 0 && m < len) {
			lb.m = m;
			return;
		}
		const w = (lb.w + dir + works.length) % works.length;
		lb = { open: true, w, m: dir === 1 ? 0 : works[w].media.length - 1 };
	}

	function jumpWork(dir: 1 | -1) {
		lb = { open: true, w: (lb.w + dir + works.length) % works.length, m: 0 };
	}

	function onKey(e: KeyboardEvent) {
		if (!lb.open) return;
		if (e.key === 'Escape') close();
		if (e.key === 'ArrowLeft') step(-1);
		if (e.key === 'ArrowRight') step(1);
	}

	// Érintéses lapozás
	let touchX = 0;
	function onTouchStart(e: TouchEvent) {
		touchX = e.touches[0].clientX;
	}
	function onTouchEnd(e: TouchEvent) {
		const dx = e.changedTouches[0].clientX - touchX;
		if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
	}

	onMount(() => {
		const obs = new IntersectionObserver(
			(entries) => entries.forEach((e) => e.target.classList.toggle('visible', e.isIntersecting)),
			{ threshold: 0.05 }
		);
		section.querySelectorAll('.fade-in').forEach((el) => obs.observe(el));
		return () => obs.disconnect();
	});
</script>

<svelte:window onkeydown={onKey} />

{#snippet providerIcon(p: 'youtube' | 'facebook' | 'tiktok', cls: string)}
	{#if p === 'youtube'}
		<svg class={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>
	{:else if p === 'facebook'}
		<svg class={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>
	{:else}
		<svg class={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.7a2.9 2.9 0 1 1-2-2.7V9.5a6.3 6.3 0 1 0 5.4 6.2V8.8a8.2 8.2 0 0 0 4.8 1.5V6.9l-1-.2z"/></svg>
	{/if}
{/snippet}

<section id="galeria" class="py-24 lg:py-32 relative" bind:this={section}>
	<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
		<div class="text-center mb-16 fade-in">
			<div class="orange-line mx-auto"></div>
			<h2 class="section-title text-white mb-4">Galéria</h2>
			<p class="text-gray-500">Munkáink – fotók és videók a lézertisztítás eredményeiről</p>
		</div>

		{#if works.length === 0}
			<p class="text-center text-gray-600">Hamarosan feltöltjük legújabb munkáinkat.</p>
		{:else}
			<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 auto-rows-[180px] lg:auto-rows-[200px] grid-flow-dense">
				{#each works as w, i (w.id)}
					{@const c = cover(w)}
					{@const n = counts(w)}
					<button
						class="fade-in relative overflow-hidden rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] group cursor-pointer text-left {span(w, i)}"
						style="transition-delay: {Math.min(i, 10) * 0.05}s;"
						onclick={() => open(i)}
						aria-label="Megnyitás: {w.title}"
					>
						{#if c.type === 'image'}
							<img
								src={c.thumb}
								alt={w.title}
								loading="lazy"
								decoding="async"
								class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
							/>
							<div class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300"></div>
						{:else}
							{#if c.thumb}
								<img src={c.thumb} alt={w.title} loading="lazy" decoding="async" class="absolute inset-0 w-full h-full object-cover" />
							{:else}
								<div class="absolute inset-0 bg-gradient-to-br from-[#1b1840] via-[#141529] to-[#2a1608] flex items-start justify-start p-4">
									{@render providerIcon(c.provider, 'w-6 h-6 text-white/40')}
								</div>
							{/if}
							<div class="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-all"></div>
							<div class="absolute inset-0 flex items-center justify-center">
								<div class="w-14 h-14 rounded-full bg-orange-500/90 border-2 border-white/30 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xl">
									<svg class="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
								</div>
							</div>
						{/if}

						{#if w.media.length > 1}
							<div class="absolute top-2 right-2 flex items-center gap-2 rounded-full bg-black/65 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-white">
								{#if n.img}
									<span class="flex items-center gap-1">
										<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.6-4.6a2 2 0 012.8 0L16 16m-2-2l1.6-1.6a2 2 0 012.8 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
										{n.img}
									</span>
								{/if}
								{#if n.vid}
									<span class="flex items-center gap-1">
										<svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
										{n.vid}
									</span>
								{/if}
							</div>
						{/if}

						<div class="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
							<p class="text-white text-xs font-medium">{w.title}</p>
						</div>
					</button>
				{/each}
			</div>
		{/if}
	</div>
</section>

{#if lb.open && work && current}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4"
		onclick={(e) => e.target === e.currentTarget && close()}
		ontouchstart={onTouchStart}
		ontouchend={onTouchEnd}
		role="dialog"
		aria-modal="true"
		aria-label={work.title}
		tabindex="-1"
	>
		<button
			class="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
			onclick={close}
			aria-label="Bezárás"
		>
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
		</button>

		<button
			class="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
			onclick={() => step(-1)}
			aria-label="Előző"
		>
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
		</button>

		<div class="w-full max-w-5xl mx-auto px-10 sm:px-14 flex flex-col items-center">
			{#key current.id}
				{#if current.type === 'video'}
					<div
						class="relative rounded-xl overflow-hidden bg-black {current.vertical ? 'aspect-[9/16] h-[72vh] max-w-full' : 'aspect-video w-full max-h-[72vh]'}"
					>
						<iframe
							src={autoplay(current.embed)}
							class="absolute inset-0 w-full h-full"
							frameborder="0"
							allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
							allowfullscreen
							title={work.title}
						></iframe>
					</div>
				{:else}
					<img src={current.src} alt={work.title} class="rounded-xl max-h-[72vh] w-auto max-w-full object-contain" />
				{/if}
			{/key}

			<div class="mt-4 text-center max-w-2xl">
				<p class="text-white font-semibold">{work.title}</p>
				{#if work.description}
					<p class="text-gray-400 text-sm mt-1 whitespace-pre-line">{work.description}</p>
				{/if}
				<p class="text-gray-600 text-xs mt-2">
					{#if work.media.length > 1}{lb.m + 1} / {work.media.length} · {/if}
					<button class="hover:text-orange-400" onclick={() => jumpWork(-1)}>‹ előző munka</button>
					·
					<button class="hover:text-orange-400" onclick={() => jumpWork(1)}>következő munka ›</button>
				</p>
			</div>

			{#if work.media.length > 1}
				<div class="mt-3 flex gap-2 overflow-x-auto max-w-full pb-1">
					{#each work.media as m, j (m.id)}
						<button
							class="relative shrink-0 w-14 h-14 rounded-md overflow-hidden border-2 transition-colors {j === lb.m ? 'border-orange-500' : 'border-transparent opacity-60 hover:opacity-100'}"
							onclick={() => (lb.m = j)}
							aria-label="{j + 1}. elem"
						>
							{#if m.thumb}
								<img src={m.thumb} alt="" class="w-full h-full object-cover" />
							{:else if m.type === 'video'}
								<div class="w-full h-full bg-[#1b1840] flex items-center justify-center text-white/70">
									{@render providerIcon(m.provider, 'w-5 h-5')}
								</div>
							{/if}
							{#if m.type === 'video'}
								<span class="absolute inset-0 flex items-center justify-center bg-black/30">
									<svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
								</span>
							{/if}
						</button>
					{/each}
				</div>
			{/if}

			{#if current.type === 'video'}
				<a href={current.url} target="_blank" rel="noopener" class="mt-2 text-xs text-gray-500 hover:text-orange-400 inline-flex items-center gap-1.5">
					{@render providerIcon(current.provider, 'w-3.5 h-3.5')}
					Megnyitás: {providerName[current.provider]}
				</a>
			{/if}
		</div>

		<button
			class="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
			onclick={() => step(1)}
			aria-label="Következő"
		>
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
		</button>
	</div>
{/if}
