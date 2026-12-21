<script lang="ts">
	import { getHeadSettings } from '#lib/state/head.svelte.ts';
	import { nameOf } from './lens.ts';
	import SideDrawing from './SideDrawing.svelte';

	let { onlyOnChange }: { onlyOnChange: boolean } = $props();

	const settings = getHeadSettings();
	const lens = $derived(settings.view.lens);
	let recent = $state(false);
	let first = true;

	$effect(() => {
		void lens;
		if (first) {
			first = false;
			return;
		}
		recent = true;
		const timer = setTimeout(() => (recent = false), 2500);
		return () => clearTimeout(timer);
	});
</script>

{#if !onlyOnChange || recent}
	<aside aria-label="Where the eye is">
		<p class="label">{nameOf(lens)}: from the side</p>
		<SideDrawing fov={lens} width={214} height={84} unit={24} />
	</aside>
{/if}

<style>
	aside {
		position: absolute;
		right: calc(var(--space-4) + var(--space-3));
		bottom: calc(var(--space-4) + var(--space-3));
		display: grid;
		gap: var(--space-2);
		padding: var(--space-3);
		background: var(--raised);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-float);
	}
	@media (width < 720px) {
		aside {
			position: static;
			margin-top: var(--space-3);
			box-shadow: none;
		}
	}
</style>
