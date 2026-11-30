<script lang="ts">
	import { enhance, applyAction } from '$app/forms';
	import { goto } from '$app/navigation';
	import { untrack } from 'svelte';

	let { data, form } = $props();

	let mode = $state<'login' | 'setup'>(untrack(() => (data.setUp ? 'login' : 'setup')));
	let busy = $state(false);
	let copied = $state(false);

	const generated = $derived(form && 'generated' in form ? (form.generated as string) : null);

	async function copy() {
		if (!generated) return;
		await navigator.clipboard.writeText(generated);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<div class="min-h-[80vh] flex items-center justify-center">
	<div class="w-full max-w-md">
		<div class="text-center mb-8">
			<img src="/brand/PLC_fekvo_szines_atlatszo.svg" alt="Pannon Laser Clean" class="h-14 mx-auto mb-4" />
			<p class="text-gray-400 text-sm">Adminisztráció</p>
		</div>

		<div class="panel">
			{#if !data.configured}
				<p class="text-amber-300 text-sm">
					Az admin még nincs beállítva: a szerver <code class="text-white">.env</code> fájljában add meg az
					<code class="text-white">ADMIN_EMAIL</code> értékét, majd indítsd újra az alkalmazást.
				</p>
			{:else if generated}
				<h1 class="text-lg font-bold text-white mb-2">Elkészült a jelszavad</h1>
				<p class="text-sm text-gray-400 mb-4">
					Ezt a jelszót <strong class="text-orange-300">csak most</strong> látod. Mentsd el egy jelszókezelőbe, utána a Fiók menüben
					megváltoztathatod.
				</p>
				<div class="flex items-center gap-2 rounded-xl bg-black/40 border border-orange-400/40 p-3 mb-4">
					<code class="flex-1 text-xl font-mono tracking-wider text-white select-all">{generated}</code>
					<button type="button" class="btn btn-ghost" onclick={copy}>{copied ? 'Másolva ✓' : 'Másolás'}</button>
				</div>
				<button type="button" class="btn btn-primary w-full justify-center" onclick={() => goto('/admin', { invalidateAll: true })}>
					Elmentettem, tovább az adminba
				</button>
			{:else if mode === 'setup'}
				<h1 class="text-lg font-bold text-white mb-1">Első belépés</h1>
				<p class="text-sm text-gray-400 mb-5">Add meg az admin e-mail címet, és a rendszer generál hozzá egy erős jelszót.</p>
				<form
					method="POST"
					action="?/setup"
					use:enhance={() => {
						busy = true;
						// nincs invalidálás: különben a load azonnal továbbirányítana, és elveszne a jelszó
						return async ({ result }) => {
							busy = false;
							await applyAction(result);
						};
					}}
					class="space-y-4"
				>
					<div>
						<label class="label" for="email">E-mail cím</label>
						<input id="email" name="email" type="email" required autocomplete="email" class="field" value={form?.email ?? ''} />
					</div>
					{#if form?.error}<p class="text-sm text-red-400">{form.error}</p>{/if}
					<button class="btn btn-primary w-full justify-center" disabled={busy}>{busy ? 'Generálás…' : 'Jelszó generálása'}</button>
				</form>
				{#if data.setUp}
					<button type="button" class="mt-4 text-sm text-gray-400 hover:text-white" onclick={() => (mode = 'login')}>← Vissza a belépéshez</button>
				{/if}
			{:else}
				<h1 class="text-lg font-bold text-white mb-5">Belépés</h1>
				<form
					method="POST"
					action="?/login"
					use:enhance={() => {
						busy = true;
						return async ({ update }) => {
							busy = false;
							await update({ reset: false });
						};
					}}
					class="space-y-4"
				>
					<div>
						<label class="label" for="email">E-mail cím</label>
						<input id="email" name="email" type="email" required autocomplete="username" class="field" value={form?.email ?? ''} />
					</div>
					<div>
						<label class="label" for="password">Jelszó</label>
						<input id="password" name="password" type="password" required autocomplete="current-password" class="field" />
					</div>
					{#if form?.error}<p class="text-sm text-red-400">{form.error}</p>{/if}
					<button class="btn btn-primary w-full justify-center" disabled={busy}>{busy ? 'Belépés…' : 'Belépés'}</button>
				</form>
			{/if}
		</div>
	</div>
</div>
