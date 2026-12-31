<!-- PROTOTYPE, throwaway: three ways to draw the cone of vision (?variant=A|B|C) and two places for its switch (?place=pose|drawer) -->
<script lang="ts">
	import { PLACES, prototype, VARIANTS } from '#lib/state/prototype.svelte.ts';

	const now = $derived(VARIANTS.findIndex(({ key }) => key === prototype.variant));
	const place = $derived(PLACES.find(({ key }) => key === prototype.place)!);

	function keep() {
		const url = new URL(location.href);
		url.searchParams.set('variant', prototype.variant);
		url.searchParams.set('place', prototype.place);
		history.replaceState(history.state, '', url);
	}
	function step(by: number) {
		prototype.variant = VARIANTS[(now + by + VARIANTS.length) % VARIANTS.length]!.key;
		keep();
	}
	function swap() {
		prototype.place = prototype.place === 'pose' ? 'drawer' : 'pose';
		keep();
	}
</script>

{#if prototype.bar}
	<div class="bar" role="group" aria-label="Prototype">
		<button onclick={() => step(-1)} aria-label="Previous drawing">←</button>
		<span>{VARIANTS[now]!.key} ({VARIANTS[now]!.name})</span>
		<button onclick={() => step(1)} aria-label="Next drawing">→</button>
		<button onclick={swap}>Switch is {place.name} ⇄</button>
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
