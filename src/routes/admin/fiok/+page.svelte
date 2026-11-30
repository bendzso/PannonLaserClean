<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	let busy = $state(false);
</script>

<h1 class="text-2xl font-bold text-white mb-6">Fiók</h1>

<div class="panel max-w-lg">
	<p class="text-sm text-gray-400 mb-5">Bejelentkezve: <span class="text-white">{data.admin?.email}</span></p>
	<h2 class="font-semibold text-white mb-4">Jelszó módosítása</h2>
	<form
		method="POST"
		action="?/password"
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				busy = false;
				await update();
			};
		}}
		class="space-y-4"
	>
		<div>
			<label class="label" for="current">Jelenlegi jelszó</label>
			<input id="current" name="current" type="password" required autocomplete="current-password" class="field" />
		</div>
		<div>
			<label class="label" for="next">Új jelszó (min. 10 karakter)</label>
			<input id="next" name="next" type="password" required minlength="10" autocomplete="new-password" class="field" />
		</div>
		<div>
			<label class="label" for="again">Új jelszó még egyszer</label>
			<input id="again" name="again" type="password" required minlength="10" autocomplete="new-password" class="field" />
		</div>
		{#if form?.error}<p class="text-sm text-red-400">{form.error}</p>{/if}
		{#if form?.ok}<p class="text-sm text-green-400">A jelszó megváltozott. A többi eszközön újra be kell lépni.</p>{/if}
		<button class="btn btn-primary" disabled={busy}>Mentés</button>
	</form>
</div>
