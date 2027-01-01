<script lang="ts">
	// shortcut: head-only (head settings and head projection); split per guide when a second guide gets a lens drawer.
	import type { HTMLAttributes } from 'svelte/elements';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import { LENSES } from '#lib/guides/head/lens.ts';
	import type { StageSize } from '#lib/guides/head/projection.ts';
	import { getHeadSettings, type HeadSettings } from '#lib/state/head.svelte.ts';
	import Button from './Button.svelte';
	import LensEyeView from './LensEyeView.svelte';
	import LensSideView from './LensSideView.svelte';

	let {
		stage,
		onclose,
		forced,
		settings = getHeadSettings(),
		...rest
	}: HTMLAttributes<HTMLDivElement> & {
		stage: StageSize;
		onclose: () => void;
		forced?: 'hover' | 'focus';
		settings?: HeadSettings;
	} = $props();
</script>

<svelte:window onkeydown={(event: KeyboardEvent) => event.key === 'Escape' && onclose()} />

<div
	class="panel"
	role="dialog"
	aria-label="Compare lenses"
	tabindex="-1"
	transition:fly={{ y: 16, duration: prefersReducedMotion.current ? 0 : 220 }}
	{...rest}
>
	<div class="top">
		<h2 class="heading">Which lens?</h2>
		<Button variant="quiet" class={forced && `is-${forced}`} onclick={onclose}>Close</Button>
	</div>
	<div class="columns">
		{#each LENSES as { label, fov, words } (label)}
			<div class="column">
				<LensEyeView {fov} pose={settings.pose} {stage} size={130} />
				<LensSideView {fov} {stage} cone={settings.cone} width={200} height={70} unit={18} />
				<p class="ui">{words}</p>
				<Button
					class={forced && `is-${forced}`}
					aria-pressed={settings.view.lens === fov}
					onclick={() => {
						settings.adjust({ lens: fov });
						onclose();
					}}
				>
					{label}
				</Button>
			</div>
		{/each}
	</div>
</div>

<style>
	.panel {
		position: absolute;
		inset: var(--space-4);
		z-index: 1;
		padding: var(--space-3) var(--space-4);
		overflow: auto;
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
	}

	.panel:focus-visible {
		outline-offset: -2px;
	}

	.top {
		display: flex;
		justify-content: space-between;
	}

	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		row-gap: var(--space-5);
	}

	.column {
		display: grid;
		grid-template-rows: auto auto 1fr auto;
		justify-items: start;
		gap: var(--space-3);
		padding: 0 var(--space-4);
	}

	.column + .column {
		border-left: 1px solid var(--rule);
	}
</style>
