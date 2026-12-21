<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import Button from '#lib/components/Button.svelte';
	import { getHeadSettings, LENSES } from '#lib/state/head.svelte.ts';
	import EyeView from './EyeView.svelte';
	import { WORDS } from './lens.ts';
	import SideDrawing from './SideDrawing.svelte';

	const settings = getHeadSettings();
	let { open = $bindable(false), opener = true }: { open?: boolean; opener?: boolean } = $props();
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (open = false)} />

{#if open}
	<section
		aria-label="Compare lenses"
		transition:fly={{ y: 16, duration: prefersReducedMotion.current ? 0 : 220 }}
	>
		<header>
			<h2 class="heading">Which lens?</h2>
			<Button variant="quiet" onclick={() => (open = false)}>Close</Button>
		</header>
		<div class="columns">
			{#each LENSES as { label, fov } (label)}
				<div class="column">
					<EyeView {fov} size={130} />
					<SideDrawing {fov} width={200} height={70} unit={18} />
					<p class="ui">{WORDS[label]}</p>
					<Button
						aria-pressed={settings.view.lens === fov}
						onclick={() => {
							settings.adjust({ lens: fov });
							open = false;
						}}
					>
						{label}
					</Button>
				</div>
			{/each}
		</div>
	</section>
{:else if opener}
	<div class="opener"><Button onclick={() => (open = true)}>Compare lenses</Button></div>
{/if}

<style>
	.opener {
		position: absolute;
		right: calc(var(--space-4) + var(--space-3));
		bottom: calc(var(--space-4) + var(--space-3));
	}
	section {
		position: absolute;
		inset: var(--space-4);
		z-index: 1;
		padding: var(--space-3) var(--space-4);
		overflow: auto;
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
	}
	header {
		display: flex;
		justify-content: space-between;
	}
	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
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
