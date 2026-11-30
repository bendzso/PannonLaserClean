<script lang="ts">
	import { page } from '$app/state';
	import { enhance } from '$app/forms';

	let { data, children } = $props();

	const tabs = [
		{ href: '/admin', label: 'Galéria' },
		{ href: '/admin/elotte-utana', label: 'Előtte / Utána' },
		{ href: '/admin/fiok', label: 'Fiók' }
	];

	function active(href: string) {
		const p = page.url.pathname;
		return href === '/admin' ? p === '/admin' || p.startsWith('/admin/munka') : p.startsWith(href);
	}
</script>

<svelte:head>
	<title>Admin – Pannon Laser Clean</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="admin min-h-screen bg-[#0d0e1c] text-gray-200">
	{#if data.admin}
		<header class="sticky top-0 z-40 border-b border-white/10 bg-[#0d0e1c]/95 backdrop-blur">
			<div class="max-w-6xl mx-auto px-4 h-16 flex items-center gap-4">
				<a href="/admin" class="flex items-center gap-2 shrink-0">
					<img src="/brand/PLC_emblema_szines_atlatszo.svg" alt="" class="h-8 w-8" />
					<span class="font-bold text-white hidden sm:inline">PLC admin</span>
				</a>
				<nav class="flex gap-1 overflow-x-auto">
					{#each tabs as t}
						<a
							href={t.href}
							class="px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors {active(t.href)
								? 'bg-[#6255D9]/25 text-white'
								: 'text-gray-400 hover:text-white hover:bg-white/5'}">{t.label}</a
						>
					{/each}
				</nav>
				<div class="ml-auto flex items-center gap-2">
					<a href="/" target="_blank" class="hidden md:inline text-sm text-gray-400 hover:text-orange-400">Weboldal ↗</a>
					<form method="POST" action="/admin/fiok?/logout" use:enhance>
						<button class="text-sm text-gray-400 hover:text-white px-2 py-1">Kilépés</button>
					</form>
				</div>
			</div>
		</header>
	{/if}

	<main class="max-w-6xl mx-auto px-4 py-8">
		{@render children()}
	</main>
</div>

<style>
	:global(.admin .field) {
		display: block;
		width: 100%;
		border-radius: 0.6rem;
		border: 1px solid rgb(255 255 255 / 0.12);
		background: rgb(255 255 255 / 0.04);
		padding: 0.6rem 0.8rem;
		color: #fff;
		font-size: 0.95rem;
	}
	:global(.admin .field:focus) {
		outline: none;
		border-color: #6255d9;
		box-shadow: 0 0 0 3px rgb(98 85 217 / 0.3);
	}
	:global(.admin .label) {
		display: block;
		font-size: 0.8rem;
		font-weight: 600;
		color: #9ca3af;
		margin-bottom: 0.35rem;
	}
	:global(.admin .panel) {
		border-radius: 1rem;
		border: 1px solid rgb(255 255 255 / 0.08);
		background: rgb(255 255 255 / 0.03);
		padding: 1.25rem;
	}
	:global(.admin .btn) {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		border-radius: 0.6rem;
		padding: 0.55rem 1rem;
		font-size: 0.875rem;
		font-weight: 600;
		transition: background 0.15s, opacity 0.15s;
		cursor: pointer;
	}
	:global(.admin .btn:disabled) {
		opacity: 0.5;
		cursor: not-allowed;
	}
	:global(.admin .btn-primary) {
		background: #ff782d;
		color: #141529;
	}
	:global(.admin .btn-primary:hover:not(:disabled)) {
		background: #ff8f4f;
	}
	:global(.admin .btn-ghost) {
		background: rgb(255 255 255 / 0.06);
		color: #e5e7eb;
	}
	:global(.admin .btn-ghost:hover:not(:disabled)) {
		background: rgb(255 255 255 / 0.12);
	}
	:global(.admin .btn-danger) {
		background: rgb(239 68 68 / 0.12);
		color: #fca5a5;
	}
	:global(.admin .btn-danger:hover:not(:disabled)) {
		background: rgb(239 68 68 / 0.25);
	}
	:global(.admin .icon-btn) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border-radius: 0.5rem;
		background: rgb(255 255 255 / 0.06);
		color: #d1d5db;
	}
	:global(.admin .icon-btn:hover:not(:disabled)) {
		background: rgb(255 255 255 / 0.14);
		color: #fff;
	}
	:global(.admin .icon-btn:disabled) {
		opacity: 0.3;
	}
</style>
