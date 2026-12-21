<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { getHeadSettings } from '#lib/state/head.svelte.ts';
	import { nameOf, wordsFor } from './lens.ts';
	import SideDrawing from './SideDrawing.svelte';
	import VariantC from './VariantC.svelte';

	let { lensOnly }: { lensOnly: boolean } = $props();

	const settings = getHeadSettings();
	const lens = $derived(settings.view.lens);
	const movement = $derived(lensOnly ? String(lens) : JSON.stringify(settings.view));
	let open = $state(true);
	let compare = $state(false);
	let last: string | undefined;

	$effect(() => {
		if (last !== undefined && last !== movement) open = true;
		last = movement;
	});
</script>

<aside class={{ open }} aria-label="Where the eye is">
	<div class="head">
		{#if open}<p class="label">{nameOf(lens)}: from the side</p>{/if}
		<Button
			variant="quiet"
			aria-label={open ? 'Hide the lens drawing' : 'Show the lens drawing'}
			onclick={() => (open = !open)}
		>
			{open ? 'Hide ▶' : '◀ Lens'}
		</Button>
	</div>
	{#if open}
		<SideDrawing fov={lens} width={214} height={84} unit={24} />
		<p class="small">{wordsFor(lens)}</p>
		<Button onclick={() => (compare = true)}>Compare lenses</Button>
	{/if}
</aside>
<VariantC bind:open={compare} opener={false} />

<style>
	aside {
		position: absolute;
		right: var(--space-4);
		bottom: calc(var(--space-4) + var(--space-3));
		background: var(--raised);
		border: 1px solid var(--rule);
		border-right: 0;
		border-radius: var(--radius-md) 0 0 var(--radius-md);
		box-shadow: var(--shadow-float);
	}
	.open {
		display: grid;
		gap: var(--space-2);
		width: var(--size-card-min);
		padding: var(--space-3);
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	@media (width < 720px) {
		aside {
			position: static;
			width: auto;
			margin-top: var(--space-3);
			border-right: 1px solid var(--rule);
			border-radius: var(--radius-md);
			box-shadow: none;
		}
	}
</style>
