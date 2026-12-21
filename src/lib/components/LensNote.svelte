<script lang="ts">
	import type { LensNote } from '#lib/guides/lesson.ts';
	import { getHeadSettings, LENSES, type HeadSettings } from '#lib/state/head.svelte.ts';
	import Button from './Button.svelte';

	let {
		note,
		forced,
		settings = getHeadSettings()
	}: { note: LensNote; forced?: 'hover' | 'focus'; settings?: HeadSettings } = $props();

	const flat = $derived(settings.view.lens === 0);
</script>

<aside class={{ alert: !flat }} aria-label="Lens note">
	<div class="text" role="status">
		{#if flat}
			<p class="ui">{note.flat}</p>
		{:else}
			<p class="heading">Careful: the lens tricks your eye</p>
			<p class="ui">{note.lens}</p>
		{/if}
	</div>
	<div class="row">
		{#each LENSES as { label, fov } (label)}
			<Button
				variant={!flat && fov === 0 ? 'primary' : 'plain'}
				class={forced && `is-${forced}`}
				aria-pressed={flat ? fov === 0 : undefined}
				onclick={() => settings.adjust({ lens: fov })}
			>
				{!flat && fov === 0 ? 'Switch to flat view' : label}
			</Button>
		{/each}
	</div>
</aside>

<style>
	aside {
		display: grid;
		gap: var(--space-3);
		padding: var(--space-3);
		color: var(--ink);
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-float);
	}

	.alert {
		border: 2px solid var(--ink);
	}

	.text {
		display: grid;
		gap: var(--space-2);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.alert .row > :global(:first-child) {
		flex-basis: 100%;
	}
</style>
