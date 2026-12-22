<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
	const id = $props.id();
</script>

<aside role="note" aria-labelledby={id}>
	<h2 {id} class="label">{title}</h2>
	<svg width="150" height="8" viewBox="0 0 150 8" aria-hidden="true">
		<path d="M2 5 C 30 2, 55 7, 80 4 S 130 2, 148 5" />
	</svg>
	<p class="ui">{@render children()}</p>
</aside>

<style>
	aside {
		max-width: var(--size-measure);
		padding: var(--space-3) var(--space-4);
		background: var(--sunk);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius-md);
	}

	svg {
		display: block;
		margin-bottom: var(--space-2);
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.6;
		stroke-linecap: round;
	}
</style>
