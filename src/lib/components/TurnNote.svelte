<script lang="ts">
	import { BODY_WAYS, getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';
	import Button from './Button.svelte';
	import StageNote from './StageNote.svelte';

	let {
		forced,
		settings = getHeadSettings()
	}: { forced?: 'hover' | 'focus'; settings?: HeadSettings } = $props();

	const uid = $props.id();
	const describedby = $derived(settings.bodyHeld ? `${uid}-locked` : undefined);
</script>

<StageNote label="Turn note" alert={false}>
	<p class="heading">Turn the body</p>
	<p class="ui">The head stays where it is.</p>
	<div class="row">
		{#each BODY_WAYS as { id, label } (id)}
			<Button
				class={forced && `is-${forced}`}
				aria-pressed={settings.bodyFaces === id}
				disabled={settings.bodyHeld}
				aria-describedby={describedby}
				onclick={() => settings.faceBody(id)}
			>
				{label}
			</Button>
		{/each}
	</div>
	{#if settings.bodyHeld}
		<p class="small muted" id={describedby}>Locked. Untick Lock body in the Pose tab to turn it.</p>
	{/if}
</StageNote>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.muted {
		color: var(--ink-muted);
	}
</style>
