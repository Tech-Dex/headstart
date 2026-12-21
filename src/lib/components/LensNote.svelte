<script lang="ts">
	// shortcut: head-only (head settings); split per guide when a second guide gets a lens note.
	import { LENSES } from '#lib/guides/head/lens.ts';
	import type { LensNote } from '#lib/guides/lesson.ts';
	import { getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';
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
			{@const wayOut = !flat && fov === 0}
			<Button
				variant={wayOut ? 'primary' : 'plain'}
				class={forced && `is-${forced}`}
				aria-pressed={flat ? fov === 0 : undefined}
				onclick={() => settings.adjust({ lens: fov })}
			>
				{wayOut ? 'Switch to flat view' : label}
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

	@media (width < 720px) {
		aside {
			box-shadow: none;
		}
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
