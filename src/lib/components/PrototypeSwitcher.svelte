<!-- PROTOTYPE, throwaway: today's brow and three others on the real head, switchable with ?variant=today|A|B|C -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { dev } from '$app/env';
	import type { HeadSettings } from '#lib/state/head.svelte.ts';

	let { settings }: { settings: HeadSettings } = $props();
	const VARIANTS = [
		['today', 'ridge of skin'],
		['A', 'hair only'],
		['B', 'hair on a wide soft bone'],
		['C', 'hair on a low pad']
	] as const;
	// Man, Woman and Neutral put every slider back, so the variant is kept here
	let now = $state(0);

	onMount(() => {
		const asked = new URL(location.href).searchParams.get('variant');
		const found = VARIANTS.findIndex(([key]) => key === asked);
		now = found < 0 ? settings.shape.browForm : found;
	});
	$effect(() => {
		if (settings.shape.browForm !== now) settings.reshape({ browForm: now });
	});

	function step(by: number) {
		now = (now + by + VARIANTS.length) % VARIANTS.length;
		const url = new URL(location.href);
		url.searchParams.set('variant', VARIANTS[now]![0]);
		history.replaceState(history.state, '', url);
	}
</script>

{#if dev}
	<div class="bar" role="group" aria-label="Prototype">
		<button onclick={() => step(-1)} aria-label="Previous brow">←</button>
		<span>{VARIANTS[now]![0]} ({VARIANTS[now]![1]})</span>
		<button onclick={() => step(1)} aria-label="Next brow">→</button>
	</div>
{/if}

<style>
	.bar {
		position: fixed;
		bottom: 12px;
		left: 50%;
		z-index: 100;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 6px 14px;
		translate: -50%;
		font: 14px sans-serif;
		color: #fff;
		white-space: nowrap;
		background: #a3156b;
		border-radius: 999px;
		box-shadow: 0 4px 16px #0006;
	}

	button {
		padding: 4px 10px;
		font: inherit;
		color: inherit;
		cursor: pointer;
		background: #fff3;
		border: 0;
		border-radius: 999px;
	}
</style>
